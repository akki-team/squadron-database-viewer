use crate::db::{Cell, Col, Db, Kind, Origin, Out, P, Res, Set, hex};
use crate::link::{self, Tunnels, expand, home};
use crate::meta;
use crate::text::{self, FakeCol, Rng};
use crate::{late, left, num, ok, str, yes};
use base64::Engine as _;
use serde_json::{Map, Value, json};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicI64, Ordering};
use std::time::{Duration, Instant};

const MAX_ROWS: usize = 1000;
const MAX_TEXT: usize = 2000;

// What a page of results may carry as pictures, so that a large result stays light.
static IMAGES: AtomicI64 = AtomicI64::new(4_000_000);

// A cut or binary value comes as {"cut": text} so that the panel never writes it back.
fn cell(col: &Col, v: &Cell) -> Value {
    let Some(v) = v else { return Value::Null };
    if col.binary {
        let mut out = json!({ "cut": t!("(binaire, {} octets)", "(binary, {} bytes)", v.len()) });
        if let Some(mime) = text::mime(v) {
            let n = v.len() as i64;
            if IMAGES.fetch_update(Ordering::Relaxed, Ordering::Relaxed, |b| (b >= n).then_some(b - n)).is_ok() {
                out["image"] = json!(format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(v)));
            }
        }
        return out;
    }
    let s = String::from_utf8_lossy(v);
    if s.chars().count() > MAX_TEXT {
        return json!({ "cut": s.chars().take(MAX_TEXT).collect::<String>() + "…" });
    }
    json!(s)
}

fn set_json(s: &Set) -> Map<String, Value> {
    let mut r = Map::new();
    r.insert("columns".into(), s.cols.iter().map(|c| json!({ "name": c.name, "type": c.ty })).collect());
    r.insert("rows".into(), s.rows.iter().map(|row| Value::Array(row.iter().zip(&s.cols).map(|(v, c)| cell(c, v)).collect())).collect());
    r.insert("truncated".into(), json!(s.more));
    r
}

fn first_set(outs: Vec<Out>) -> Set {
    outs.into_iter()
        .find_map(|o| match o {
            Out::Set(s) => Some(s),
            Out::Count(_) => None,
        })
        .unwrap_or(Set { cols: Vec::new(), rows: Vec::new(), more: false })
}

// The filter is the user's own SQL, run like the console's on a read-only connection.
fn from(c: &Db, req: &Value) -> Res<String> {
    let sql = format!(" FROM {}", c.table(&str(req, "schema"), &str(req, "table"))?);
    Ok(if str(req, "where").is_empty() { sql } else { format!("{sql} WHERE {}", str(req, "where")) })
}

fn order_by(c: &Db, req: &Value) -> String {
    if !str(req, "orderBy").is_empty() {
        return format!(" ORDER BY {}", str(req, "orderBy"));
    }
    let parts: Vec<String> = req["order"].as_array().into_iter().flatten().map(|o| format!("{}{}", c.q(&str(o, "column")), if yes(o, "desc") { " DESC" } else { "" })).collect();
    if parts.is_empty() { String::new() } else { format!(" ORDER BY {}", parts.join(", ")) }
}

pub fn rows(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let limit = num(req, "limit", 200).clamp(1, MAX_ROWS as i64) as usize;
    let sql = format!("SELECT *{}{}", from(c, req)?, order_by(c, req));
    // One row more than the page tells whether a next page exists.
    let page = format!("{sql} LIMIT {} OFFSET {}", limit + 1, num(req, "offset", 0).max(0));
    let mut r = ok();
    r.extend(set_json(&first_set(c.run(&page, limit)?)));
    if yes(req, "count") {
        let n = c.one(&format!("SELECT COUNT(*){}", from(c, req)?))?.unwrap_or_default();
        r.insert("count".into(), json!(n.parse::<i64>().unwrap_or(0)));
    }
    if yes(req, "meta") {
        r.insert("meta".into(), Value::Object(meta::columns(c, &str(req, "schema"), &str(req, "table"))?));
    }
    r.insert("sql".into(), json!(sql));
    Ok(r)
}

fn primary_key(c: &mut Db, schema: &str, table: &str) -> Res<Vec<String>> {
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT a.attname FROM pg_index i CROSS JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum, ord) JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum WHERE i.indisprimary AND i.indrelid = {}::regclass ORDER BY k.ord",
            c.lit(&format!("{}.{}", c.q(schema), c.q(table)))
        ),
        Kind::My => format!("SELECT COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = {} AND TABLE_NAME = {} AND CONSTRAINT_NAME = 'PRIMARY' ORDER BY ORDINAL_POSITION", c.lit(schema), c.lit(table)),
    };
    c.column(&sql)
}

// A result is editable when its columns come from one table and include its whole primary key.
fn source(c: &mut Db, cols: &[Col]) -> Option<Value> {
    let (schema, table, names) = match c.kind {
        Kind::Pg => {
            let oids: Vec<u32> = cols.iter().filter_map(|c| if let Origin::Pg(t, _) = c.origin { Some(t) } else { None }).collect();
            let oid = *oids.first()?;
            if oids.iter().any(|o| *o != oid) {
                return None;
            }
            let row = c.strings(&format!("SELECT n.nspname, c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.oid = {oid}")).ok()?.into_iter().next()?;
            let atts = c.strings(&format!("SELECT attnum, attname FROM pg_attribute WHERE attrelid = {oid} AND attnum > 0")).ok()?;
            let names: Vec<Option<String>> = cols
                .iter()
                .map(|col| match col.origin {
                    Origin::Pg(_, n) => atts.iter().find(|a| a[0].as_deref() == Some(&n.to_string())).and_then(|a| a[1].clone()),
                    _ => None,
                })
                .collect();
            (row[0].clone()?, row[1].clone()?, names)
        }
        Kind::My => {
            let mut at: Option<(String, String)> = None;
            let mut names = Vec::new();
            for col in cols {
                match &col.origin {
                    Origin::My(s, t, n) => {
                        if at.as_ref().is_some_and(|a| a != &(s.clone(), t.clone())) {
                            return None;
                        }
                        at = Some((s.clone(), t.clone()));
                        names.push(Some(n.clone()));
                    }
                    _ => names.push(None),
                }
            }
            let (s, t) = at?;
            (s, t, names)
        }
    };
    let pk = primary_key(c, &schema, &table).ok()?;
    if pk.is_empty() || !pk.iter().all(|k| names.iter().any(|n| n.as_deref() == Some(k))) {
        return None;
    }
    Some(json!({ "schema": schema, "table": table, "pk": pk, "columns": names }))
}

pub fn script(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let statements: Vec<String> = req["statements"].as_array().into_iter().flatten().map(|s| s.as_str().map_or_else(|| s.to_string(), str::to_string)).collect();
    if statements.is_empty() {
        return Err(t!("Aucune requête.", "No query.").into());
    }
    let transaction = yes(req, "transaction");
    if c.kind == Kind::My {
        c.batch(&format!("SET SESSION sql_select_limit = {}", MAX_ROWS + 1))?;
    }
    if transaction {
        c.begin()?;
    }
    let mut results = Vec::new();
    let mut failed = false;
    for sql in statements {
        let mut res = json!({ "sql": sql });
        if late() {
            res["error"] = json!(t!("Arrêtée avant de commencer : Squadron limite une exécution à 120 s.", "Stopped before starting: Squadron limits a run to 120 s."));
            results.push(res);
            failed = true;
            break;
        }
        let start = Instant::now();
        match c.run(&sql, MAX_ROWS) {
            Ok(outs) => {
                let mut sets = Vec::new();
                let mut updates = Vec::new();
                for o in outs {
                    match o {
                        Out::Set(s) => {
                            let mut j = set_json(&s);
                            if let Some(src) = source(c, &s.cols) {
                                j.insert("source".into(), src);
                            }
                            sets.push(Value::Object(j));
                        }
                        Out::Count(n) => updates.push(json!(n)),
                    }
                }
                res["sets"] = json!(sets);
                res["updates"] = json!(updates);
            }
            Err(e) => {
                res["error"] = json!(e.msg);
                failed = true;
            }
        }
        let notices: Vec<String> = std::mem::take(&mut *c.notices.lock().unwrap()).into_iter().take(50).collect();
        if !notices.is_empty() {
            res["notices"] = json!(notices);
        }
        res["ms"] = json!(start.elapsed().as_millis() as u64);
        results.push(res);
        if failed {
            break;
        }
    }
    if transaction {
        if failed {
            c.rollback();
        } else {
            c.commit()?;
        }
    }
    let mut r = ok();
    r.insert("results".into(), json!(results));
    r.insert("rolledBack".into(), json!(transaction && failed));
    Ok(r)
}

// Syntax errors are certain; an unknown name may come from an earlier statement of the script that was not run.
pub fn check(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    if c.kind == Kind::My {
        c.begin()?;
    }
    let mut errors = Vec::new();
    let mut done = 0;
    for (i, s) in req["statements"].as_array().into_iter().flatten().enumerate() {
        if late() {
            break;
        }
        done += 1;
        let sql = s.as_str().unwrap_or_default();
        let Err(e) = c.prepare(sql) else { continue };
        if e.code == 1295 {
            continue;
        }
        let text = if c.kind == Kind::Pg { e.text.clone() } else { e.msg.clone() };
        let mut m = json!({ "i": i });
        let pos = match e.pos {
            Some(p) => Some(sql.chars().take(p.saturating_sub(1)).map(char::len_utf16).sum()),
            None => text::near(&text, sql).or_else(|| text::named(&text, sql)),
        };
        if let Some(p) = pos {
            m["pos"] = json!(p);
        }
        let syntax = e.state == "42601" || e.code == 1064 || text.to_lowercase().contains("syntax");
        m["severity"] = json!(if syntax { "error" } else { "warning" });
        m["error"] = json!(text);
        errors.push(m);
        // A failed prepare ends PostgreSQL's transaction: there is none here, autocommit.
    }
    if c.kind == Kind::My {
        c.rollback();
    }
    let mut r = ok();
    r.insert("errors".into(), json!(errors));
    r.insert("checked".into(), json!(done));
    Ok(r)
}

fn param(v: &Value) -> P {
    match v {
        Value::Null => P::Null,
        Value::String(s) => P::Text(s.clone()),
        v => P::Text(v.to_string()),
    }
}

fn where_key(c: &Db, key: &Value, params: &mut Vec<P>) -> Res<String> {
    let key = key.as_object().filter(|k| !k.is_empty()).ok_or_else(|| t!("Ligne sans clé primaire : modification refusée.", "Row without a primary key: change refused."))?;
    let mut parts = Vec::new();
    for (k, v) in key {
        if v.is_null() {
            parts.push(format!("{} IS NULL", c.q(k)));
        } else {
            params.push(param(v));
            parts.push(format!("{} = {}", c.q(k), c.ph(params.len())));
        }
    }
    Ok(format!(" WHERE {}", parts.join(" AND ")))
}

pub fn edit(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let name = c.table(&str(req, "schema"), &str(req, "table"))?;
    c.begin()?;
    let result = (|| -> Res<u64> {
        let mut changed = 0;
        for ch in req["changes"].as_array().into_iter().flatten() {
            let values = ch["values"].as_object().cloned().unwrap_or_default();
            let op = str(ch, "op");
            let mut params = Vec::new();
            let sql = match op.as_str() {
                "insert" if values.is_empty() => {
                    if c.kind == Kind::My { format!("INSERT INTO {name} () VALUES ()") } else { format!("INSERT INTO {name} DEFAULT VALUES") }
                }
                "insert" => {
                    let mut cols = Vec::new();
                    let mut marks = Vec::new();
                    for (k, v) in &values {
                        cols.push(c.q(k));
                        params.push(param(v));
                        marks.push(c.ph(params.len()));
                    }
                    format!("INSERT INTO {name} ({}) VALUES ({})", cols.join(", "), marks.join(", "))
                }
                "update" => {
                    if values.is_empty() {
                        continue;
                    }
                    let mut sets = Vec::new();
                    for (k, v) in &values {
                        params.push(param(v));
                        sets.push(format!("{} = {}", c.q(k), c.ph(params.len())));
                    }
                    let w = where_key(c, &ch["key"], &mut params)?;
                    format!("UPDATE {name} SET {}{w}", sets.join(", "))
                }
                "delete" => {
                    let w = where_key(c, &ch["key"], &mut params)?;
                    format!("DELETE FROM {name}{w}")
                }
                _ => return Err(t!("Modification inconnue : {op}", "Unknown change: {op}").into()),
            };
            let n = c.exec(&sql, &params)?;
            if op != "insert" && n != 1 {
                return Err(t!(
                    "Une ligne a changé ou disparu entre-temps ({n} lignes touchées au lieu d’une) : rien n’a été enregistré. Rechargez la table.",
                    "A row changed or disappeared in the meantime ({n} rows touched instead of one): nothing was saved. Reload the table."
                )
                .into());
            }
            changed += n;
        }
        Ok(changed)
    })();
    match result {
        Ok(changed) => {
            c.commit()?;
            let mut r = ok();
            r.insert("changed".into(), json!(changed));
            Ok(r)
        }
        Err(e) => {
            c.rollback();
            Err(e)
        }
    }
}

// Many rows per INSERT: one round trip per batch, even through a tunnel.
fn insert_rows(c: &mut Db, into: &str, cols: &[String], rows: &[Vec<P>]) -> Res<()> {
    if rows.is_empty() {
        return Ok(());
    }
    let mut params = Vec::with_capacity(rows.len() * cols.len());
    let mut values = Vec::with_capacity(rows.len());
    for row in rows {
        let marks: Vec<String> = row
            .iter()
            .map(|p| {
                params.push(p.clone());
                c.ph(params.len())
            })
            .collect();
        values.push(format!("({})", marks.join(", ")));
    }
    c.exec(&format!("INSERT INTO {into} ({}) VALUES {}", cols.join(", "), values.join(", ")), &params)?;
    Ok(())
}

fn batch_size(cols: usize) -> usize {
    (60_000 / cols.max(1)).clamp(1, 500)
}

pub fn import(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let raw = req["csv"].as_str().unwrap_or_default();
    let text = raw.strip_prefix('\u{FEFF}').unwrap_or(raw);
    let rows = text::parse_csv(text, text::separator(text));
    if rows.len() < 2 {
        return Err(t!("Le fichier n’a aucune ligne sous son en-tête.", "The file has no line under its header.").into());
    }
    let (schema, table) = (str(req, "schema"), str(req, "table"));
    let known: Vec<String> = meta::column_rows(c, &schema, &table)?.into_iter().filter_map(|r| r[0].clone()).collect();
    let mut cols = Vec::new();
    for head in &rows[0] {
        let real = known.iter().find(|k| k.to_lowercase() == head.trim().to_lowercase()).ok_or_else(|| {
            t!("Colonne inconnue dans l’en-tête : « {head} ». Colonnes de la table : {}.", "Unknown column in the header: “{head}”. Columns of the table: {}.", known.join(", "))
        })?;
        cols.push(c.q(real));
    }
    let empty_null = req["emptyNull"] != false;
    let into = c.table(&schema, &table)?;
    let size = batch_size(cols.len());
    c.begin()?;
    let result = (|| -> Res<()> {
        let mut from = 1;
        for (b, chunk) in rows[1..].chunks(size).enumerate() {
            let mut batch = Vec::new();
            for (j, row) in chunk.iter().enumerate() {
                let r = 1 + b * size + j;
                if row.len() != cols.len() {
                    return Err(t!("Enregistrement {r} : {} valeurs pour {} colonnes. Rien n’a été importé.", "Record {r}: {} values for {} columns. Nothing was imported.", row.len(), cols.len()).into());
                }
                batch.push(row.iter().map(|v| if empty_null && v.is_empty() { P::Null } else { P::Text(v.clone()) }).collect());
            }
            if late() {
                return Err(t!("Import trop long pour les 120 s que Squadron laisse : rien n’a été importé.", "Import too long for the 120 s Squadron allows: nothing was imported.").into());
            }
            let to = from + chunk.len() - 1;
            insert_rows(c, &into, &cols, &batch).map_err(|e| t!("Enregistrements {from} à {to} : {} Rien n’a été importé.", "Records {from} to {to}: {} Nothing was imported.", e.msg))?;
            from = to + 1;
        }
        Ok(())
    })();
    if let Err(e) = result {
        c.rollback();
        return Err(e);
    }
    c.commit()?;
    let mut r = ok();
    r.insert("inserted".into(), json!(rows.len() - 1));
    Ok(r)
}

pub fn downloads() -> PathBuf {
    let home = home();
    if let Ok(text) = std::fs::read_to_string(home.join(".config/user-dirs.dirs")) {
        for line in text.lines() {
            if let Some(v) = line.strip_prefix("XDG_DOWNLOAD_DIR=") {
                let p = PathBuf::from(v.replace('"', "").replace("$HOME", &home.display().to_string()));
                if p.is_dir() {
                    return p;
                }
            }
        }
    }
    let d = home.join("Downloads");
    if d.is_dir() { d } else { home }
}

fn out_file(req: &Value, name: &str, ext: &str) -> Res<PathBuf> {
    let dir = if str(req, "dir").is_empty() { downloads() } else { expand(&str(req, "dir")) };
    if !dir.is_dir() {
        return Err(t!("Dossier introuvable : {}", "Folder not found: {}", dir.display()).into());
    }
    let mut base = String::new();
    for ch in name.chars() {
        if ch.is_alphanumeric() || "._-".contains(ch) {
            base.push(ch);
        } else if !base.ends_with('_') {
            base.push('_');
        }
    }
    let mut file = dir.join(format!("{base}.{ext}"));
    let mut i = 2;
    while file.exists() {
        file = dir.join(format!("{base}-{i}.{ext}"));
        i += 1;
    }
    Ok(file)
}

fn full(col: &Col, v: &Cell) -> Option<String> {
    v.as_ref().map(|b| if col.binary { format!("0x{}", hex(b)) } else { String::from_utf8_lossy(b).into_owned() })
}

pub fn export(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let format = str(req, "format");
    if !["csv", "tsv", "json", "sql", "md"].contains(&format.as_str()) {
        return Err(t!("Format inconnu : {format}", "Unknown format: {format}").into());
    }
    let sep = if str(req, "sep") == ";" { ';' } else { ',' };
    let target = str(req, "table");
    let sql = if str(req, "sql").is_empty() { format!("SELECT *{}{}", from(c, req)?, order_by(c, req)) } else { str(req, "sql") };
    let into = if target.is_empty() { c.q("resultat") } else { c.table(&str(req, "schema"), &target)? };
    let name = if !str(req, "name").is_empty() { str(req, "name") } else if target.is_empty() { "resultat".into() } else { target.clone() };
    let file = out_file(req, &name, &format)?;
    let mut w = std::io::BufWriter::new(std::fs::OpenOptions::new().write(true).create_new(true).open(&file)?);
    let kind = c.kind;
    let q = |n: &str| if kind == Kind::Pg { format!("\"{}\"", n.replace('"', "\"\"")) } else { format!("`{}`", n.replace('`', "``")) };
    let mut count: u64 = 0;
    let mut partial = false;
    let mut started = false;
    let head = |w: &mut dyn Write, cols: &[Col]| -> std::io::Result<()> {
        let names: Vec<&str> = cols.iter().map(|c| c.name.as_str()).collect();
        match format.as_str() {
            "csv" => {
                // Excel reads a ;-separated file as UTF-8 only with a byte order mark.
                if sep == ';' {
                    write!(w, "\u{FEFF}")?;
                }
                write!(w, "{}\r\n", names.iter().map(|n| text::csv_field(Some(n), sep)).collect::<Vec<_>>().join(&sep.to_string()))
            }
            "tsv" => writeln!(w, "{}", names.join("\t")),
            "json" => write!(w, "["),
            "md" => write!(w, "| {} |\n|{}\n", names.iter().map(|n| n.replace('|', "\\|")).collect::<Vec<_>>().join(" | "), "---|".repeat(names.len())),
            _ => Ok(()),
        }
    };
    static NUMBER: std::sync::LazyLock<regex::Regex> = std::sync::LazyLock::new(|| regex::Regex::new(r"^-?\d+(\.\d+)?([eE][+-]?\d+)?$").unwrap());
    let cols = c.stream(&sql, &mut |cols, row| {
        if !started {
            head(&mut w, cols)?;
            started = true;
        }
        if late() {
            partial = true;
            return Ok(false);
        }
        let v: Vec<Option<String>> = row.iter().zip(cols).map(|(v, col)| full(col, v)).collect();
        let line = match format.as_str() {
            "csv" => v.iter().map(|x| text::csv_field(x.as_deref(), sep)).collect::<Vec<_>>().join(&sep.to_string()) + "\r\n",
            "tsv" => v.iter().map(|x| x.as_deref().unwrap_or("").replace(['\t', '\r', '\n'], " ")).collect::<Vec<_>>().join("\t") + "\n",
            "json" => {
                let fields: Vec<String> = cols
                    .iter()
                    .zip(&v)
                    .map(|(col, x)| {
                        let value = match x {
                            Some(s) if text::numeric(&col.ty) && NUMBER.is_match(s) => s.clone(),
                            x => json!(x).to_string(),
                        };
                        format!("{}:{value}", json!(col.name))
                    })
                    .collect();
                format!("{}{{{}}}", if count > 0 { ",\n" } else { "\n" }, fields.join(","))
            }
            "sql" => {
                let vals: Vec<String> = cols
                    .iter()
                    .zip(&v)
                    .map(|(col, x)| match x {
                        Some(h) if col.binary => text::binary(h, kind),
                        x => text::sql_value(x.as_deref(), text::numeric(&col.ty), kind),
                    })
                    .collect();
                format!("INSERT INTO {into} ({}) VALUES ({});\n", cols.iter().map(|c| q(&c.name)).collect::<Vec<_>>().join(", "), vals.join(", "))
            }
            _ => format!("|{}\n", v.iter().map(|x| format!(" {} |", x.as_deref().map_or("NULL".into(), |s| s.replace('|', "\\|").replace("\r\n", "<br>").replace('\n', "<br>")))).collect::<String>()),
        };
        w.write_all(line.as_bytes())?;
        count += 1;
        Ok(true)
    });
    let cols = match cols {
        Ok(cols) => cols,
        Err(e) => {
            drop(w);
            let _ = std::fs::remove_file(&file);
            return Err(e);
        }
    };
    if !started {
        head(&mut w, &cols)?;
    }
    if format == "json" {
        write!(w, "\n]\n")?;
    }
    w.flush()?;
    let mut r = ok();
    r.insert("path".into(), json!(file.display().to_string()));
    r.insert("rows".into(), json!(count));
    r.insert("partial".into(), json!(partial));
    Ok(r)
}

fn stat(c: &mut Db, stats: &mut Map<String, Value>, key: &str, sql: &str) {
    // Not readable with this user's rights: left out.
    if let Ok(Some(v)) = c.one(sql) {
        let n = v.parse::<i64>().map(Value::from).or_else(|_| v.parse::<f64>().map(Value::from));
        if let Ok(n) = n {
            stats.insert(key.into(), n);
        }
    }
}

fn list(c: &mut Db, lists: &mut Vec<Value>, title: &str, sql: &str) {
    if let Ok(outs) = c.run(sql, 50) {
        let mut l = set_json(&first_set(outs));
        l.insert("title".into(), json!(title));
        lists.push(Value::Object(l));
    }
}

pub fn dashboard(c: &mut Db) -> Res<Map<String, Value>> {
    let mut stats = Map::new();
    let mut lists = Vec::new();
    let counters: &[&str] = match c.kind {
        Kind::Pg => {
            stat(c, &mut stats, "connections", "SELECT count(*) FROM pg_stat_activity WHERE backend_type = 'client backend'");
            stat(c, &mut stats, "active", "SELECT count(*) FROM pg_stat_activity WHERE state = 'active' AND pid <> pg_backend_pid()");
            stat(c, &mut stats, "waiting", "SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock'");
            stat(c, &mut stats, "longest", "SELECT coalesce(max(extract(epoch FROM now() - xact_start)), 0)::int FROM pg_stat_activity WHERE xact_start IS NOT NULL AND pid <> pg_backend_pid()");
            stat(c, &mut stats, "cacheHit", "SELECT round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 1) FROM pg_stat_database WHERE datname = current_database()");
            stat(c, &mut stats, "size", "SELECT pg_database_size(current_database())");
            stat(c, &mut stats, "transactions", "SELECT xact_commit + xact_rollback FROM pg_stat_database WHERE datname = current_database()");
            stat(c, &mut stats, "rowsRead", "SELECT tup_returned + tup_fetched FROM pg_stat_database WHERE datname = current_database()");
            stat(c, &mut stats, "rowsWritten", "SELECT tup_inserted + tup_updated + tup_deleted FROM pg_stat_database WHERE datname = current_database()");
            list(c, &mut lists, "sessions", "SELECT pid, usename AS user, application_name AS app, client_addr::text AS client, state, date_trunc('second', now() - query_start)::text AS duration, left(query, 200) AS query FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND datname = current_database() ORDER BY state = 'active' DESC, query_start LIMIT 50");
            list(c, &mut lists, "locks", "SELECT a.pid, a.usename AS user, l.mode, l.relation::regclass::text AS object, date_trunc('second', now() - a.query_start)::text AS duration, left(a.query, 200) AS query FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid WHERE NOT l.granted LIMIT 50");
            list(c, &mut lists, "tables", "SELECT n.nspname AS schema, c.relname AS table, pg_size_pretty(pg_total_relation_size(c.oid)) AS size, c.reltuples::bigint AS rows FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r', 'm', 'p') AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY pg_total_relation_size(c.oid) DESC LIMIT 10");
            &["transactions", "rowsRead", "rowsWritten"]
        }
        Kind::My => {
            for (k, v) in [("connections", "THREADS_CONNECTED"), ("active", "THREADS_RUNNING"), ("queries", "QUESTIONS"), ("slow", "SLOW_QUERIES"), ("uptime", "UPTIME")] {
                stat(c, &mut stats, k, &format!("SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = '{v}'"));
                if !stats.contains_key(k) {
                    // MySQL 5.7+ moved the status to performance_schema.
                    stat(c, &mut stats, k, &format!("SELECT VARIABLE_VALUE FROM performance_schema.global_status WHERE VARIABLE_NAME = '{v}'"));
                }
            }
            stat(c, &mut stats, "size", "SELECT SUM(data_length + index_length) FROM information_schema.TABLES WHERE table_schema = DATABASE()");
            list(c, &mut lists, "sessions", "SELECT id, user, host, db, command, time AS seconds, state, LEFT(info, 200) AS query FROM information_schema.PROCESSLIST WHERE id <> CONNECTION_ID() ORDER BY command <> 'Sleep' DESC, time DESC LIMIT 50");
            list(c, &mut lists, "tables", "SELECT table_name AS `table`, ROUND((data_length + index_length) / 1048576, 1) AS mb, table_rows AS `rows` FROM information_schema.TABLES WHERE table_schema = DATABASE() ORDER BY data_length + index_length DESC LIMIT 10");
            &["queries", "slow"]
        }
    };
    let mut r = ok();
    r.insert("stats".into(), Value::Object(stats));
    r.insert("counters".into(), json!(counters));
    r.insert("lists".into(), json!(lists));
    r.insert("at".into(), json!(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)));
    Ok(r)
}

// Values cross engines as text, except what each reads differently.
fn portable(v: Cell, col: &Col, from: Kind, to: Kind) -> P {
    let Some(v) = v else { return P::Null };
    if col.binary {
        return P::Bin(v);
    }
    let s = String::from_utf8_lossy(&v).into_owned();
    if from == Kind::Pg && to == Kind::My {
        match col.ty.as_str() {
            "bool" => return P::Text(if s == "t" { "1" } else { "0" }.into()),
            "timestamptz" => {
                if let Ok(t) = chrono::DateTime::parse_from_str(&format!("{s}00"), "%Y-%m-%d %H:%M:%S%.f%z").or_else(|_| chrono::DateTime::parse_from_str(&s, "%Y-%m-%d %H:%M:%S%.f%#z")) {
                    return P::Text(t.with_timezone(&chrono::Local).format("%Y-%m-%d %H:%M:%S%.f").to_string());
                }
            }
            _ => {}
        }
    }
    P::Text(s)
}

// Rows go into tables of the same name, column by column of the same name; each table is all or nothing.
pub fn transfer(c: &mut Db, req: &Value, data: &Path, tunnels: &mut Tunnels) -> Res<Map<String, Value>> {
    let (from, into) = (str(req, "schema"), str(req, "targetSchema"));
    let mut d = link::open(data, &req["target"], true, None, tunnels)?;
    let existing: Vec<String> = d.strings(&format!(
        "SELECT table_name FROM information_schema.tables WHERE table_type = 'BASE TABLE' AND table_schema = {}",
        d.lit(&into)
    ))?
    .into_iter()
    .filter_map(|r| r.into_iter().next().flatten())
    .collect();
    let mut out = Vec::new();
    let mut partial = false;
    for name in req["tables"].as_array().into_iter().flatten().map(|t| t.as_str().map_or_else(|| t.to_string(), str::to_string)) {
        let mut res = json!({ "table": name });
        if late() {
            partial = true;
            res["error"] = json!(t!("Pas commencée : plus de temps.", "Not started: out of time."));
            out.push(res);
            continue;
        }
        let result = (|| -> Res<u64> {
            d.begin()?;
            let cols = meta::column_rows(c, &from, &name)?;
            let real = match existing.iter().find(|e| e.to_lowercase() == name.to_lowercase()) {
                Some(r) => r.clone(),
                None => {
                    if !yes(req, "create") {
                        return Err(t!("absente de la base cible.", "missing in the target database.").into());
                    }
                    let mut lines = Vec::new();
                    let mut pk = Vec::new();
                    for r in &cols {
                        let n = r[0].clone().unwrap_or_default();
                        let nullable = r[2].as_deref().is_some_and(|v| matches!(v, "t" | "YES" | "1"));
                        lines.push(format!("{} {}{}", d.q(&n), text::map_type(r[1].as_deref().unwrap_or("text"), d.kind, c.kind == d.kind), if nullable { "" } else { " NOT NULL" }));
                        if r[7].as_deref().is_some_and(|v| matches!(v, "t" | "1")) {
                            pk.push(d.q(&n));
                        }
                    }
                    if !pk.is_empty() {
                        lines.push(format!("PRIMARY KEY ({})", pk.join(", ")));
                    }
                    d.batch(&format!("CREATE TABLE {} ({})", d.table(&into, &name)?, lines.join(", ")))?;
                    res["created"] = json!(true);
                    name.clone()
                }
            };
            let target: Vec<String> = meta::column_rows(&mut d, &into, &real)?.into_iter().filter_map(|r| r[0].clone()).collect();
            let mut src = Vec::new();
            let mut dst = Vec::new();
            for r in &cols {
                let n = r[0].clone().unwrap_or_default();
                if let Some(t) = target.iter().find(|t| t.to_lowercase() == n.to_lowercase()) {
                    src.push(c.q(&n));
                    dst.push(d.q(t));
                }
            }
            if dst.is_empty() {
                return Err(t!("aucune colonne en commun.", "no column in common.").into());
            }
            let table = d.table(&into, &real)?;
            if yes(req, "empty") {
                d.batch(&format!("DELETE FROM {table}"))?;
            }
            let size = batch_size(dst.len());
            let mut batch: Vec<Vec<P>> = Vec::new();
            let mut n: u64 = 0;
            let (fk, tk) = (c.kind, d.kind);
            let query = format!("SELECT {} FROM {}", src.join(", "), c.table(&from, &name)?);
            c.stream(&query, &mut |cols, row| {
                batch.push(row.into_iter().zip(cols).map(|(v, col)| portable(v, col, fk, tk)).collect());
                n += 1;
                if batch.len() == size {
                    insert_rows(&mut d, &table, &dst, &batch)?;
                    batch.clear();
                    if late() {
                        return Err(t!("trop longue pour les 120 s que Squadron laisse : rien n’a été copié.", "too long for the 120 s Squadron allows: nothing was copied.").into());
                    }
                }
                Ok(true)
            })?;
            insert_rows(&mut d, &table, &dst, &batch)?;
            d.commit()?;
            Ok(n)
        })();
        match result {
            Ok(n) => res["rows"] = json!(n),
            Err(e) => {
                d.rollback();
                res["error"] = json!(e.msg);
                if late() {
                    partial = true;
                }
            }
        }
        out.push(res);
    }
    let mut r = ok();
    r.insert("tables".into(), json!(out));
    r.insert("partial".into(), json!(partial));
    Ok(r)
}

pub fn generate(c: &mut Db, req: &Value) -> Res<Map<String, Value>> {
    let (schema, table) = (str(req, "schema"), str(req, "table"));
    let preview = yes(req, "preview");
    let mut count = num(req, "count", 100).clamp(1, 10_000) as u64;
    if preview {
        count = count.min(20);
    }
    let info = meta::columns(c, &schema, &table)?;
    let into = c.table(&schema, &table)?;
    let mut fks: Vec<(String, Vec<P>)> = Vec::new();
    for k in info["foreignKeys"].as_array().into_iter().flatten() {
        let sql = format!("SELECT DISTINCT {} FROM {} ORDER BY 1 LIMIT 1000", c.q(&str(k, "refColumn")), c.table(&str(k, "refSchema"), &str(k, "refTable"))?);
        fks.push((str(k, "column"), c.column(&sql)?.into_iter().map(P::Text).collect()));
    }
    let mut cols = Vec::new();
    for col in info["columns"].as_array().into_iter().flatten() {
        if yes(col, "auto") || yes(col, "generated") {
            continue;
        }
        let name = str(col, "name");
        let ty = str(col, "type").to_lowercase();
        let mut next = 0;
        if yes(col, "pk") && !fks.iter().any(|(n, _)| *n == name) && ["int", "number", "numeric", "serial"].iter().any(|w| ty.contains(w)) {
            let max = c.one(&format!("SELECT MAX({}) FROM {into}", c.q(&name)))?.and_then(|v| v.parse::<u64>().ok()).unwrap_or(0);
            next = max + 1;
        }
        cols.push((name, str(col, "type"), yes(col, "nullable"), yes(col, "pk"), next));
    }
    if cols.is_empty() {
        return Err(t!("Aucune colonne à remplir : elles sont toutes automatiques.", "No column to fill: they are all automatic.").into());
    }
    for (name, values) in &fks {
        if values.is_empty() && cols.iter().any(|c| c.0 == *name && !c.2) {
            return Err(t!("La colonne {name} référence une table vide : remplissez-la d’abord.", "Column {name} references an empty table: fill it first.").into());
        }
    }
    let mut r = Rng::seeded();
    let now = chrono::Local::now().naive_local();
    let kind = c.kind;
    let mut make = |i: u64| -> Vec<P> {
        cols.iter()
            .map(|(name, ty, nullable, pk, next)| {
                let fk = fks.iter().find(|(n, _)| n == name).map(|(_, v)| v.as_slice());
                text::fake(&FakeCol { name, ty, nullable: *nullable, pk: *pk }, &mut r, i, fk, *next, kind, now)
            })
            .collect()
    };
    let mut res = ok();
    if preview {
        let rows: Vec<Value> = (0..count)
            .map(|i| {
                make(i)
                    .into_iter()
                    .map(|p| match p {
                        P::Null => Value::Null,
                        P::Text(s) => json!(s),
                        P::Bin(b) => json!({ "cut": t!("(binaire, {} octets)", "(binary, {} bytes)", b.len()) }),
                    })
                    .collect()
            })
            .collect();
        res.insert("columns".into(), cols.iter().map(|c| json!({ "name": c.0, "type": "" })).collect());
        res.insert("rows".into(), json!(rows));
        return Ok(res);
    }
    let names: Vec<String> = cols.iter().map(|x| c.q(&x.0)).collect();
    let size = batch_size(names.len()) as u64;
    c.begin()?;
    let result = (|| -> Res<()> {
        let mut i = 0;
        while i < count {
            let batch: Vec<Vec<P>> = (i..(i + size).min(count)).map(&mut make).collect();
            insert_rows(c, &into, &names, &batch)?;
            i += batch.len() as u64;
            if late() && i < count {
                return Err(t!("Trop long pour les 120 s que Squadron laisse : rien n’a été inséré.", "Too long for the 120 s Squadron allows: nothing was inserted.").into());
            }
        }
        Ok(())
    })();
    if let Err(e) = result {
        c.rollback();
        return Err(e);
    }
    c.commit()?;
    res.insert("inserted".into(), json!(count));
    Ok(res)
}

// None when it worked, "late" when out of time, "missing" without the tool, otherwise what the tool said.
fn run_dump(cmd: &[String], env: &[(String, String)], file: &Path) -> Res<Option<String>> {
    let err = std::env::temp_dir().join(format!("sq-dump-{}.err", std::process::id()));
    let spawned = Command::new(&cmd[0])
        .args(&cmd[1..])
        .envs(env.iter().map(|(k, v)| (k, v)))
        .stdin(Stdio::null())
        .stdout(std::fs::File::create(file)?)
        .stderr(std::fs::File::create(&err)?)
        .spawn();
    let mut child = match spawned {
        Ok(c) => c,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            let _ = std::fs::remove_file(&err);
            return Ok(Some("missing".into()));
        }
        Err(e) => return Err(e.into()),
    };
    let end = Instant::now() + Duration::from_secs(left().saturating_sub(3).max(1));
    let status = loop {
        if let Some(s) = child.try_wait()? {
            break s;
        }
        if Instant::now() > end {
            let _ = child.kill();
            let _ = child.wait();
            let _ = std::fs::remove_file(&err);
            return Ok(Some("late".into()));
        }
        std::thread::sleep(Duration::from_millis(100));
    };
    let said = std::fs::read_to_string(&err).unwrap_or_default().trim().to_string();
    let _ = std::fs::remove_file(&err);
    Ok(if status.success() {
        None
    } else if said.is_empty() {
        Some(t!("{} s’est arrêté (code {}).", "{} stopped (code {}).", cmd[0], status.code().unwrap_or(-1)))
    } else {
        Some(said)
    })
}

// pg_dump and mysqldump must not be older than the server: without a local one that fits, the server's own image runs it.
pub fn dump(c: &mut Db, req: &Value, conn: &Value, password: Option<String>) -> Res<Map<String, Value>> {
    let what = str(req, "what");
    let (schema, table) = (str(req, "schema"), str(req, "table"));
    let stamp = chrono::Local::now().format("%Y%m%d-%H%M");
    let name = format!(
        "{}{}{}-{stamp}",
        str(conn, "database"),
        if schema.is_empty() || c.kind == Kind::My { String::new() } else { format!("-{schema}") },
        if table.is_empty() { String::new() } else { format!("-{table}") }
    );
    let (host, port) = (c.host.clone(), c.port.to_string());
    let mut args: Vec<String> = Vec::new();
    let mut env = Vec::new();
    let (tool, image) = if c.kind == Kind::Pg {
        let major = c.one("SHOW server_version_num")?.and_then(|v| v.parse::<u32>().ok()).unwrap_or(0) / 10000;
        args.extend(["-h", &host, "-p", &port, "-U", &str(conn, "user"), "-d", &str(conn, "database"), "--no-password"].map(String::from));
        if what == "schema" {
            args.push("--schema-only".into());
        }
        if what == "data" {
            args.push("--data-only".into());
        }
        let id = |s: &str| format!("\"{}\"", s.replace('"', "\"\""));
        if !table.is_empty() {
            args.extend(["-t".into(), format!("{}.{}", id(&schema), id(&table))]);
        } else if !schema.is_empty() {
            args.extend(["-n".into(), id(&schema)]);
        }
        if let Some(p) = &password {
            env.push(("PGPASSWORD".to_string(), p.clone()));
        }
        ("pg_dump".to_string(), format!("postgres:{major}"))
    } else {
        let v: Vec<&str> = c.version.split(['.', '-']).collect();
        let tool = if c.maria { "mariadb-dump" } else { "mysqldump" };
        args.extend(["-h", &host, "-P", &port, "-u", &str(conn, "user"), "--protocol=TCP", "--single-transaction", "--routines", "--triggers"].map(String::from));
        if what == "schema" {
            args.push("--no-data".into());
        }
        if what == "data" {
            args.push("--no-create-info".into());
        }
        args.push(if schema.is_empty() { str(conn, "database") } else { schema.clone() });
        if !table.is_empty() {
            args.push(table.clone());
        }
        if let Some(p) = &password {
            env.push(("MYSQL_PWD".to_string(), p.clone()));
        }
        (tool.to_string(), format!("{}:{}.{}", if c.maria { "mariadb" } else { "mysql" }, v.first().unwrap_or(&""), v.get(1).unwrap_or(&"")))
    };
    let file = out_file(req, &name, "sql")?;
    let local: Vec<String> = std::iter::once(tool.clone()).chain(args.iter().cloned()).collect();
    let mut used = t!("{tool} local", "{tool} (local)");
    let mut said = run_dump(&local, &env, &file)?;
    if said.as_deref().is_some_and(|s| s == "missing" || s.contains("version mismatch")) {
        let mut cmd: Vec<String> = ["docker", "run", "--rm", "--network", "host"].map(String::from).to_vec();
        for (k, _) in &env {
            cmd.extend(["-e".into(), k.clone()]);
        }
        cmd.push(image.clone());
        cmd.extend(local.iter().cloned());
        used = t!("{tool} de l’image {image}", "{tool} from the image {image}");
        said = run_dump(&cmd, &env, &file)?;
        if said.as_deref() == Some("missing") {
            let _ = std::fs::remove_file(&file);
            return Err(t!(
                "Ni {tool} ni Docker sur ce poste : installez le client de la base (postgresql-client, mariadb-client) ou Docker.",
                "Neither {tool} nor Docker on this computer: install the database client (postgresql-client, mariadb-client) or Docker."
            )
            .into());
        }
    }
    if let Some(said) = said {
        let _ = std::fs::remove_file(&file);
        if said == "late" {
            return Err(t!(
                "Dump trop long pour les 120 s que Squadron laisse (l’image {image} se télécharge peut-être encore). Dans un terminal : {} > {}",
                "Dump too long for the 120 s Squadron allows (the {image} image may still be downloading). In a terminal: {} > {}",
                local.join(" "),
                file.display()
            )
            .into());
        }
        return Err(said.into());
    }
    let mut r = ok();
    r.insert("file".into(), json!(file.display().to_string()));
    r.insert("bytes".into(), json!(std::fs::metadata(&file)?.len()));
    r.insert("tool".into(), json!(used));
    Ok(r)
}
