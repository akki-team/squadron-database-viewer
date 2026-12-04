use serde_json::{Map, Value, json};
use std::io::{Read, Write};
use std::path::Path;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Instant;

static EN: AtomicBool = AtomicBool::new(false);

pub fn en() -> bool {
    EN.load(Ordering::Relaxed)
}

macro_rules! t {
    ($fr:literal, $en:literal $(, $a:expr)*) => {
        if $crate::en() { format!($en $(, $a)*) } else { format!($fr $(, $a)*) }
    };
}

mod actions;
mod db;
mod link;
mod local;
mod meta;
mod text;
#[cfg(test)]
mod live;

pub use db::{Fail, Res};

static START: Mutex<Option<Instant>> = Mutex::new(None);

fn elapsed() -> u64 {
    START.lock().unwrap().get_or_insert_with(Instant::now).elapsed().as_secs()
}

// Squadron stops the engine after 120 s: stop at 105 s so that an answer still goes out.
pub fn left() -> u64 {
    105u64.saturating_sub(elapsed()).max(1)
}

pub fn late() -> bool {
    elapsed() >= 102
}

pub fn str(m: &Value, k: &str) -> String {
    match &m[k] {
        Value::Null => String::new(),
        Value::String(s) => s.trim().to_string(),
        v => v.to_string(),
    }
}

pub fn yes(m: &Value, k: &str) -> bool {
    m[k] == true
}

pub fn num(m: &Value, k: &str, dflt: i64) -> i64 {
    m[k].as_i64().or_else(|| m[k].as_f64().map(|f| f as i64)).or_else(|| str(m, k).parse().ok()).unwrap_or(dflt)
}

pub fn ok() -> Map<String, Value> {
    let mut m = Map::new();
    m.insert("ok".into(), json!(true));
    m
}

pub fn handle(data: &Path, req: &Value) -> Res<Map<String, Value>> {
    *START.lock().unwrap() = Some(Instant::now());
    let action = str(req, "action");
    EN.store(str(req, "lang") == "en", Ordering::Relaxed);
    let conn = &req["conn"];
    let override_pw = req["password"].as_str().map(str::to_string);
    match action.as_str() {
        "version" => {
            let mut r = ok();
            r.insert("version".into(), json!(2));
            return Ok(r);
        }
        "password" => {
            link::save_password(data, conn, override_pw.as_deref())?;
            return Ok(ok());
        }
        "ssh-hosts" => return Ok(local::items(local::ssh_hosts(&link::home().join(".ssh")))),
        "ssh-keys" => return Ok(local::items(local::ssh_keys(&link::home().join(".ssh")))),
        "kube" => return local::kube(req),
        _ => {}
    }
    let kind = str(conn, "type");
    if kind != "postgresql" && kind != "mysql" {
        return Err(t!("Type de base non pris en charge : {kind}.", "Unsupported database type: {kind}.").into());
    }
    // MariaDB refuses to prepare a write in a read-only session; a prepared statement is never run.
    let write = yes(req, "write") || action == "check" && kind == "mysql";
    let start = Instant::now();
    let mut tunnels = link::Tunnels::default();
    let mut c = if action == "databases" && kind == "postgresql" && str(conn, "database").is_empty() {
        let pw = match override_pw.clone() {
            Some(p) => Some(p),
            None => link::read_password(data, conn)?,
        };
        let mut any = conn.clone();
        any["database"] = json!("postgres");
        link::open(data, &any, write, pw, &mut tunnels)?
    } else {
        link::open(data, conn, write, override_pw.clone(), &mut tunnels)?
    };
    let mut r = match action.as_str() {
        "test" => {
            let mut r = ok();
            r.insert("server".into(), json!(c.server()));
            r
        }
        "tree" => meta::tree(&mut c)?,
        "tables" => meta::tables(&mut c, &str(req, "schema"))?,
        "columns" => meta::columns(&mut c, &str(req, "schema"), &str(req, "table"))?,
        "ddl" => meta::ddl(&mut c, &str(req, "schema"), &str(req, "name"), &str(req, "kind"), &str(req, "sig"))?,
        "schema" => meta::schema(&mut c, &str(req, "schema"))?,
        "databases" | "schemas" => local::items(meta::names(&mut c, &action)?),
        "values" => local::items(meta::values(&mut c, &str(req, "schema"), &str(req, "table"), &str(req, "column"))?),
        "rows" => actions::rows(&mut c, req)?,
        "script" => actions::script(&mut c, req)?,
        "check" => actions::check(&mut c, req)?,
        "edit" => actions::edit(&mut c, req)?,
        "export" => actions::export(&mut c, req)?,
        "import" => actions::import(&mut c, req)?,
        "dashboard" => actions::dashboard(&mut c)?,
        "generate" => actions::generate(&mut c, req)?,
        "transfer" => actions::transfer(&mut c, req, data, &mut tunnels)?,
        "dump" => {
            let pw = match override_pw {
                Some(p) => Some(p),
                None => link::read_password(data, conn)?,
            };
            actions::dump(&mut c, req, conn, pw)?
        }
        _ => return Err(t!("Action inconnue : {action}", "Unknown action: {action}").into()),
    };
    r.insert("ms".into(), json!(start.elapsed().as_millis() as u64));
    Ok(r)
}

#[allow(deprecated)]
fn main() {
    let _ = rustls::crypto::ring::default_provider().install_default();
    let mut input = String::new();
    let data = std::env::args().nth(1).unwrap_or_default();
    let out = match std::io::stdin().read_to_string(&mut input).map_err(|e| e.to_string()).and_then(|_| serde_json::from_str::<Value>(&input).map_err(|e| format!("JSON : {e}"))) {
        Ok(req) => match handle(Path::new(&data), &req) {
            Ok(m) => Value::Object(m),
            Err(e) => json!({ "ok": false, "error": e.msg }),
        },
        Err(e) => json!({ "ok": false, "error": e }),
    };
    let mut stdout = std::io::stdout().lock();
    let _ = stdout.write_all(out.to_string().as_bytes());
    let _ = stdout.flush();
    // Drivers may leave threads behind: the answer is out, stop now.
    std::process::exit(0);
}
