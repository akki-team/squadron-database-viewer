use crate::Conn;

fn plain(s: &str, extra: &str) -> bool {
    s.chars().all(|c| c.is_ascii_alphanumeric() || extra.contains(c))
}

// `ssh` would read a host like `-oProxyCommand=…` as an option and run it.
fn host_like(s: &str) -> bool {
    !s.starts_with('-') && s.len() <= 253 && plain(s, "._-")
}

fn port_like(s: &str) -> bool {
    s.is_empty() || s.parse::<u16>().is_ok_and(|p| p > 0)
}

fn path_like(s: &str) -> bool {
    (s.starts_with('/') || s.starts_with("~/")) && !s.chars().any(char::is_control)
}

pub const COLORS: [&str; 8] = ["red", "orange", "yellow", "green", "teal", "blue", "violet", "grey"];

// Trust boundary: the panel's page sends these fields.
pub fn check(c: &Conn) -> Result<(), String> {
    if !c.color.is_empty() && !COLORS.contains(&c.color.as_str()) {
        return Err(t!("Couleur inconnue.", "Unknown color."));
    }
    let name = c.name.trim();
    if name.is_empty() || name.chars().count() > 60 || name.chars().any(char::is_control) {
        return Err(t!("Donnez un nom à la connexion (60 caractères au plus).", "Give the connection a name (60 characters at most)."));
    }
    if let Some(e) = dropped(&c.kind) {
        return Err(e);
    }
    match c.kind.as_str() {
        "postgresql" | "mysql" => {
            if !c.host.is_empty() && !host_like(&c.host) {
                return Err(t!("Hôte invalide : lettres, chiffres, points et tirets.", "Invalid host: letters, digits, dots and dashes."));
            }
            if !port_like(&c.port) {
                return Err(t!("Port invalide.", "Invalid port."));
            }
            if c.database.len() > 64 || !plain(&c.database, "_.$-") {
                return Err(t!("Nom de base invalide.", "Invalid database name."));
            }
            if c.user.trim().is_empty() || c.user.len() > 64 || c.user.chars().any(char::is_control) {
                return Err(t!("Indiquez l’utilisateur.", "Give the user."));
            }
            if c.params.chars().any(|ch| ch.is_whitespace() || ch.is_control()) {
                return Err(t!("Paramètres invalides : sans espace, comme sslmode=require&connectTimeout=5.", "Invalid parameters: no spaces, such as sslmode=require&connectTimeout=5."));
            }
        }
        _ => return Err(t!("Type de base inconnu.", "Unknown database type.")),
    }
    if let Some(ssh) = c.ssh.as_ref().filter(|s| !s.host.is_empty()) {
        if !host_like(&ssh.host) {
            return Err(t!("Hôte SSH invalide : un nom de ~/.ssh/config ou une adresse.", "Invalid SSH host: a name from ~/.ssh/config or an address."));
        }
        if !ssh.user.is_empty() && (ssh.user.starts_with('-') || !plain(&ssh.user, "._-")) {
            return Err(t!("Utilisateur SSH invalide.", "Invalid SSH user."));
        }
        if !port_like(&ssh.port) {
            return Err(t!("Port SSH invalide.", "Invalid SSH port."));
        }
        if !ssh.key.is_empty() && !path_like(&ssh.key) {
            return Err(t!("La clé SSH est un chemin complet, comme ~/.ssh/id_ed25519.", "The SSH key is a full path, such as ~/.ssh/id_ed25519."));
        }
    }
    if let Some(k) = c.k8s.as_ref().filter(|k| !k.resource.is_empty()) {
        if c.ssh.as_ref().is_some_and(|s| !s.host.is_empty()) {
            return Err(t!("SSH ou Kubernetes : choisissez un seul tunnel.", "SSH or Kubernetes: choose one tunnel."));
        }
        let name = |s: &str, extra: &str| !s.starts_with('-') && s.len() <= 253 && plain(s, extra);
        if !k.context.is_empty() && !name(&k.context, "._-:@/") {
            return Err(t!("Contexte Kubernetes invalide : un nom de kubectl config get-contexts.", "Invalid Kubernetes context: a name from kubectl config get-contexts."));
        }
        if !k.namespace.is_empty() && !name(&k.namespace, "-") {
            return Err(t!("Namespace invalide.", "Invalid namespace."));
        }
        if !name(&k.resource, "/._-") || k.resource.matches('/').count() > 1 {
            return Err(t!("Ressource invalide : svc/postgres, pod/mysql-0 ou deploy/api.", "Invalid resource: svc/postgres, pod/mysql-0 or deploy/api."));
        }
        if !port_like(&k.port) {
            return Err(t!("Port du pod invalide.", "Invalid pod port."));
        }
    }
    Ok(())
}

pub fn dropped(kind: &str) -> Option<String> {
    let name = match kind {
        "sqlite" => "SQLite",
        "sqlserver" => "SQL Server",
        "oracle" => "Oracle",
        _ => return None,
    };
    Some(t!(
        "Les connexions {} ne sont plus prises en charge depuis la version 0.5.0 de l’extension : seuls PostgreSQL et MySQL/MariaDB le sont. Supprimez cette connexion.",
        "{} connections are no longer supported since version 0.5.0 of the extension: only PostgreSQL and MySQL/MariaDB are. Delete this connection.",
        name
    ))
}

pub fn password_key(c: &Conn) -> String {
    let ssh = c.ssh.as_ref().map(|s| format!("{}@{}", s.user, s.host)).unwrap_or_default();
    let k8s = c.k8s.as_ref().filter(|k| !k.resource.is_empty()).map(|k| format!("|{}/{}/{}:{}", k.context, k.namespace, k.resource, k.port)).unwrap_or_default();
    format!("{}|{}|{}|{}|{}|{}{k8s}", c.kind, c.host, c.port, c.database, c.user, ssh)
}

pub fn gate(c: &Conn, read: bool, confirm: &str) -> Result<bool, String> {
    if c.prod {
        if read && confirm != "yes" && confirm != c.name {
            return Err(t!("Base de production : confirmez l’exécution.", "Production database: confirm the run."));
        }
        if !read && confirm != c.name {
            return Err(t!("Écriture sur la production : tapez « {} » pour confirmer.", "Writing to production: type “{}” to confirm.", c.name));
        }
    }
    Ok(!c.readonly && !(c.prod && read))
}

// Only picks the confirmation: on production a read runs on a read-only connection anyway.
pub fn is_read(sql: &str) -> bool {
    let mut s = sql.trim_start();
    loop {
        if let Some(rest) = s.strip_prefix("--") {
            s = rest.split_once('\n').map_or("", |(_, r)| r).trim_start();
        } else if let Some(rest) = s.strip_prefix("/*") {
            s = rest.split_once("*/").map_or("", |(_, r)| r).trim_start();
        } else if let Some(rest) = s.strip_prefix('(') {
            s = rest.trim_start();
        } else {
            break;
        }
    }
    let word: String = s.chars().take_while(|c| c.is_ascii_alphabetic()).collect::<String>().to_lowercase();
    matches!(word.as_str(), "select" | "with" | "show" | "explain" | "describe" | "desc" | "values" | "table")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{K8s, Ssh};

    fn pg() -> Conn {
        Conn { name: "Prod shop".into(), kind: "postgresql".into(), host: "db.akki.fr".into(), port: "5432".into(), database: "shop".into(), user: "app".into(), ..Default::default() }
    }

    #[test]
    fn reads_and_writes() {
        assert!(is_read("  -- latest\n/* x */ (SELECT 1)"));
        assert!(is_read("with a as (select 1) select * from a"));
        assert!(is_read("SHOW TABLES"));
        assert!(!is_read("delete from t"));
        assert!(!is_read("/* select */ UPDATE t SET a = 1"));
        assert!(!is_read(""));
    }

    #[test]
    fn valid_connections_pass() {
        assert!(check(&pg()).is_ok());
        let ssh = Conn { ssh: Some(Ssh { host: "bastion".into(), user: "deploy".into(), port: "22".into(), key: "~/.ssh/id_ed25519".into() }), ..pg() };
        assert!(check(&ssh).is_ok());
        assert!(check(&Conn { kind: "mysql".into(), ..pg() }).is_ok());
    }

    #[test]
    fn option_injection_is_refused() {
        let bad_ssh = |host: &str, user: &str| Conn { ssh: Some(Ssh { host: host.into(), user: user.into(), ..Default::default() }), ..pg() };
        assert!(check(&bad_ssh("-oProxyCommand=touch /tmp/x", "")).is_err());
        assert!(check(&bad_ssh("bastion", "-oProxyCommand=x")).is_err());
        assert!(check(&Conn { host: "db:1:evil".into(), ..pg() }).is_err());
        assert!(check(&Conn { port: "99999".into(), ..pg() }).is_err());
        assert!(check(&Conn { params: "a=1 b".into(), ..pg() }).is_err());
        assert!(check(&Conn { name: " ".into(), ..pg() }).is_err());
        assert!(check(&Conn { kind: "db2".into(), ..pg() }).is_err());
        for kind in ["oracle", "sqlserver", "sqlite"] {
            assert_eq!(check(&Conn { kind: kind.into(), ..pg() }), Err(dropped(kind).unwrap()));
        }
        assert!(check(&Conn { color: "red".into(), ..pg() }).is_ok());
        assert!(check(&Conn { color: "url(x)".into(), ..pg() }).is_err());
    }

    #[test]
    fn production_and_read_only_gate() {
        let dev = pg();
        assert_eq!(gate(&dev, false, ""), Ok(true));
        assert_eq!(gate(&dev, true, ""), Ok(true));
        let prod = Conn { prod: true, ..pg() };
        assert!(gate(&prod, true, "").is_err());
        assert_eq!(gate(&prod, true, "yes"), Ok(false));
        assert!(gate(&prod, false, "yes").is_err());
        assert_eq!(gate(&prod, false, "Prod shop"), Ok(true));
        let ro = Conn { readonly: true, ..pg() };
        assert_eq!(gate(&ro, false, ""), Ok(false));
    }

    #[test]
    fn password_key_follows_where_it_connects() {
        assert_eq!(password_key(&pg()), password_key(&Conn { name: "renamed".into(), prod: true, ..pg() }));
        assert_ne!(password_key(&pg()), password_key(&Conn { user: "other".into(), ..pg() }));
    }

    #[test]
    fn kubernetes_targets_are_checked() {
        let k = |context: &str, resource: &str| Conn { k8s: Some(K8s { context: context.into(), namespace: "shop".into(), resource: resource.into(), port: "5432".into() }), ..pg() };
        assert!(check(&k("arn:aws:eks:eu-west-3:12:cluster/prod", "svc/postgres")).is_ok());
        assert!(check(&k("", "pod/mysql-0")).is_ok());
        assert!(check(&k("--kubeconfig=/tmp/x", "svc/pg")).is_err());
        assert!(check(&k("", "-v=9")).is_err());
        assert!(check(&k("", "svc/a/b")).is_err());
        let both = Conn { ssh: Some(Ssh { host: "bastion".into(), ..Default::default() }), ..k("", "svc/pg") };
        assert!(check(&both).is_err());
        assert_ne!(password_key(&k("", "svc/pg")), password_key(&k("", "svc/other")));
        assert_eq!(password_key(&Conn { k8s: Some(K8s::default()), ..pg() }), password_key(&pg()));
    }

    #[test]
    fn messages_follow_the_language() {
        crate::EN.with(|e| e.set(true));
        assert_eq!(check(&Conn { port: "x".into(), ..pg() }), Err("Invalid port.".into()));
        crate::EN.with(|e| e.set(false));
        assert_eq!(check(&Conn { port: "x".into(), ..pg() }), Err("Port invalide.".into()));
    }
}
