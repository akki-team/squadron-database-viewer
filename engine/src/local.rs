use crate::db::Res;
use crate::{ok, str};
use serde_json::{Map, Value, json};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

pub fn items(list: Vec<String>) -> Map<String, Value> {
    let mut r = ok();
    r.insert("items".into(), json!(list));
    r
}

fn words(line: &str) -> Option<(String, Vec<String>)> {
    let line = line.trim();
    if line.is_empty() || line.starts_with('#') {
        return None;
    }
    let (key, rest) = line.split_once(|c: char| c.is_whitespace() || c == '=')?;
    let rest = rest.trim_start_matches(|c: char| c.is_whitespace() || c == '=');
    Some((key.to_ascii_lowercase(), rest.split_whitespace().map(|w| w.trim_matches('"').to_string()).collect()))
}

fn matches(name: &str, pattern: &str) -> bool {
    match pattern.split_once('*') {
        Some((a, b)) => name.len() >= a.len() + b.len() && name.starts_with(a) && name.ends_with(b),
        None => name == pattern,
    }
}

fn included(dir: &Path, arg: &str) -> Vec<std::path::PathBuf> {
    let path = if arg.starts_with('/') || arg.starts_with("~/") { crate::link::expand(arg) } else { dir.join(arg) };
    let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    if !name.contains('*') {
        return vec![path];
    }
    let mut files: Vec<_> = path
        .parent()
        .and_then(|p| std::fs::read_dir(p).ok())
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_file() && p.file_name().is_some_and(|n| matches(&n.to_string_lossy(), &name)))
        .collect();
    files.sort();
    files
}

pub fn ssh_hosts(dir: &Path) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let add = |text: &str, follow: bool, out: &mut Vec<String>| {
        let mut more = Vec::new();
        for (key, args) in text.lines().filter_map(words) {
            match key.as_str() {
                "host" => {
                    for h in args {
                        if !h.contains(['*', '?', '!']) && !out.contains(&h) {
                            out.push(h);
                        }
                    }
                }
                "include" if follow => more.extend(args.iter().flat_map(|a| included(dir, a))),
                _ => {}
            }
        }
        more
    };
    let main = std::fs::read_to_string(dir.join("config")).unwrap_or_default();
    for file in add(&main, true, &mut out) {
        add(&std::fs::read_to_string(file).unwrap_or_default(), false, &mut out);
    }
    out
}

pub fn ssh_keys(dir: &Path) -> Vec<String> {
    let mut keys: Vec<String> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.path().is_file())
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| !n.ends_with(".pub") && n != "config" && n != "authorized_keys" && !n.starts_with("known_hosts"))
        .filter(|n| {
            if dir.join(format!("{n}.pub")).is_file() {
                return true;
            }
            let mut head = [0u8; 16];
            let len = std::fs::File::open(dir.join(n)).and_then(|mut f| f.read(&mut head)).unwrap_or(0);
            head[..len].starts_with(b"-----BEGIN") || head[..len].starts_with(b"openssh-key-v1")
        })
        .map(|n| format!("~/.ssh/{n}"))
        .collect();
    keys.sort();
    keys
}

fn kubectl(args: &[String]) -> Res<String> {
    let out = Command::new("kubectl")
        .args(args)
        .stdin(Stdio::null())
        .output()
        .map_err(|_| t!("{} introuvable : installez-le ou ajoutez-le au PATH de Squadron.", "{} not found: install it or add it to Squadron’s PATH.", "kubectl"))?;
    if out.status.success() {
        return Ok(String::from_utf8_lossy(&out.stdout).into_owned());
    }
    let said = String::from_utf8_lossy(&out.stderr).trim().trim_start_matches("error: ").to_string();
    let low = said.to_lowercase();
    Err(if low.contains("forbidden") {
        t!("Kubernetes : droits insuffisants ({said}).", "Kubernetes: not allowed ({said}).")
    } else if low.contains("context") && (low.contains("not found") || low.contains("does not exist")) {
        t!("Kubernetes : contexte introuvable ({said}).", "Kubernetes: context not found ({said}).")
    } else if low.contains("notfound") || low.contains("not found") {
        t!("Kubernetes : introuvable ({said}).", "Kubernetes: not found ({said}).")
    } else if ["unable to connect", "connection refused", "i/o timeout", "no such host", "timeout"].iter().any(|w| low.contains(w)) {
        t!("Kubernetes : le cluster ne répond pas ({said}).", "Kubernetes: the cluster does not answer ({said}).")
    } else if said.is_empty() {
        t!("Kubernetes : kubectl a échoué (code {}).", "Kubernetes: kubectl failed (code {}).", out.status.code().unwrap_or(-1))
    } else {
        t!("Kubernetes : {said}", "Kubernetes: {said}")
    }
    .into())
}

fn ports(v: &Value) -> Vec<String> {
    let spec = &v["spec"];
    let containers = spec["containers"].as_array().or(spec["template"]["spec"]["containers"].as_array());
    let mut out: Vec<String> = spec["ports"]
        .as_array()
        .into_iter()
        .flatten()
        .map(|p| &p["port"])
        .chain(containers.into_iter().flatten().flat_map(|c| c["ports"].as_array().into_iter().flatten()).map(|p| &p["containerPort"]))
        .filter_map(Value::as_u64)
        .map(|p| p.to_string())
        .collect();
    out.dedup();
    out
}

pub fn kube(req: &Value) -> Res<Map<String, Value>> {
    let (context, namespace, resource) = (str(req, "context"), str(req, "namespace"), str(req, "resource"));
    if [&context, &namespace, &resource].iter().any(|s| s.starts_with('-')) {
        return Err(t!("Nom Kubernetes invalide.", "Invalid Kubernetes name.").into());
    }
    let mut args = vec!["--request-timeout=15s".to_string()];
    if !context.is_empty() {
        args.push(format!("--context={context}"));
    }
    let level = str(req, "level");
    if level != "contexts" && !namespace.is_empty() {
        args.push(format!("--namespace={namespace}"));
    }
    let lines = |s: String| s.lines().map(str::trim).filter(|l| !l.is_empty()).map(str::to_string).collect::<Vec<_>>();
    match level.as_str() {
        "contexts" => {
            let mut r = items(lines(kubectl(&["config".into(), "get-contexts".into(), "-o".into(), "name".into()])?));
            let current = kubectl(&["config".into(), "current-context".into()]).unwrap_or_default();
            r.insert("current".into(), json!(current.trim()));
            Ok(r)
        }
        "namespaces" => {
            args.extend(["get".into(), "namespaces".into(), "-o".into(), "name".into()]);
            Ok(items(lines(kubectl(&args)?).into_iter().map(|l| l.trim_start_matches("namespace/").to_string()).collect()))
        }
        "resources" => {
            args.extend(["get".into(), "services,pods".into(), "-o".into(), "name".into()]);
            Ok(items(lines(kubectl(&args)?).into_iter().map(|l| l.replacen("service/", "svc/", 1)).collect()))
        }
        "ports" => {
            if resource.is_empty() {
                return Err(t!("Choisissez une ressource.", "Choose a resource.").into());
            }
            args.extend(["get".into(), resource, "-o".into(), "json".into()]);
            let v: Value = serde_json::from_str(&kubectl(&args)?).map_err(|e| e.to_string())?;
            Ok(items(ports(&v)))
        }
        _ => Err(t!("Niveau inconnu : {level}.", "Unknown level: {level}.").into()),
    }
}

fn subdirs(dir: &Path) -> Vec<PathBuf> {
    let mut list: Vec<PathBuf> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| !e.file_name().to_string_lossy().starts_with('.'))
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .collect();
    list.sort_by_key(|p| p.file_name().map(|n| n.to_string_lossy().to_lowercase()));
    list
}

pub fn dirs(home: &Path, downloads: &Path, paths: &[String], reveal: &str) -> Map<String, Value> {
    let mut wanted: Vec<PathBuf> = vec![home.to_path_buf()];
    let mut open = Vec::new();
    let reveal = PathBuf::from(reveal);
    if reveal.starts_with(home) {
        let mut p = reveal.parent();
        while let Some(dir) = p.filter(|d| d.starts_with(home) && *d != home) {
            open.push(dir.display().to_string());
            wanted.push(dir.to_path_buf());
            p = dir.parent();
        }
    }
    wanted.extend(paths.iter().map(PathBuf::from).filter(|p| p.starts_with(home)));
    let mut listed = Map::new();
    for dir in wanted {
        let items: Vec<Value> = subdirs(&dir)
            .into_iter()
            .map(|p| json!({ "name": p.file_name().map(|n| n.to_string_lossy().into_owned()), "path": p.display().to_string(), "kids": !subdirs(&p).is_empty() }))
            .collect();
        listed.insert(dir.display().to_string(), json!(items));
    }
    let mut r = ok();
    r.insert("home".into(), json!(home.display().to_string()));
    r.insert("downloads".into(), json!(downloads.display().to_string()));
    r.insert("dirs".into(), Value::Object(listed));
    r.insert("open".into(), json!(open));
    r
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        let d = std::env::temp_dir().join(format!("sq-ssh-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(d.join("config.d")).unwrap();
        d
    }

    #[test]
    fn ssh_config_hosts() {
        let d = temp("hosts");
        std::fs::write(
            d.join("config"),
            "Host *\n  AddKeysToAgent yes\n# Host commented\nHost bastion db-?? !evil prod\n  Port 22\nhost=gate.example.com\nInclude config.d/*\nInclude extra\nMatch host x\n",
        )
        .unwrap();
        std::fs::write(d.join("config.d/work"), "Host work-1 \"work-2\" bastion\nInclude deeper\n").unwrap();
        std::fs::write(d.join("extra"), "  HOST   extra\n").unwrap();
        std::fs::write(d.join("deeper"), "Host too-deep\n").unwrap();
        assert_eq!(ssh_hosts(&d), ["bastion", "prod", "gate.example.com", "work-1", "work-2", "extra"]);
        assert!(ssh_hosts(&d.join("nope")).is_empty());
        std::fs::remove_dir_all(&d).unwrap();
    }

    #[test]
    fn ssh_private_keys() {
        let d = temp("keys");
        for (name, text) in [
            ("id_ed25519", "x"),
            ("id_ed25519.pub", "ssh-ed25519 AAAA"),
            ("orphan.pub", "ssh-rsa AAAA"),
            ("deploy.pem", "-----BEGIN RSA PRIVATE KEY-----\n"),
            ("raw", "openssh-key-v1\0"),
            ("known_hosts", "-----BEGIN"),
            ("config", "Host x"),
            ("notes.txt", "hello"),
        ] {
            std::fs::write(d.join(name), text).unwrap();
        }
        assert_eq!(ssh_keys(&d), ["~/.ssh/deploy.pem", "~/.ssh/id_ed25519", "~/.ssh/raw"]);
        std::fs::remove_dir_all(&d).unwrap();
    }

    #[test]
    fn kube_ports() {
        let svc = json!({ "spec": { "ports": [{ "port": 5432 }, { "port": 9187 }] } });
        assert_eq!(ports(&svc), ["5432", "9187"]);
        let pod = json!({ "spec": { "containers": [{ "ports": [{ "containerPort": 3306 }] }, { "name": "sidecar" }] } });
        assert_eq!(ports(&pod), ["3306"]);
        let deploy = json!({ "spec": { "template": { "spec": { "containers": [{ "ports": [{ "containerPort": 8080 }] }] } } } });
        assert_eq!(ports(&deploy), ["8080"]);
        assert!(kube(&json!({ "level": "ports", "resource": "-v=9" })).is_err());
    }

    #[test]
    fn folders_under_home() {
        let h = temp("dirs");
        for d in ["b/deep/er", "A", ".hidden", "b/x"] {
            std::fs::create_dir_all(h.join(d)).unwrap();
        }
        std::fs::write(h.join("file.txt"), "").unwrap();
        let s = |p: PathBuf| p.display().to_string();
        let r = dirs(&h, &h.join("A"), &[s(h.join("b")), "/etc".into()], &s(h.join("b/deep/er")));
        let names = |k: &str| r["dirs"][k].as_array().unwrap().iter().map(|i| (i["name"].as_str().unwrap().to_string(), i["kids"].as_bool().unwrap())).collect::<Vec<_>>();
        assert_eq!(names(&s(h.clone())), [("A".into(), false), ("b".into(), true), ("config.d".into(), false)]);
        assert_eq!(names(&s(h.join("b"))), [("deep".into(), true), ("x".into(), false)]);
        assert_eq!(names(&s(h.join("b/deep"))), [("er".into(), false)]);
        assert!(r["dirs"].get("/etc").is_none());
        assert_eq!(r["open"], json!([s(h.join("b/deep")), s(h.join("b"))]));
    }
}
