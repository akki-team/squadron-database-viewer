// Against real servers: ./test-live.sh starts them and sets SQ_TEST_PG, SQ_TEST_MARIADB and SQ_TEST_MYSQL.
use serde_json::{Value, json};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

fn target(var: &str) -> Option<Value> {
    let addr = std::env::var(var).ok()?;
    let (host, port) = addr.rsplit_once(':')?;
    Some(if var == "SQ_TEST_PG" {
        json!({ "type": "postgresql", "host": host, "port": port, "database": "postgres", "user": "postgres", "params": "sslmode=disable" })
    } else {
        json!({ "type": "mysql", "host": host, "port": port, "database": "shop", "user": "root", "params": "" })
    })
}

fn dir(name: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("sq-live-{name}-{}", std::process::id()));
    std::fs::create_dir_all(&d).unwrap();
    d
}

fn call(data: &Path, req: Value) -> Value {
    match crate::handle(data, &req) {
        Ok(m) => Value::Object(m),
        Err(e) => json!({ "ok": false, "error": e.msg }),
    }
}

fn must(data: &Path, req: Value) -> Value {
    let r = call(data, req.clone());
    assert_eq!(r["ok"], true, "{} → {}", req["action"], r);
    r
}

fn script(data: &Path, conn: &Value, statements: &[&str], write: bool) -> Value {
    must(data, json!({ "action": "script", "conn": conn, "statements": statements, "write": write }))
}

fn ready(data: &Path, conn: &Value) {
    let end = Instant::now() + Duration::from_secs(120);
    loop {
        let r = call(data, json!({ "action": "test", "conn": conn }));
        if r["ok"] == true {
            return;
        }
        assert!(Instant::now() < end, "server not ready: {r}");
        std::thread::sleep(Duration::from_secs(1));
    }
}

fn setup(var: &str) -> Option<(PathBuf, Value)> {
    let conn = target(var)?;
    let data = dir(var);
    must(&data, json!({ "action": "password", "conn": conn, "password": "pw" }));
    ready(&data, &conn);
    Some((data, conn))
}

const PNG: &str = "89504e470d0a1a0a0000000d4948445200000001000000010806000000";

fn tables_sql(pg: bool) -> Vec<String> {
    let (serial, bin, png, bool_t) = if pg { ("serial", "bytea", format!("'\\x{PNG}'"), "boolean") } else { ("int AUTO_INCREMENT", "longblob", format!("0x{PNG}"), "tinyint(1)") };
    let s = if pg { "sq." } else { "" };
    let note = if pg { "'it''s \\ ok'" } else { "'it''s \\\\ ok'" };
    let mut v = if pg { vec!["DROP SCHEMA IF EXISTS sq CASCADE".to_string(), "CREATE SCHEMA sq".into()] } else { vec!["DROP TABLE IF EXISTS orders, customers, bulk".to_string()] };
    v.extend([
        format!("CREATE TABLE {s}customers (id {serial} PRIMARY KEY, email varchar(80) NOT NULL, active {bool_t}, photo {bin}, born date, note text)"),
        format!("CREATE TABLE {s}orders (id int PRIMARY KEY, customer_id int NOT NULL, total decimal(10,2), FOREIGN KEY (customer_id) REFERENCES {s}customers(id))"),
        format!("CREATE INDEX orders_customer ON {s}orders (customer_id)"),
        format!("CREATE TABLE {s}bulk (id int PRIMARY KEY, label varchar(20))"),
        format!("INSERT INTO {s}customers (email, active, photo, born, note) VALUES ('ana@example.com', true, {png}, '2001-02-03', {note}), ('bob@example.com', false, NULL, NULL, NULL)"),
        format!("INSERT INTO {s}orders VALUES (1, 1, 12.50), (2, 1, 7.25)"),
    ]);
    v
}

fn walk(var: &str) {
    let Some((data, conn)) = setup(var) else { return };
    let pg = var == "SQ_TEST_PG";
    let schema = if pg { "sq" } else { "shop" };
    let test = must(&data, json!({ "action": "test", "conn": conn }));
    let server = test["server"].as_str().unwrap();
    assert!(server.starts_with(match var { "SQ_TEST_PG" => "PostgreSQL 17", "SQ_TEST_MARIADB" => "MariaDB 11.4", _ => "MySQL 8.4" }), "{server}");

    let sql = tables_sql(pg);
    let r = script(&data, &conn, &sql.iter().map(String::as_str).collect::<Vec<_>>(), true);
    assert!(r["results"].as_array().unwrap().iter().all(|x| x["error"].is_null()), "{r}");

    let r = script(&data, &conn, &["DROP TABLE IF EXISTS nope_at_all"], true);
    assert!(!r["results"][0]["notices"].as_array().unwrap().is_empty(), "notice: {r}");

    // Read-only unless asked to write.
    let r = script(&data, &conn, &[&format!("DELETE FROM {schema}.orders")], false);
    assert!(r["results"][0]["error"].as_str().unwrap().to_lowercase().contains("read"), "{r}");

    let r = must(&data, json!({ "action": "script", "conn": conn, "write": true, "transaction": true, "statements": [format!("DELETE FROM {schema}.orders"), "SELECT nope FROM nowhere"] }));
    assert_eq!(r["rolledBack"], true);
    let r = script(&data, &conn, &[&format!("SELECT count(*) AS n FROM {schema}.orders")], false);
    assert_eq!(r["results"][0]["sets"][0]["rows"][0][0], "2");

    let r = script(&data, &conn, &[&format!("SELECT id, email, photo, note FROM {schema}.customers ORDER BY id")], false);
    let set = &r["results"][0]["sets"][0];
    assert_eq!(set["source"]["table"], "customers", "{set}");
    assert_eq!(set["source"]["pk"], json!(["id"]));
    assert!(set["rows"][0][2]["image"].as_str().unwrap().starts_with("data:image/png;base64,"));
    assert_eq!(set["rows"][0][3], "it's \\ ok");
    assert!(set["columns"][0]["type"].as_str().unwrap().to_lowercase().contains("int"), "{set}");
    let big = if pg { "SELECT decode(repeat('ff', 4100000), 'hex') AS big, decode('89504e470d0a1a0a00', 'hex') AS small" } else { "SELECT CAST(REPEAT(0xff, 4100000) AS BINARY) AS big, 0x89504e470d0a1a0a00 AS small" };
    let r = script(&data, &conn, &[big], false);
    assert!(r["results"][0]["sets"][0]["rows"][0][1]["image"].is_string(), "a large value must not spend the pictures' budget");
    let r = script(&data, &conn, &[&format!("SELECT o.id, c.email FROM {schema}.orders o JOIN {schema}.customers c ON c.id = o.customer_id")], false);
    assert!(r["results"][0]["sets"][0]["source"].is_null());

    let tree = must(&data, json!({ "action": "tree", "conn": conn }));
    let node = tree["schemas"].as_array().unwrap().iter().find(|s| s["name"] == schema).unwrap().clone();
    assert!(node["tables"].as_array().unwrap().iter().any(|t| t["name"] == "customers" && t["type"] == "TABLE"), "{node}");
    assert!(!tree["schemas"].as_array().unwrap().iter().any(|s| s["name"] == "information_schema"));
    let t = must(&data, json!({ "action": "tables", "conn": conn, "schema": schema }));
    assert!(["customers", "orders", "bulk"].iter().all(|n| t["tables"].as_array().unwrap().iter().any(|x| x["name"] == *n)), "{t}");

    let cols = must(&data, json!({ "action": "columns", "conn": conn, "schema": schema, "table": "orders" }));
    assert_eq!(cols["columns"][0]["pk"], true);
    assert_eq!(cols["foreignKeys"][0]["refTable"], "customers");
    assert_eq!(cols["foreignKeys"][0]["column"], "customer_id");
    assert!(cols["indexes"].as_array().unwrap().iter().any(|i| i["columns"] == json!(["customer_id"])), "{cols}");
    let cust = must(&data, json!({ "action": "columns", "conn": conn, "schema": schema, "table": "customers" }));
    assert_eq!(cust["columns"][0]["auto"], true);
    assert_eq!(cust["referencedBy"][0]["table"], "orders");

    let rows = must(&data, json!({ "action": "rows", "conn": conn, "schema": schema, "table": "customers", "limit": 1, "count": true, "meta": true, "order": [{ "column": "id", "desc": true }] }));
    assert_eq!(rows["count"], 2);
    assert_eq!(rows["truncated"], true);
    assert_eq!(rows["rows"][0][1], "bob@example.com");
    assert!(rows["meta"]["columns"].is_array());
    let rows = must(&data, json!({ "action": "rows", "conn": conn, "schema": schema, "table": "customers", "where": "email LIKE 'ana%'" }));
    assert_eq!(rows["rows"].as_array().unwrap().len(), 1);

    let values = |column: &str| must(&data, json!({ "action": "values", "conn": conn, "schema": schema, "table": "customers", "column": column }))["items"].clone();
    assert_eq!(values("email"), json!(["ana@example.com", "bob@example.com"]));
    assert_eq!(values("note"), json!(["it's \\ ok"]));
    let unsaved = json!({ "type": conn["type"], "host": conn["host"], "port": conn["port"], "database": "", "user": conn["user"], "params": conn["params"] });
    let dbs = must(&data, json!({ "action": "databases", "conn": unsaved, "password": "pw" }));
    assert!(dbs["items"].as_array().unwrap().contains(&json!(if pg { "postgres" } else { "shop" })), "{dbs}");
    assert!(!dbs["items"].as_array().unwrap().iter().any(|d| d == "template0" || d == "information_schema"), "{dbs}");
    let schemas = must(&data, json!({ "action": "schemas", "conn": conn, "password": "pw" }));
    assert!(schemas["items"].as_array().unwrap().contains(&json!(schema)), "{schemas}");
    assert!(!schemas["items"].as_array().unwrap().iter().any(|s| s == "pg_catalog" || s == "information_schema"), "{schemas}");

    let ddl = must(&data, json!({ "action": "ddl", "conn": conn, "schema": schema, "name": "orders", "kind": "table" }));
    assert!(ddl["ddl"].as_str().unwrap().contains("customer_id"), "{ddl}");
    let sch = must(&data, json!({ "action": "schema", "conn": conn, "schema": schema }));
    assert_eq!(sch["foreignKeys"][0]["refColumns"], json!(["id"]));
    assert!(sch["tables"].as_array().unwrap().iter().any(|t| t["name"] == "orders" && t["columns"][0]["pk"] == true));

    let chk = must(&data, json!({ "action": "check", "conn": conn, "statements": ["selec 1", format!("SELECT * FROM {schema}.nope_table"), "SELECT 1"] }));
    let errs = chk["errors"].as_array().unwrap();
    assert_eq!(errs.len(), 2, "{chk}");
    assert_eq!((errs[0]["i"].clone(), errs[0]["severity"].clone(), errs[0]["pos"].clone()), (json!(0), json!("error"), json!(0)), "{chk}");
    assert_eq!(errs[1]["severity"], "warning");
    assert!(errs[1]["pos"].as_u64().is_some(), "{chk}");

    let edit = |changes: Value| call(&data, json!({ "action": "edit", "conn": conn, "schema": schema, "table": "orders", "changes": changes, "write": true }));
    let r = edit(json!([{ "op": "insert", "values": { "id": "3", "customer_id": "2", "total": "1.5" } }, { "op": "update", "key": { "id": 1 }, "values": { "total": "99.99" } }, { "op": "delete", "key": { "id": 2 } }]));
    assert_eq!(r["changed"], 3, "{r}");
    let r = edit(json!([{ "op": "update", "key": { "id": 42 }, "values": { "total": "1" } }]));
    assert!(r["error"].as_str().unwrap().contains("disparu") || r["error"].as_str().unwrap().contains("disappeared"), "{r}");

    let out = dir(&format!("{var}-out"));
    for format in ["csv", "tsv", "json", "sql", "md"] {
        let r = must(&data, json!({ "action": "export", "conn": conn, "schema": schema, "table": "customers", "format": format, "dir": out.display().to_string(), "sep": ";" }));
        assert_eq!(r["rows"], 2);
        let text = std::fs::read_to_string(r["path"].as_str().unwrap()).unwrap();
        assert!(text.contains("ana@example.com"), "{format}: {text}");
        if format == "json" {
            let v: Value = serde_json::from_str(&text).unwrap();
            assert!(v[0]["id"].is_number(), "{text}");
            assert!(v[0]["photo"].as_str().unwrap().starts_with("0x89504e47"));
        }
        if format == "sql" {
            assert!(text.contains(if pg { "'\\x89504e47" } else { "0x89504e47" }), "{text}");
        }
    }
    let r = must(&data, json!({ "action": "export", "conn": conn, "sql": format!("SELECT id FROM {schema}.orders WHERE id < 0"), "format": "csv", "dir": out.display().to_string() }));
    assert_eq!(r["rows"], 0);
    assert_eq!(std::fs::read_to_string(r["path"].as_str().unwrap()).unwrap(), "id\r\n");

    let r = must(&data, json!({ "action": "import", "conn": conn, "schema": schema, "table": "customers", "write": true, "csv": "\u{FEFF}EMAIL;active;note\ncat@example.com;1;\"multi\nline\"\ndan@example.com;0;\n" }));
    assert_eq!(r["inserted"], 2);
    let r = call(&data, json!({ "action": "import", "conn": conn, "schema": schema, "table": "customers", "write": true, "csv": "email\nx@example.com\n\"y\",2\n" }));
    assert!(r["error"].as_str().unwrap().contains('2'), "{r}");

    let d = must(&data, json!({ "action": "dashboard", "conn": conn }));
    assert!(d["stats"]["connections"].as_i64().unwrap() >= 1, "{d}");
    assert!(d["lists"].as_array().unwrap().iter().any(|l| l["title"] == "tables"));

    let g = must(&data, json!({ "action": "generate", "conn": conn, "schema": schema, "table": "orders", "count": 5, "preview": true }));
    assert_eq!(g["rows"].as_array().unwrap().len(), 5);
    let g = must(&data, json!({ "action": "generate", "conn": conn, "schema": schema, "table": "customers", "count": 30, "write": true }));
    assert_eq!(g["inserted"], 30);
    let g = must(&data, json!({ "action": "generate", "conn": conn, "schema": schema, "table": "orders", "count": 50, "write": true }));
    assert_eq!(g["inserted"], 50);
    let g = must(&data, json!({ "action": "generate", "conn": conn, "schema": schema, "table": "bulk", "count": 5000, "write": true }));
    assert_eq!(g["inserted"], 5000);
    let r = script(&data, &conn, &[&format!("SELECT * FROM {schema}.bulk"), &format!("SELECT count(*) FROM {schema}.bulk")], false);
    assert_eq!(r["results"][0]["sets"][0]["rows"].as_array().unwrap().len(), 1000);
    assert_eq!(r["results"][0]["sets"][0]["truncated"], true);
    assert_eq!(r["results"][1]["sets"][0]["rows"][0][0], "5000");
    let r = must(&data, json!({ "action": "export", "conn": conn, "schema": schema, "table": "bulk", "format": "csv", "dir": out.display().to_string() }));
    assert_eq!(r["rows"], 5000);

    // Inside the user's own transaction, a read keeps it open.
    let r = must(&data, json!({ "action": "script", "conn": conn, "write": true, "transaction": true, "statements": [format!("DELETE FROM {schema}.bulk WHERE id > 0"), format!("SELECT count(*) FROM {schema}.bulk"), "SELECT nope"] }));
    assert_eq!(r["results"][1]["sets"][0]["rows"][0][0], "0", "{r}");
    let r = script(&data, &conn, &[&format!("SELECT count(*) FROM {schema}.bulk")], false);
    assert_eq!(r["results"][0]["sets"][0]["rows"][0][0], "5000");

    let tls = |params: &str| call(&data, json!({ "action": "test", "conn": { "type": conn["type"], "host": conn["host"], "port": conn["port"], "database": conn["database"], "user": conn["user"], "params": params } }));
    for p in if pg { ["sslmode=require", "sslmode=prefer"] } else { ["sslMode=trust", "sslMode=verify-ca&connectTimeout=5000"] } {
        let r = tls(p);
        if p.contains("verify") {
            assert_eq!(r["ok"], false, "self-signed must be refused: {r}");
        } else {
            assert_eq!(r["ok"], true, "{p}: {r}");
        }
    }
    if pg {
        assert_eq!(tls("sslmode=verify-full")["ok"], false);
        let r = must(&data, json!({ "action": "script", "conn": { "type": "postgresql", "host": conn["host"], "port": conn["port"], "database": "postgres", "user": "postgres", "params": "sslmode=require" }, "statements": ["SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()"] }));
        assert_eq!(r["results"][0]["sets"][0]["rows"][0][0], "t", "{r}");
    } else {
        let r = must(&data, json!({ "action": "script", "conn": { "type": "mysql", "host": conn["host"], "port": conn["port"], "database": "shop", "user": "root", "params": "sslMode=trust" }, "statements": ["SHOW SESSION STATUS LIKE 'Ssl_cipher'"] }));
        assert!(!r["results"][0]["sets"][0]["rows"][0][1].as_str().unwrap().is_empty(), "{r}");
    }
    assert!(call(&data, json!({ "action": "test", "conn": conn, "password": "wrong" }))["ok"] == false);

    let r = must(&data, json!({ "action": "dump", "conn": conn, "schema": schema, "what": "schema", "dir": out.display().to_string() }));
    let text = std::fs::read_to_string(r["file"].as_str().unwrap()).unwrap();
    assert!(text.contains("customers"), "{r}");
    let _ = std::fs::remove_dir_all(&out);
    let _ = std::fs::remove_dir_all(&data);
}

#[test]
fn postgresql() {
    walk("SQ_TEST_PG");
}

#[test]
fn mariadb() {
    walk("SQ_TEST_MARIADB");
}

#[test]
fn mysql() {
    walk("SQ_TEST_MYSQL");
}

#[test]
fn transfer_both_ways() {
    let (Some((pd, pg)), Some((md, my))) = (setup("SQ_TEST_PG"), setup("SQ_TEST_MARIADB")) else { return };
    let data = dir("transfer");
    for (c, d) in [(&pg, &pd), (&my, &md)] {
        must(&data, json!({ "action": "password", "conn": c, "password": "pw" }));
        let _ = d;
    }
    script(&data, &pg, &["DROP SCHEMA IF EXISTS tr CASCADE", "CREATE SCHEMA tr", "CREATE TABLE tr.items (id int PRIMARY KEY, name varchar(40), flag boolean NOT NULL, at timestamptz, raw bytea, price numeric(8,2))",
        "INSERT INTO tr.items VALUES (1, 'un', true, '2024-05-01 10:00:00+00', '\\xdead', 1.50), (2, NULL, false, NULL, NULL, NULL)"], true);
    script(&data, &my, &["DROP TABLE IF EXISTS items, back_items", "CREATE TABLE back_items (id int PRIMARY KEY, label text, raw blob)", "INSERT INTO back_items VALUES (7, 'sept', 0xbeef)"], true);
    let r = must(&data, json!({ "action": "transfer", "conn": pg, "schema": "tr", "target": my, "targetSchema": "shop", "tables": ["items"], "create": true }));
    assert_eq!(r["tables"][0]["rows"], 2, "{r}");
    assert_eq!(r["tables"][0]["created"], true);
    let back = script(&data, &my, &["SELECT name, flag, HEX(raw), price FROM items ORDER BY id"], false);
    assert_eq!(back["results"][0]["sets"][0]["rows"][0], json!(["un", "1", "DEAD", "1.50"]), "{back}");
    let r = must(&data, json!({ "action": "transfer", "conn": my, "schema": "shop", "target": pg, "targetSchema": "tr", "tables": ["back_items", "nope"], "create": true }));
    assert_eq!(r["tables"][0]["rows"], 1, "{r}");
    assert!(r["tables"][1]["error"].is_string());
    let back = script(&data, &pg, &["SELECT label, encode(raw, 'hex') FROM tr.back_items"], false);
    assert_eq!(back["results"][0]["sets"][0]["rows"][0], json!(["sept", "beef"]), "{back}");
    let r = must(&data, json!({ "action": "transfer", "conn": pg, "schema": "tr", "target": my, "targetSchema": "shop", "tables": ["items"], "empty": true }));
    assert_eq!(r["tables"][0]["rows"], 2, "{r}");
    let _ = std::fs::remove_dir_all(&data);
}

// A kept session behaves like a new one: what a request changed in it is gone, and a killed one is reopened once.
fn kept(var: &str) {
    let Some(conn) = target(var) else { return };
    let data = dir(&format!("kept-{var}"));
    must(&data, json!({ "action": "password", "conn": conn, "password": "pw" }));
    ready(&data, &conn);
    let pg = var == "SQ_TEST_PG";
    script(&data, &conn, &["DROP TABLE IF EXISTS kept", "CREATE TABLE kept (id int)"], true);
    let run = |slot: &mut crate::warm::Slot<crate::warm::Warm>, statements: &[&str], write: bool| {
        let r = crate::handle_with(&data, &json!({ "action": "script", "conn": conn, "statements": statements, "write": write }), Some(slot)).unwrap();
        r["results"].as_array().unwrap().last().unwrap().clone()
    };
    let mut slot = crate::warm::Slot::default();
    let rw = if pg { "SET SESSION CHARACTERISTICS AS TRANSACTION READ WRITE" } else { "SET SESSION TRANSACTION READ WRITE" };
    assert!(run(&mut slot, &[rw], false)["error"].is_null());
    let r = run(&mut slot, &["INSERT INTO kept VALUES (1)"], false);
    assert!(r["error"].as_str().unwrap_or_default().to_lowercase().contains("read"), "{r}");
    assert_eq!(slot.opens, 1);
    let mut writer = crate::warm::Slot::default();
    assert!(run(&mut writer, &["BEGIN", "INSERT INTO kept VALUES (2)"], true)["error"].is_null());
    let r = run(&mut writer, &["SELECT COUNT(*) FROM kept"], true);
    assert_eq!(r["sets"][0]["rows"][0][0], "0", "the transaction left open must be rolled back: {r}");
    assert_eq!(writer.opens, 1);
    let id = run(&mut slot, &[if pg { "SELECT pg_backend_pid()" } else { "SELECT CONNECTION_ID()" }], false)["sets"][0]["rows"][0][0].as_str().unwrap().to_string();
    let kill = if pg { format!("SELECT pg_terminate_backend({id})") } else { format!("KILL {id}") };
    script(&data, &conn, &[&kill], true);
    std::thread::sleep(Duration::from_millis(200));
    assert!(run(&mut slot, &["SELECT 1"], false)["error"].is_null());
    assert_eq!(slot.opens, 2);
    let _ = std::fs::remove_dir_all(&data);
}

#[test]
fn kept_postgresql() {
    kept("SQ_TEST_PG");
}

#[test]
fn kept_mariadb() {
    kept("SQ_TEST_MARIADB");
}

#[test]
fn kept_mysql() {
    kept("SQ_TEST_MYSQL");
}
