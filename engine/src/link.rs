use crate::db::{Db, Kind, Res};
use crate::str;
use rustls::DigitallySignedStruct;
use rustls::client::WebPkiServerVerifier;
use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::crypto::{CryptoProvider, verify_tls12_signature, verify_tls13_signature};
use rustls::pki_types::{CertificateDer, ServerName, UnixTime};
use serde_json::Value;
use std::io::Read;
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

pub fn default_port(kind: &str) -> u16 {
    match kind {
        "postgresql" => 5432,
        "mysql" => 3306,
        "sqlserver" => 1433,
        "oracle" => 1521,
        _ => 0,
    }
}

pub fn home() -> PathBuf {
    PathBuf::from(std::env::var("HOME").or_else(|_| std::env::var("USERPROFILE")).unwrap_or_default())
}

pub fn expand(path: &str) -> PathBuf {
    match path.strip_prefix("~/") {
        Some(rest) => home().join(rest),
        None => PathBuf::from(path),
    }
}

#[derive(Default)]
pub struct Tunnels(Vec<Child>);

impl Tunnels {
    pub fn alive(&mut self) -> bool {
        self.0.iter_mut().all(|c| matches!(c.try_wait(), Ok(None)))
    }
}

impl Drop for Tunnels {
    fn drop(&mut self) {
        for c in &mut self.0 {
            let _ = c.kill();
            let _ = c.wait();
        }
    }
}

fn free_port() -> Res<u16> {
    Ok(TcpListener::bind("127.0.0.1:0")?.local_addr()?.port())
}

fn forward(cmd: Vec<String>, local: u16, what: &str, tunnels: &mut Tunnels) -> Res<()> {
    let mut child = Command::new(&cmd[0])
        .args(&cmd[1..])
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|_| t!("{} introuvable : installez-le ou ajoutez-le au PATH de Squadron.", "{} not found: install it or add it to Squadron’s PATH.", cmd[0]))?;
    let end = Instant::now() + Duration::from_secs(20);
    while Instant::now() < end {
        if let Ok(Some(status)) = child.try_wait() {
            let mut said = String::new();
            if let Some(mut e) = child.stderr.take() {
                let _ = e.read_to_string(&mut said);
            }
            let said = said.trim();
            return Err(if said.is_empty() {
                t!("{} : la connexion a échoué (code {}).", "{}: the connection failed (code {}).", what, status.code().unwrap_or(-1))
            } else {
                format!("{what}{}{said}", t!(" : ", ": "))
            }
            .into());
        }
        if TcpStream::connect_timeout(&([127, 0, 0, 1], local).into(), Duration::from_millis(300)).is_ok() {
            tunnels.0.push(child);
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(10));
    }
    let _ = child.kill();
    Err(t!("{} : le tunnel ne s’est pas ouvert en 20 s.", "{}: the tunnel did not open within 20 s.", what).into())
}

fn ssh(data: &Path, ssh: &Value, host: &str, port: u16, local: u16, tunnels: &mut Tunnels) -> Res<()> {
    // ~/.ssh/known_hosts is only read; a new server's key goes to the extension's own file, a changed key is refused.
    let known = format!("{} {}", data.join("known_hosts").display(), home().join(".ssh/known_hosts").display());
    let mut cmd: Vec<String> = ["ssh", "-N", "-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes", "-o", "ConnectTimeout=15", "-o", "StrictHostKeyChecking=accept-new"]
        .iter()
        .map(|s| s.to_string())
        .collect();
    cmd.extend(["-o".into(), format!("UserKnownHostsFile={known}"), "-L".into(), format!("127.0.0.1:{local}:{host}:{port}")]);
    if !str(ssh, "port").is_empty() {
        cmd.extend(["-p".into(), str(ssh, "port")]);
    }
    if !str(ssh, "key").is_empty() {
        cmd.extend(["-i".into(), expand(&str(ssh, "key")).display().to_string()]);
    }
    cmd.push(if str(ssh, "user").is_empty() { str(ssh, "host") } else { format!("{}@{}", str(ssh, "user"), str(ssh, "host")) });
    forward(cmd, local, "SSH", tunnels)
}

fn kube(k8s: &Value, port: u16, local: u16, tunnels: &mut Tunnels) -> Res<()> {
    let mut cmd = vec!["kubectl".to_string()];
    if !str(k8s, "context").is_empty() {
        cmd.push(format!("--context={}", str(k8s, "context")));
    }
    if !str(k8s, "namespace").is_empty() {
        cmd.push(format!("--namespace={}", str(k8s, "namespace")));
    }
    let remote = if str(k8s, "port").is_empty() { port.to_string() } else { str(k8s, "port") };
    cmd.extend(["port-forward".into(), "--address=127.0.0.1".into(), str(k8s, "resource"), format!("{local}:{remote}")]);
    forward(cmd, local, "Kubernetes", tunnels)
}

#[derive(Debug, PartialEq, Clone, Copy)]
pub enum Tls {
    Off,
    Prefer,
    Trust,
    Ca,
    Full,
}

#[derive(Debug, PartialEq)]
pub struct Params {
    pub tls: Tls,
    pub timeout: u64,
    pub schema: Option<String>,
    pub app: String,
}

// JDBC-style `a=b&c=d`, as the connections were written for the Java engine.
pub fn params(kind: &str, raw: &str) -> Res<Params> {
    let pg = kind == "postgresql";
    let mut p = Params { tls: if pg { Tls::Prefer } else { Tls::Off }, timeout: 15, schema: None, app: "Squadron".into() };
    let raw = raw.trim_start_matches(['?', ';']);
    for kv in raw.split(['&', ';']).filter(|s| !s.is_empty()) {
        let (k, v) = kv.split_once('=').unwrap_or((kv, ""));
        let lower = k.to_ascii_lowercase();
        let v_low = v.to_ascii_lowercase().replace('_', "-");
        let tls = |v: &str| match v {
            "disable" | "disabled" | "false" => Some(Tls::Off),
            "allow" | "prefer" | "preferred" => Some(Tls::Prefer),
            "require" | "required" | "trust" | "true" => Some(Tls::Trust),
            "verify-ca" => Some(Tls::Ca),
            "verify-full" | "verify-identity" => Some(Tls::Full),
            _ => None,
        };
        match lower.as_str() {
            "sslmode" => p.tls = tls(&v_low).ok_or_else(|| t!("Valeur de {k} inconnue : {v}.", "Unknown value for {k}: {v}."))?,
            "ssl" | "usessl" if v_low == "true" => p.tls = Tls::Full,
            "ssl" | "usessl" => p.tls = Tls::Off,
            "trustservercertificate" if v_low == "true" => p.tls = Tls::Trust,
            "connecttimeout" => {
                let n: u64 = v.parse().map_err(|_| t!("{k} attend un nombre.", "{k} expects a number."))?;
                // pgjdbc counts in seconds, the MariaDB driver in milliseconds.
                p.timeout = if pg { n } else { n.div_ceil(1000) }.clamp(1, 60);
            }
            "currentschema" if pg => p.schema = Some(v.to_string()),
            "applicationname" if pg => p.app = v.to_string(),
            "tcpkeepalive" | "logintimeout" | "sockettimeout" | "prepare_threshold" | "preparethreshold" | "loggerlevel" | "stringtype" | "useunicode" | "characterencoding" | "servertimezone"
            | "allowpublickeyretrieval" | "zerodatetimebehavior" | "tinyint1isbit" | "permitmysqlscheme" | "autoreconnect" | "usecompression" => {}
            _ => {
                let known = if pg { "sslmode, ssl, connectTimeout, currentSchema, ApplicationName" } else { "sslMode, useSsl, trustServerCertificate, connectTimeout" };
                return Err(t!("Paramètre non pris en charge : {k}. Reconnus : {known}.", "Unsupported parameter: {k}. Known: {known}.").into());
            }
        }
    }
    Ok(p)
}

#[derive(Debug)]
struct Lenient {
    inner: Option<Arc<WebPkiServerVerifier>>,
    provider: Arc<CryptoProvider>,
}

impl ServerCertVerifier for Lenient {
    fn verify_server_cert(&self, end: &CertificateDer<'_>, mid: &[CertificateDer<'_>], name: &ServerName<'_>, ocsp: &[u8], now: UnixTime) -> Result<ServerCertVerified, rustls::Error> {
        match &self.inner {
            None => Ok(ServerCertVerified::assertion()),
            Some(v) => match v.verify_server_cert(end, mid, name, ocsp, now) {
                Err(rustls::Error::InvalidCertificate(rustls::CertificateError::NotValidForName | rustls::CertificateError::NotValidForNameContext { .. })) => Ok(ServerCertVerified::assertion()),
                r => r,
            },
        }
    }

    fn verify_tls12_signature(&self, m: &[u8], c: &CertificateDer<'_>, d: &DigitallySignedStruct) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls12_signature(m, c, d, &self.provider.signature_verification_algorithms)
    }

    fn verify_tls13_signature(&self, m: &[u8], c: &CertificateDer<'_>, d: &DigitallySignedStruct) -> Result<HandshakeSignatureValid, rustls::Error> {
        verify_tls13_signature(m, c, d, &self.provider.signature_verification_algorithms)
    }

    fn supported_verify_schemes(&self) -> Vec<rustls::SignatureScheme> {
        self.provider.signature_verification_algorithms.supported_schemes()
    }
}

#[allow(deprecated)]
fn pg_tls(tls: Tls) -> Res<tokio_postgres_rustls::MakeRustlsConnect> {
    let provider = Arc::new(rustls::crypto::ring::default_provider());
    let roots = Arc::new(rustls::RootCertStore { roots: webpki_roots::TLS_SERVER_ROOTS.to_vec() });
    let builder = rustls::ClientConfig::builder_with_provider(provider.clone()).with_safe_default_protocol_versions().map_err(|e| e.to_string())?;
    let config = match tls {
        Tls::Full => builder.with_root_certificates(roots).with_no_client_auth(),
        Tls::Ca => {
            let inner = WebPkiServerVerifier::builder_with_provider(roots, provider.clone()).build().map_err(|e| e.to_string())?;
            builder.dangerous().with_custom_certificate_verifier(Arc::new(Lenient { inner: Some(inner), provider })).with_no_client_auth()
        }
        // libpq's require: encrypted, the certificate is not checked.
        _ => builder.dangerous().with_custom_certificate_verifier(Arc::new(Lenient { inner: None, provider })).with_no_client_auth(),
    };
    Ok(tokio_postgres_rustls::MakeRustlsConnect::new(config))
}

pub fn open(data: &Path, conn: &Value, write: bool, password: Option<String>, tunnels: &mut Tunnels) -> Res<Db> {
    let kind = str(conn, "type");
    let mut host = if str(conn, "host").is_empty() { "127.0.0.1".to_string() } else { str(conn, "host") };
    let mut port = if str(conn, "port").is_empty() { default_port(&kind) } else { str(conn, "port").parse().map_err(|_| t!("Port invalide.", "Invalid port."))? };
    if !str(&conn["ssh"], "host").is_empty() {
        let local = free_port()?;
        ssh(data, &conn["ssh"], &host, port, local, tunnels)?;
        host = "127.0.0.1".into();
        port = local;
    }
    if !str(&conn["k8s"], "resource").is_empty() {
        let local = free_port()?;
        kube(&conn["k8s"], port, local, tunnels)?;
        host = "127.0.0.1".into();
        port = local;
    }
    let p = params(&kind, &str(conn, "params"))?;
    let password = match password {
        Some(p) => Some(p),
        None => read_password(data, conn)?,
    };
    let database = str(conn, "database");
    let left = crate::left();
    if kind == "postgresql" {
        let mut cfg = postgres::Config::new();
        cfg.host(&host).port(port).user(&str(conn, "user")).application_name(&p.app).connect_timeout(Duration::from_secs(p.timeout));
        if !database.is_empty() {
            cfg.dbname(&database);
        }
        if let Some(pw) = &password {
            cfg.password(pw);
        }
        cfg.ssl_mode(match p.tls {
            Tls::Off => postgres::config::SslMode::Disable,
            Tls::Prefer => postgres::config::SslMode::Prefer,
            _ => postgres::config::SslMode::Require,
        });
        let notices: Arc<Mutex<Vec<String>>> = Arc::default();
        let said = notices.clone();
        cfg.notice_callback(move |n| said.lock().unwrap().push(n.message().to_string()));
        let client = cfg.connect(pg_tls(p.tls)?)?;
        let mut db = Db::pg(client, notices, host, port);
        db.batch(&pg_setup(&db, &p, write, left))?;
        db.version = db.one("SHOW server_version")?.unwrap_or_default();
        return Ok(db);
    }
    let ssl = match p.tls {
        Tls::Off => None,
        Tls::Prefer | Tls::Trust => Some(mysql::SslOpts::default().with_danger_accept_invalid_certs(true).with_danger_skip_domain_validation(true)),
        Tls::Ca => Some(mysql::SslOpts::default().with_danger_skip_domain_validation(true)),
        Tls::Full => Some(mysql::SslOpts::default()),
    };
    let opts = mysql::OptsBuilder::new()
        .ip_or_hostname(Some(host.clone()))
        .tcp_port(port)
        .user(Some(str(conn, "user")))
        .pass(password)
        .db_name(if database.is_empty() { None } else { Some(database) })
        .prefer_socket(false)
        .tcp_connect_timeout(Some(Duration::from_secs(p.timeout)))
        .ssl_opts(ssl);
    let conn = match mysql::Conn::new(opts.clone()) {
        Err(mysql::Error::DriverError(mysql::DriverError::TlsNotSupported)) if p.tls == Tls::Prefer => mysql::Conn::new(opts.ssl_opts(None))?,
        r => r?,
    };
    let mut db = Db::my(conn, host, port);
    db.version = db.one("SELECT VERSION()")?.unwrap_or_default();
    db.maria = db.version.to_lowercase().contains("mariadb");
    my_setup(&mut db, write, left)?;
    Ok(db)
}

fn pg_setup(db: &Db, p: &Params, write: bool, left: u64) -> String {
    // Without READ ONLY on the session, read-only would only hold inside explicit transactions.
    let mut setup = format!("SET datestyle TO ISO; SET standard_conforming_strings TO on; SET statement_timeout TO {}", left * 1000);
    if !write {
        setup += "; SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY";
    }
    if let Some(s) = &p.schema {
        setup += &format!("; SELECT set_config('search_path', {}, false)", db.lit(s));
    }
    setup
}

fn my_setup(db: &mut Db, write: bool, left: u64) -> Res<()> {
    let _ = db.batch(&if db.maria { format!("SET SESSION max_statement_time = {left}") } else { format!("SET SESSION max_execution_time = {}", left * 1000) });
    if !write {
        db.batch("SET SESSION TRANSACTION READ ONLY")?;
    }
    Ok(())
}

// A kept session goes back to how `open` left it, whatever the previous request ran; an error means it is gone.
pub fn reset(db: &mut Db, conn: &Value, write: bool) -> Res<()> {
    let p = params(&str(conn, "type"), &str(conn, "params"))?;
    let left = crate::left();
    if db.kind == Kind::Pg {
        let setup = pg_setup(db, &p, write, left);
        db.reset_pg(&format!("ROLLBACK; SET SESSION AUTHORIZATION DEFAULT; RESET ALL; {setup}"))?;
    } else {
        db.reset_my()?;
        my_setup(db, write, left)?;
    }
    db.notices.lock().unwrap().clear();
    Ok(())
}

fn esc(s: &str) -> String {
    s.replace('\\', "\\\\").replace(':', "\\:")
}

// Through SSH the host is `user@ssh-host/db-host`, so that two servers never share a password line.
pub fn key_of(conn: &Value) -> [String; 4] {
    let ssh = &conn["ssh"];
    let mut host = if str(conn, "host").is_empty() { "127.0.0.1".to_string() } else { str(conn, "host") };
    if !str(ssh, "host").is_empty() {
        host = format!("{}{}/{host}", if str(ssh, "user").is_empty() { String::new() } else { str(ssh, "user") + "@" }, str(ssh, "host"));
    }
    let mut port = if str(conn, "port").is_empty() { default_port(&str(conn, "type")).to_string() } else { str(conn, "port") };
    let k8s = &conn["k8s"];
    if !str(k8s, "resource").is_empty() {
        host = format!("k8s/{}/{}/{}", str(k8s, "context"), str(k8s, "namespace"), str(k8s, "resource"));
        if !str(k8s, "port").is_empty() {
            port = str(k8s, "port");
        }
    }
    [host, port, str(conn, "database"), str(conn, "user")]
}

pub fn fields(line: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut chars = line.chars();
    while let Some(ch) = chars.next() {
        if ch == '\\' {
            match chars.next() {
                Some(n) => cur.push(n),
                None => cur.push(ch),
            }
        } else if ch == ':' && out.len() < 4 {
            out.push(std::mem::take(&mut cur));
        } else {
            cur.push(ch);
        }
    }
    out.push(cur);
    out
}

fn lines(file: &Path) -> Res<Vec<String>> {
    if !file.exists() {
        return Ok(Vec::new());
    }
    Ok(std::fs::read_to_string(file)?.lines().map(|l| l.trim_end_matches('\r').to_string()).collect())
}

pub fn read_password(data: &Path, conn: &Value) -> Res<Option<String>> {
    let key = key_of(conn);
    for line in lines(&data.join("pgpass"))? {
        if line.trim().is_empty() || line.starts_with('#') {
            continue;
        }
        let f = fields(&line);
        if f.len() == 5 && (0..4).all(|i| f[i] == "*" || f[i] == key[i]) {
            return Ok(Some(f[4].clone()));
        }
    }
    Ok(None)
}

pub fn save_password(data: &Path, conn: &Value, password: Option<&str>) -> Res<()> {
    let file = data.join("pgpass");
    let key = key_of(conn);
    let mut kept: Vec<String> = lines(&file)?
        .into_iter()
        .filter(|l| {
            let f = fields(l);
            !l.trim().is_empty() && !(f.len() == 5 && f[..4] == key)
        })
        .collect();
    if let Some(p) = password {
        kept.push(format!("{}:{}", key.iter().map(|k| esc(k)).collect::<Vec<_>>().join(":"), esc(p)));
    }
    std::fs::create_dir_all(data)?;
    let mut text = kept.join("\n");
    if !text.is_empty() {
        text.push('\n');
    }
    let mut o = std::fs::OpenOptions::new();
    o.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut o, 0o600);
    use std::io::Write;
    o.open(&file)?.write_all(text.as_bytes())?;
    #[cfg(unix)]
    std::fs::set_permissions(&file, std::os::unix::fs::PermissionsExt::from_mode(0o600))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn pgpass_fields() {
        assert_eq!(fields("h\\:1:5432:db:u:p\\:w:x"), ["h:1", "5432", "db", "u", "p:w:x"]);
    }

    #[test]
    fn passwords_round_trip() {
        let dir = std::env::temp_dir().join(format!("sq-db-{}", std::process::id()));
        let conn = json!({ "type": "postgresql", "host": "db", "database": "app", "user": "me", "ssh": { "host": "bastion", "user": "deploy" } });
        save_password(&dir, &conn, Some("s:e\\cret")).unwrap();
        save_password(&dir, &conn, Some("new:one")).unwrap();
        assert_eq!(read_password(&dir, &conn).unwrap().as_deref(), Some("new:one"));
        assert_eq!(std::fs::read_to_string(dir.join("pgpass")).unwrap().lines().count(), 1);
        #[cfg(unix)]
        assert_eq!(std::os::unix::fs::PermissionsExt::mode(&std::fs::metadata(dir.join("pgpass")).unwrap().permissions()) & 0o777, 0o600);
        let other = json!({ "type": "postgresql", "host": "db", "database": "app", "user": "me" });
        assert_eq!(read_password(&dir, &other).unwrap(), None);
        save_password(&dir, &conn, None).unwrap();
        assert_eq!(read_password(&dir, &conn).unwrap(), None);
        std::fs::remove_dir_all(&dir).unwrap();
    }

    // Lines as Engine.java wrote them: the engine reads the same file.
    #[test]
    fn java_pgpass_is_read() {
        let dir = std::env::temp_dir().join(format!("sq-db-java-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(
            dir.join("pgpass"),
            "deploy@bastion/db:5432:app:me:p\\:w\\\\d\r\n127.0.0.1:3306:shop:app:secret\r\nk8s/prod/shop/svc/pg:6543:app:me:k8s\r\nlegacy:1521:XE:scott:tiger\n",
        )
        .unwrap();
        let ssh = json!({ "type": "postgresql", "host": "db", "database": "app", "user": "me", "ssh": { "host": "bastion", "user": "deploy" } });
        assert_eq!(read_password(&dir, &ssh).unwrap().as_deref(), Some("p:w\\d"));
        let my = json!({ "type": "mysql", "host": "", "port": "", "database": "shop", "user": "app " });
        assert_eq!(read_password(&dir, &my).unwrap().as_deref(), Some("secret"));
        let k8s = json!({ "type": "postgresql", "host": "x", "database": "app", "user": "me", "k8s": { "context": "prod", "namespace": "shop", "resource": "svc/pg", "port": "6543" } });
        assert_eq!(read_password(&dir, &k8s).unwrap().as_deref(), Some("k8s"));
        let oracle = json!({ "type": "oracle", "host": "legacy", "database": "XE", "user": "scott" });
        save_password(&dir, &oracle, None).unwrap();
        assert!(!std::fs::read_to_string(dir.join("pgpass")).unwrap().contains("legacy"));
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn connection_parameters() {
        let pg = params("postgresql", "sslmode=require&connectTimeout=5&currentSchema=shop").unwrap();
        assert_eq!((pg.tls, pg.timeout, pg.schema.as_deref()), (Tls::Trust, 5, Some("shop")));
        assert_eq!(params("postgresql", "").unwrap().tls, Tls::Prefer);
        assert_eq!(params("postgresql", "?sslmode=verify-full").unwrap().tls, Tls::Full);
        assert_eq!(params("mysql", "").unwrap().tls, Tls::Off);
        assert_eq!(params("mysql", "sslMode=VERIFY_CA&connectTimeout=5000").unwrap().tls, Tls::Ca);
        assert_eq!(params("mysql", "useSsl=true").unwrap().tls, Tls::Full);
        assert_eq!(params("mysql", "sslMode=trust").unwrap().tls, Tls::Trust);
        assert!(params("postgresql", "sslfactory=x").is_err());
        assert!(params("postgresql", "sslmode=nope").is_err());
        for (ssl, tls) in [("disable", Tls::Off), ("prefer", Tls::Prefer), ("require", Tls::Trust), ("verify-ca", Tls::Ca), ("verify-full", Tls::Full)] {
            let pg = params("postgresql", &format!("ApplicationName=x&sslmode={ssl}&connectTimeout=10&currentSchema=s")).unwrap();
            assert_eq!((pg.tls, pg.timeout, pg.schema.as_deref(), pg.app.as_str()), (tls, 10, Some("s"), "x"));
            let my = params("mysql", &format!("sslMode={ssl}&connectTimeout=10000")).unwrap();
            assert_eq!((my.tls, my.timeout), (tls, 10));
        }
    }
}
