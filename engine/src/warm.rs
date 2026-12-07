use crate::db::{Db, Res};
use crate::link::{self, Tunnels};
use crate::{session, str};
use serde_json::Value;
use std::path::Path;
use std::sync::mpsc;
use std::time::Duration;

pub struct Warm {
    pub db: Db,
    tunnels: Tunnels,
}

pub fn open(data: &Path, conn: &Value, write: bool, password: Option<String>) -> Res<Warm> {
    let mut tunnels = Tunnels::default();
    let db = link::open(data, conn, write, password, &mut tunnels)?;
    Ok(Warm { db, tunnels })
}

pub fn reset(w: Warm, conn: &Value, write: bool) -> Res<Warm> {
    let Warm { mut db, mut tunnels } = w;
    if !tunnels.alive() {
        return Err("tunnel".into());
    }
    let (tx, rx) = mpsc::channel();
    let conn = conn.clone();
    std::thread::spawn(move || {
        let _ = tx.send(link::reset(&mut db, &conn, write).map(|_| db));
    });
    // A connection dropped without a word (sleep, VPN) stalls: dropping `tunnels` here unblocks the thread.
    let db = rx.recv_timeout(Duration::from_secs(5)).map_err(|_| "stalled")??;
    Ok(Warm { db, tunnels })
}

pub fn pooled(req: &Value) -> Option<String> {
    let action = str(req, "action");
    let kind = str(&req["conn"], "type");
    let kept = matches!(
        action.as_str(),
        "tree" | "tables" | "columns" | "ddl" | "schema" | "databases" | "schemas" | "values" | "rows" | "script" | "check" | "edit" | "export" | "dashboard" | "generate"
    );
    if !kept || !req["password"].is_null() || kind != "postgresql" && kind != "mysql" {
        return None;
    }
    let (conn, write) = session(req);
    Some(format!("{conn}|{write}"))
}

pub struct Slot<T> {
    key: String,
    kept: Option<T>,
    pub opens: usize,
}

impl<T> Default for Slot<T> {
    fn default() -> Self {
        Slot { key: String::new(), kept: None, opens: 0 }
    }
}

impl<T> Slot<T> {
    // The reset runs before anything of the request: when it fails, reopening once cannot replay a write.
    pub fn take(&mut self, key: &str, reset: impl FnOnce(T) -> Res<T>, open: impl FnOnce() -> Res<T>) -> Res<&mut T> {
        if self.key != key {
            self.kept = None;
            self.key = key.to_string();
        }
        let kept = self.kept.take().and_then(|t| reset(t).ok());
        let t = match kept {
            Some(t) => t,
            None => {
                self.opens += 1;
                open()?
            }
        };
        Ok(self.kept.insert(t))
    }
}

#[cfg(not(unix))]
pub fn forward(_: &Path, _: &Value, _: &str) -> Option<String> {
    None
}

#[cfg(unix)]
pub use unix::{forward, serve};

#[cfg(unix)]
mod unix {
    use super::{Slot, pooled};
    use serde_json::{Value, json};
    use std::hash::{Hash, Hasher};
    use std::io::{Read, Write};
    use std::net::Shutdown;
    use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
    use std::os::unix::net::{UnixListener, UnixStream};
    use std::os::unix::process::CommandExt;
    use std::path::Path;
    use std::process::{Command, Stdio};
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::{Arc, mpsc};
    use std::time::{Duration, Instant};

    const IDLE: Duration = Duration::from_secs(300);

    fn name(key: &str) -> Option<String> {
        let exe = std::env::current_exe().ok()?;
        let meta = std::fs::metadata(&exe).ok()?;
        let mut h = std::hash::DefaultHasher::new();
        (key, &exe, meta.len(), meta.modified().ok()).hash(&mut h);
        Some(format!("{:016x}.sock", h.finish()))
    }

    // Socket paths are limited to about 100 bytes: they are reached from inside their folder.
    fn connect(run: &Path, name: &str) -> Option<UnixStream> {
        let back = std::env::current_dir().ok()?;
        std::env::set_current_dir(run).ok()?;
        let s = UnixStream::connect(name);
        let _ = std::env::set_current_dir(back);
        s.ok()
    }

    fn start(data: &Path, run: &Path, name: &str) -> Option<UnixStream> {
        std::fs::DirBuilder::new().recursive(true).mode(0o700).create(run).ok()?;
        Command::new(std::env::current_exe().ok()?)
            .arg(data)
            .arg("--serve")
            .arg(name)
            .current_dir(run)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .process_group(0)
            .spawn()
            .ok()?;
        let end = Instant::now() + Duration::from_secs(2);
        while Instant::now() < end {
            if let Some(s) = connect(run, name) {
                return Some(s);
            }
            std::thread::sleep(Duration::from_millis(5));
        }
        None
    }

    pub fn forward(data: &Path, req: &Value, raw: &str) -> Option<String> {
        let key = pooled(req)?;
        let name = name(&key)?;
        let run = data.join("run");
        let mut s = connect(&run, &name).or_else(|| start(data, &run, &name))?;
        let mut ack = [0u8];
        s.read_exact(&mut ack).ok()?;
        if ack[0] != b'y' {
            return None;
        }
        let mut out = String::new();
        let sent = s.write_all(raw.as_bytes()).and_then(|_| s.shutdown(Shutdown::Write)).and_then(|_| s.read_to_string(&mut out));
        if sent.is_err() || out.is_empty() {
            let stopped = t!("Le moteur s’est arrêté pendant la requête.", "The engine stopped during the request.");
            return Some(json!({ "ok": false, "error": stopped }).to_string());
        }
        Some(out)
    }

    fn one(data: &Path, slot: &mut Slot<super::Warm>, mut s: UnixStream) {
        let _ = s.set_read_timeout(Some(Duration::from_secs(10)));
        let mut input = String::new();
        let out = match s.read_to_string(&mut input).map_err(|e| e.to_string()).and_then(|_| serde_json::from_str::<Value>(&input).map_err(|e| format!("JSON : {e}"))) {
            Ok(req) => crate::answer(crate::handle_with(data, &req, Some(slot))),
            Err(e) => json!({ "ok": false, "error": e }).to_string(),
        };
        let _ = s.write_all(out.as_bytes());
    }

    pub fn serve(data: &Path, name: &str) {
        if UnixStream::connect(name).is_ok() {
            return;
        }
        let _ = std::fs::remove_file(name);
        let Ok(listener) = UnixListener::bind(name) else { return };
        let _ = std::fs::set_permissions(name, std::fs::Permissions::from_mode(0o600));
        let busy = Arc::new(AtomicBool::new(false));
        let (tx, rx) = mpsc::channel();
        let taken = busy.clone();
        std::thread::spawn(move || {
            for mut s in listener.incoming().flatten() {
                if taken.swap(true, Ordering::SeqCst) {
                    let _ = s.write_all(b"n");
                } else if s.write_all(b"y").is_err() || tx.send(s).is_err() {
                    taken.store(false, Ordering::SeqCst);
                }
            }
        });
        let mut slot = Slot::default();
        loop {
            match rx.recv_timeout(IDLE) {
                Ok(s) => {
                    one(data, &mut slot, s);
                    busy.store(false, Ordering::SeqCst);
                }
                Err(_) if busy.compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst).is_ok() => break,
                Err(_) => {}
            }
        }
        let _ = std::fs::remove_file(name);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_kept_session_is_reset_then_reused() {
        let mut slot: Slot<u32> = Slot::default();
        let mut resets = 0;
        assert_eq!(*slot.take("a", |_| panic!("nothing kept yet"), || Ok(1)).unwrap(), 1);
        for _ in 0..3 {
            assert_eq!(
                *slot
                    .take(
                        "a",
                        |t| {
                            resets += 1;
                            Ok(t)
                        },
                        || panic!("must reuse")
                    )
                    .unwrap(),
                1
            );
        }
        assert_eq!((slot.opens, resets), (1, 3));
    }

    #[test]
    fn a_dead_session_is_reopened_once() {
        let mut slot: Slot<u32> = Slot::default();
        slot.take("a", Ok, || Ok(1)).unwrap();
        assert_eq!(*slot.take("a", |_| Err("closed".into()), || Ok(2)).unwrap(), 2);
        assert_eq!(slot.opens, 2);
        assert!(slot.take("a", |_| Err("closed".into()), || Err("refused".into())).is_err());
        assert_eq!(*slot.take("a", |_| panic!("nothing kept after a failed open"), || Ok(3)).unwrap(), 3);
    }

    #[test]
    fn another_key_never_gets_the_kept_session() {
        let mut slot: Slot<u32> = Slot::default();
        slot.take("a", Ok, || Ok(1)).unwrap();
        assert_eq!(*slot.take("b", |_| panic!("not for b"), || Ok(2)).unwrap(), 2);
    }

    #[test]
    fn what_keeps_a_session() {
        let conn = json!({ "type": "postgresql", "host": "db", "database": "" });
        let rows = pooled(&json!({ "action": "rows", "conn": conn })).unwrap();
        assert_ne!(Some(rows.clone()), pooled(&json!({ "action": "rows", "conn": conn, "write": true })));
        assert_eq!(Some(rows), pooled(&json!({ "action": "script", "conn": conn })));
        assert!(pooled(&json!({ "action": "databases", "conn": conn })).unwrap().contains("\"postgres\""));
        for action in ["test", "dump", "transfer", "import", "password", "version", "kube"] {
            assert_eq!(pooled(&json!({ "action": action, "conn": conn })), None, "{action}");
        }
        assert_eq!(pooled(&json!({ "action": "rows", "conn": conn, "password": "typed" })), None);
        assert_eq!(pooled(&json!({ "action": "rows", "conn": { "type": "oracle" } })), None);
    }
}
