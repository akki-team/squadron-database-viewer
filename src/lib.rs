thread_local! {
    static EN: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

pub fn en() -> bool {
    EN.with(std::cell::Cell::get)
}

macro_rules! t {
    ($fr:literal, $en:literal $(, $a:expr)*) => {
        if $crate::en() { format!($en $(, $a)*) } else { format!($fr $(, $a)*) }
    };
}

mod sql;

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use squadron_extension_api::{Agent, Extension, Request, host, squadron_extension};
use std::cell::Cell;
use std::time::{SystemTime, UNIX_EPOCH};

struct Db;

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default)]
pub struct Ssh {
    pub host: String,
    pub port: String,
    pub user: String,
    pub key: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default)]
pub struct K8s {
    pub context: String,
    pub namespace: String,
    pub resource: String,
    pub port: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(default)]
pub struct Conn {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub host: String,
    pub port: String,
    pub database: String,
    pub user: String,
    pub file: String,
    pub params: String,
    pub ssh: Option<Ssh>,
    pub k8s: Option<K8s>,
    pub prod: bool,
    pub readonly: bool,
    pub color: String,
}

const DRIVERS: [(&str, &str); 5] = [
    ("postgresql-42.7.14.jar", "https://repo1.maven.org/maven2/org/postgresql/postgresql/42.7.14/postgresql-42.7.14.jar"),
    ("mariadb-java-client-4.0.0.jar", "https://repo1.maven.org/maven2/org/mariadb/jdbc/mariadb-java-client/4.0.0/mariadb-java-client-4.0.0.jar"),
    ("sqlite-jdbc-3.54.1.0.jar", "https://repo1.maven.org/maven2/org/xerial/sqlite-jdbc/3.54.1.0/sqlite-jdbc-3.54.1.0.jar"),
    ("mssql-jdbc-13.6.2.jre11.jar", "https://repo1.maven.org/maven2/com/microsoft/sqlserver/mssql-jdbc/13.6.2.jre11/mssql-jdbc-13.6.2.jre11.jar"),
    ("ojdbc11-23.26.3.0.0.jar", "https://repo1.maven.org/maven2/com/oracle/database/jdbc/ojdbc11/23.26.3.0.0/ojdbc11-23.26.3.0.0.jar"),
];

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

thread_local! {
    static COUNTER: Cell<u64> = const { Cell::new(0) };
}

fn new_id() -> String {
    let n = COUNTER.with(|c| {
        c.set(c.get() + 1);
        c.get()
    });
    format!("{:x}{n:x}", now())
}


fn get<T: serde::de::DeserializeOwned>(key: &str) -> Option<T> {
    host::state_get(key).and_then(|s| serde_json::from_str(&s).ok())
}

fn put<T: Serialize>(key: &str, value: &T) -> Result<(), String> {
    let saved = serde_json::to_string(value).map_err(|e| e.to_string())?;
    host::state_set(key, Some(&saved));
    if host::state_get(key).as_deref() != Some(saved.as_str()) {
        return Err(t!("Non enregistré : l’espace de 1 Mo que Squadron garde pour l’extension est plein.", "Not saved: the 1 MB Squadron keeps for the extension is full."));
    }
    Ok(())
}

// With `exec`, `agent.project` is the project's folder: stable, and shared by its worktrees.
fn connections(project: &str) -> Vec<Conn> {
    get(&format!("connections:{project}")).unwrap_or_default()
}

fn connection(project: &str, id: &str) -> Result<Conn, String> {
    connections(project).into_iter().find(|c| c.id == id).ok_or_else(|| t!("Connexion introuvable.", "Connection not found."))
}


// install-engine.sh puts a dev build in the data folder; an installed extension carries its own.
fn engine_paths(data: &str) -> Vec<String> {
    let mut paths = vec![format!("{data}/engine/sq-db.jar")];
    if let Some((base, _)) = data.rsplit_once("/extensions-data/") {
        paths.push(format!("{base}/extensions/db/engine/sq-db.jar"));
    }
    paths
}

fn run_engine(request: &Value) -> Result<Value, String> {
    let data = host::data_dir();
    let input = request.to_string();
    for jar in engine_paths(&data) {
        let lang = format!("-Duser.language={}", if en() { "en" } else { "fr" });
        let out = host::exec_input("java", &[lang, "-jar".to_string(), jar, data.clone()], Some(&data), &input)?;
        if out.stderr.contains("Unable to access jarfile") {
            continue;
        }
        return serde_json::from_str(out.stdout.trim()).map_err(|_| {
            let said = format!("{}\n{}", out.stdout.trim(), out.stderr.trim()).trim().to_string();
            if said.is_empty() { t!("Le moteur s’est arrêté (code {}).", "The engine stopped (code {}).", out.code) } else { said }
        });
    }
    Err(t!("Moteur introuvable : lancez ./install-engine.sh dans le dossier de l’extension.", "Engine not found: run ./install-engine.sh in the extension’s folder."))
}

fn engine(mut request: Value) -> Result<Value, String> {
    request["lang"] = json!(if en() { "en" } else { "fr" });
    for _ in 0..2 {
        let answer = run_engine(&request)?;
        if answer["ok"].as_bool() == Some(true) {
            return Ok(answer);
        }
        let error = answer["error"].as_str().map_or_else(|| t!("Erreur inconnue du moteur.", "Unknown engine error."), str::to_string);
        let Some(jar) = error.strip_prefix("missing-driver:") else { return Err(error) };
        let (name, url) = DRIVERS.iter().find(|(n, _)| *n == jar).ok_or(t!("Pilote inconnu : {jar}", "Unknown driver: {jar}"))?;
        let saved = host::download(&Request { method: "GET".into(), url: url.to_string(), headers: vec![], body: None }, &format!("drivers/{name}"))?;
        if saved.status != 200 {
            return Err(t!("Maven Central a répondu {} pour {name}.", "Maven Central answered {} for {name}.", saved.status));
        }
    }
    Err(t!("Le pilote téléchargé ne correspond pas à l’empreinte attendue.", "The downloaded driver does not match its expected SHA-256."))
}

fn engine_conn(c: &Conn) -> Value {
    json!({ "type": c.kind, "host": c.host, "port": c.port, "database": c.database, "user": c.user, "file": c.file, "params": c.params, "ssh": c.ssh, "k8s": c.k8s })
}


fn post(message: Value) {
    host::panel_post("main", &message.to_string());
}

fn text(m: &Value, k: &str) -> String {
    m[k].as_str().unwrap_or_default().to_string()
}

fn history(id: &str) -> Vec<String> {
    get(&format!("history:{id}")).unwrap_or_default()
}

fn remember_query(id: &str, query: &str) {
    let mut list: Vec<String> = history(id).into_iter().filter(|q| q != query).collect();
    list.insert(0, query.to_string());
    list.truncate(30);
    let _ = put(&format!("history:{id}"), &list);
}

// 0.1.0 kept one console per connection, as a string.
fn consoles(id: &str) -> serde_json::Map<String, Value> {
    match get::<Value>(&format!("sql:{id}")) {
        Some(Value::Object(m)) => m,
        Some(Value::String(s)) => serde_json::Map::from_iter([("1".to_string(), Value::String(s))]),
        _ => serde_json::Map::new(),
    }
}

fn save(project: &str, m: &Value) -> Result<Value, String> {
    let mut conn: Conn = serde_json::from_value(m["conn"].clone()).map_err(|e| t!("Connexion illisible : {e}", "Unreadable connection: {e}"))?;
    sql::check(&conn)?;
    let password = m["password"].as_str().filter(|p| !p.is_empty());
    let mut list = connections(project);
    let old = list.iter().find(|c| c.id == conn.id && !conn.id.is_empty()).cloned();
    if let Some(old) = &old {
        // The password file is keyed by host, port, database and user: when one of them changes, the old line goes.
        if sql::password_key(old) != sql::password_key(&conn) {
            if password.is_none() && conn.kind != "sqlite" {
                return Err(t!("Ressaisissez le mot de passe : l’hôte, le port, la base, l’utilisateur ou le SSH a changé.", "Type the password again: the host, port, database, user or tunnel changed."));
            }
            engine(json!({ "action": "password", "conn": engine_conn(old), "password": null }))?;
        }
    }
    if conn.id.is_empty() {
        conn.id = new_id();
    }
    if let Some(p) = password {
        engine(json!({ "action": "password", "conn": engine_conn(&conn), "password": p }))?;
    }
    match list.iter_mut().find(|c| c.id == conn.id) {
        Some(c) => *c = conn.clone(),
        None => list.push(conn.clone()),
    }
    put(&format!("connections:{project}"), &list)?;
    Ok(json!({ "type": "saved", "id": conn.id, "connections": list }))
}

fn statements(m: &Value) -> Result<Vec<String>, String> {
    let list: Vec<String> = m["statements"]
        .as_array()
        .map(|a| a.iter().filter_map(|s| s.as_str()).filter(|s| !s.trim().is_empty()).map(str::to_string).collect())
        .unwrap_or_default();
    if list.is_empty() {
        return Err(t!("Aucune requête.", "No query."));
    }
    if list.iter().map(String::len).sum::<usize>() > 1_000_000 {
        return Err(t!("Script trop long : 1 Mo au plus.", "Script too long: 1 MB at most."));
    }
    Ok(list)
}

fn writable(conn: &Conn, m: &Value) -> Result<(), String> {
    if conn.readonly {
        return Err(t!("Connexion en lecture seule : décochez « Lecture seule » dans ses réglages pour modifier.", "Read-only connection: untick “Read-only” in its settings to make changes."));
    }
    sql::gate(conn, false, &text(m, "confirm")).map(|_| ())
}

fn request(action: &str, conn: &Conn, m: &Value, keys: &[&str]) -> Value {
    let mut r = json!({ "action": action, "conn": engine_conn(conn) });
    for k in keys {
        r[*k] = m[*k].clone();
    }
    r
}

fn answer(kind: &str, agent: &Agent, m: &Value) -> Result<Value, String> {
    let project = agent.project.as_str();
    let id = text(m, "id");
    Ok(match kind {
        "ready" => json!({ "type": "init", "connections": connections(project), "ui": get::<Value>(&format!("ui:{project}")) }),
        "ui" => {
            let ui = &m["ui"];
            if ui.to_string().len() < 50_000 {
                put(&format!("ui:{project}"), ui)?;
            }
            json!({ "type": "ui" })
        }
        "save" => save(project, m)?,
        "delete" => {
            let conn = connection(project, &id)?;
            if conn.kind != "sqlite" {
                engine(json!({ "action": "password", "conn": engine_conn(&conn), "password": null }))?;
            }
            let list: Vec<Conn> = connections(project).into_iter().filter(|c| c.id != id).collect();
            put(&format!("connections:{project}"), &list)?;
            for key in [format!("history:{id}"), format!("sql:{id}")] {
                host::state_set(&key, None);
            }
            json!({ "type": "deleted", "id": id, "connections": list })
        }
        "test" => {
            let conn: Conn = serde_json::from_value(m["conn"].clone()).map_err(|e| e.to_string())?;
            sql::check(&conn)?;
            let password = m["password"].as_str().filter(|p| !p.is_empty());
            let r = engine(json!({ "action": "test", "conn": engine_conn(&conn), "password": password }))?;
            json!({ "type": "tested", "server": r["server"] })
        }
        "tree" => {
            let conn = connection(project, &id)?;
            let r = engine(json!({ "action": "tree", "conn": engine_conn(&conn) }))?;
            json!({ "type": "tree", "id": id, "schemas": r["schemas"] })
        }
        "tables" => {
            let conn = connection(project, &id)?;
            let r = engine(request("tables", &conn, m, &["schema"]))?;
            json!({ "type": "tables", "id": id, "schema": m["schema"], "tables": r["tables"], "routines": r["routines"] })
        }
        "columns" | "ddl" | "schema" => {
            let conn = connection(project, &id)?;
            let r = engine(request(kind, &conn, m, &["schema", "table", "name", "kind", "sig"]))?;
            json!({ "type": kind, "id": id, "schema": m["schema"], "result": r })
        }
        // The filter is the user's own SQL: only safe because rows run on a read-only connection.
        "rows" => {
            let conn = connection(project, &id)?;
            let r = engine(request("rows", &conn, m, &["schema", "table", "where", "order", "orderBy", "limit", "offset", "count", "meta"]))?;
            json!({ "type": "rows", "result": r })
        }
        "console" => json!({ "type": "console", "id": id, "sql": consoles(&id), "history": history(&id) }),
        "sql" => {
            let n = text(m, "n");
            if n.is_empty() || n.len() > 8 {
                return Err(t!("Console inconnue.", "Unknown console."));
            }
            let mut all = consoles(&id);
            match text(m, "sql") {
                s if s.is_empty() && n != "1" => all.remove(&n),
                s => all.insert(n, Value::String(s)),
            };
            if Value::Object(all.clone()).to_string().len() > 200_000 {
                return Err(t!("Consoles trop longues pour être gardées (200 Ko) : leur texte reste là jusqu’à leur fermeture.", "Consoles too long to keep (200 KB): their text stays until you close them."));
            }
            put(&format!("sql:{id}"), &all)?;
            json!({ "type": "sql-saved" })
        }
        "script" => {
            let conn = connection(project, &id)?;
            let list = statements(m)?;
            let read = list.iter().all(|s| sql::is_read(s));
            // An automatic refresh never writes, whatever the query looks like.
            let write = sql::gate(&conn, read, &text(m, "confirm"))? && m["again"] != true;
            let ran = m["text"].as_str().filter(|t| !t.trim().is_empty() && t.len() < 20_000).map_or_else(|| list.join(";\n"), str::to_string);
            remember_query(&id, &ran);
            let r = engine(json!({ "action": "script", "conn": engine_conn(&conn), "statements": list, "transaction": m["transaction"], "write": write }))?;
            json!({ "type": "script", "result": r, "history": history(&id) })
        }
        // Prepared, never run: the server parses and resolves the names, nothing executes.
        "check" => {
            let conn = connection(project, &id)?;
            let list = statements(m)?;
            let r = engine(json!({ "action": "check", "conn": engine_conn(&conn), "statements": list }))?;
            json!({ "type": "checked", "result": r, "seq": m["seq"] })
        }
        "dump" => {
            let conn = connection(project, &id)?;
            sql::gate(&conn, true, &text(m, "confirm"))?;
            json!({ "type": "dumped", "result": engine(request("dump", &conn, m, &["schema", "table", "what", "dir"]))? })
        }
        "dashboard" => {
            let conn = connection(project, &id)?;
            json!({ "type": "dashboard", "result": engine(request("dashboard", &conn, m, &[]))? })
        }
        "transfer" => {
            let conn = connection(project, &id)?;
            let target = connection(project, &text(m, "targetId"))?;
            writable(&target, m)?;
            sql::gate(&conn, true, &text(m, "confirmSource"))?;
            if !m["tables"].as_array().is_some_and(|t| !t.is_empty() && t.len() <= 500) {
                return Err(t!("Choisissez de 1 à 500 tables.", "Choose 1 to 500 tables."));
            }
            let mut r = request("transfer", &conn, m, &["schema", "targetSchema", "tables", "create", "empty"]);
            r["target"] = engine_conn(&target);
            json!({ "type": "transferred", "result": engine(r)? })
        }
        "generate" => {
            let conn = connection(project, &id)?;
            let preview = m["preview"].as_bool() == Some(true);
            if !preview {
                writable(&conn, m)?;
            }
            let mut r = request("generate", &conn, m, &["schema", "table", "count", "preview"]);
            r["write"] = json!(!preview);
            json!({ "type": "generated", "result": engine(r)?, "preview": preview })
        }
        "edit" => {
            let conn = connection(project, &id)?;
            writable(&conn, m)?;
            if !m["changes"].as_array().is_some_and(|c| !c.is_empty() && c.len() <= 1000) {
                return Err(t!("Aucune modification, ou plus de 1 000 à la fois.", "No change, or more than 1,000 at once."));
            }
            let mut r = request("edit", &conn, m, &["schema", "table", "changes"]);
            r["write"] = json!(true);
            json!({ "type": "edited", "result": engine(r)? })
        }
        "import" => {
            let conn = connection(project, &id)?;
            writable(&conn, m)?;
            if text(m, "csv").len() > 8_000_000 {
                return Err(t!("Fichier trop gros pour passer par le panneau : 8 Mo au plus. Au-delà, demandez-le à un agent (COPY, LOAD DATA).", "File too large to go through the panel: 8 MB at most. Beyond that, ask an agent (COPY, LOAD DATA)."));
            }
            let mut r = request("import", &conn, m, &["schema", "table", "csv", "emptyNull"]);
            r["write"] = json!(true);
            json!({ "type": "imported", "result": engine(r)? })
        }
        "export" => {
            let conn = connection(project, &id)?;
            let query = text(m, "sql");
            if !query.is_empty() {
                if !sql::is_read(&query) {
                    return Err(t!("L’export ne lance qu’une requête qui lit (SELECT, WITH…).", "Export only runs a query that reads (SELECT, WITH…)."));
                }
                sql::gate(&conn, true, &text(m, "confirm"))?;
            }
            let r = engine(request("export", &conn, m, &["sql", "schema", "table", "where", "order", "orderBy", "format", "sep", "dir", "name"]))?;
            json!({ "type": "exported", "result": r })
        }
        _ => return Err(t!("Demande inconnue : {kind}.", "Unknown request: {kind}.")),
    })
}

impl Extension for Db {
    fn on_event(name: String, agent: Option<Agent>, data: String) {
        if name == "options.changed" {
            post(json!({ "type": "options", "options": serde_json::from_str::<Value>(&data).unwrap_or_default() }));
            return;
        }
        if name != "panel.message" {
            return;
        }
        let data: Value = serde_json::from_str(&data).unwrap_or_default();
        let m = &data["message"];
        EN.with(|e| e.set(m["lang"] == "en"));
        let kind = m["type"].as_str().unwrap_or_default();
        let Some(agent) = agent else { return };
        let mut reply = answer(kind, &agent, m).unwrap_or_else(|e| json!({ "type": "error", "for": kind, "tab": m["tab"], "id": m["id"], "message": e }));
        if reply.get("tab").is_none_or(Value::is_null) {
            reply["tab"] = m["tab"].clone();
        }
        reply["to"] = m["to"].clone();
        post(reply);
    }
}

squadron_extension!(Db);
