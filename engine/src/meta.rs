use crate::db::{Db, Kind, Res};
use crate::ok;
use serde_json::{Map, Value, json};

const HIDDEN: [&str; 6] = ["pg_catalog", "information_schema", "pg_toast", "mysql", "performance_schema", "sys"];

pub fn hidden(schema: &str) -> bool {
    HIDDEN.contains(&schema) || schema.starts_with("pg_temp_") || schema.starts_with("pg_toast_temp_")
}

type Rows = Vec<Vec<Option<String>>>;

fn s(r: &[Option<String>], i: usize) -> String {
    r.get(i).cloned().flatten().unwrap_or_default()
}

fn opt(r: &[Option<String>], i: usize) -> Value {
    r.get(i).cloned().flatten().map_or(Value::Null, Value::String)
}

fn b(r: &[Option<String>], i: usize) -> bool {
    matches!(s(r, i).as_str(), "t" | "true" | "1" | "YES")
}

const PG_KINDS: &str = "CASE c.relkind WHEN 'r' THEN 'TABLE' WHEN 'v' THEN 'VIEW' WHEN 'm' THEN 'MATERIALIZED VIEW' WHEN 'f' THEN 'FOREIGN TABLE' WHEN 'p' THEN 'PARTITIONED TABLE' END";
const MY_KINDS: &str = "CASE TABLE_TYPE WHEN 'VIEW' THEN 'VIEW' ELSE 'TABLE' END";

// [schema, name, type]
fn table_rows(c: &mut Db, schema: Option<&str>) -> Res<Rows> {
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT n.nspname, c.relname, {PG_KINDS} FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r', 'v', 'm', 'f', 'p'){} ORDER BY 3, 1, 2",
            schema.map_or(String::new(), |s| format!(" AND n.nspname = {}", c.lit(s)))
        ),
        Kind::My => format!(
            "SELECT TABLE_SCHEMA, TABLE_NAME, {MY_KINDS} FROM information_schema.TABLES WHERE TABLE_TYPE IN ('BASE TABLE', 'VIEW', 'SYSTEM VERSIONED') AND TABLE_SCHEMA = {} ORDER BY 3, 2",
            c.lit(schema.unwrap_or_default())
        ),
    };
    c.strings(&sql)
}

fn routines(c: &mut Db, schema: Option<&str>) -> Map<String, Value> {
    let filter = |c: &Db, col: &str| schema.map_or(String::new(), |s| format!(" AND {col} = {}", c.lit(s)));
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT n.nspname, p.proname, CASE p.prokind WHEN 'p' THEN 'procedure' ELSE 'function' END, oidvectortypes(p.proargtypes) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE p.prokind IN ('f', 'p') AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e'){} ORDER BY 2, 4",
            filter(c, "n.nspname")
        ),
        Kind::My => format!("SELECT ROUTINE_SCHEMA, ROUTINE_NAME, LOWER(ROUTINE_TYPE), '' FROM information_schema.ROUTINES WHERE 1 = 1{} ORDER BY 2", filter(c, "ROUTINE_SCHEMA")),
    };
    let mut by = Map::new();
    // No routines shown: an old server, or no right to read them.
    for r in c.strings(&sql).unwrap_or_default() {
        if hidden(&s(&r, 0)) {
            continue;
        }
        let list = by.entry(s(&r, 0)).or_insert_with(|| json!([]));
        list.as_array_mut().unwrap().push(json!({ "name": s(&r, 1), "kind": s(&r, 2), "sig": s(&r, 3) }));
    }
    by
}

fn node(name: &str, tables: Value, routines: Value) -> Value {
    json!({ "name": name, "tables": tables, "routines": routines })
}

pub fn tree(c: &mut Db) -> Res<Map<String, Value>> {
    let mut schemas = Vec::new();
    match c.kind {
        // MySQL calls a database a catalog: only the current one is read now.
        Kind::My => {
            let current = c.one("SELECT DATABASE()")?.unwrap_or_default();
            for name in c.column("SELECT SCHEMA_NAME FROM information_schema.SCHEMATA ORDER BY 1")? {
                if hidden(&name) {
                    continue;
                }
                if name == current {
                    let tables: Vec<Value> = table_rows(c, Some(&name))?.iter().map(|r| json!({ "name": s(r, 1), "type": s(r, 2) })).collect();
                    let fns = routines(c, Some(&name)).remove(&name).unwrap_or(json!([]));
                    schemas.push(node(&name, json!(tables), fns));
                } else {
                    schemas.push(node(&name, Value::Null, Value::Null));
                }
            }
        }
        Kind::Pg => {
            let mut by: std::collections::BTreeMap<String, Vec<Value>> = c
                .column("SELECT nspname FROM pg_namespace WHERE nspname <> 'pg_toast' AND (nspname !~ '^pg_temp_' OR nspname = (current_schemas(true))[1])")?
                .into_iter()
                .filter(|n| !hidden(n))
                .map(|n| (n, Vec::new()))
                .collect();
            for r in table_rows(c, None)? {
                if !hidden(&s(&r, 0)) {
                    by.entry(s(&r, 0)).or_default().push(json!({ "name": s(&r, 1), "type": s(&r, 2) }));
                }
            }
            let mut fns = routines(c, None);
            for (name, tables) in by {
                let f = fns.remove(&name).unwrap_or(json!([]));
                schemas.push(node(&name, json!(tables), f));
            }
        }
    }
    let mut r = ok();
    r.insert("schemas".into(), json!(schemas));
    Ok(r)
}

pub fn names(c: &mut Db, what: &str) -> Res<Vec<String>> {
    let sql = match c.kind {
        Kind::Pg if what == "databases" => "SELECT datname FROM pg_database WHERE NOT datistemplate ORDER BY 1",
        Kind::Pg => "SELECT nspname FROM pg_namespace ORDER BY 1",
        Kind::My => "SHOW DATABASES",
    };
    Ok(c.column(sql)?.into_iter().filter(|n| !hidden(n)).collect())
}

pub fn values(c: &mut Db, schema: &str, table: &str, column: &str) -> Res<Vec<String>> {
    if column.is_empty() {
        return Err(t!("Aucune colonne.", "No column.").into());
    }
    let col = c.q(column);
    c.column(&format!("SELECT DISTINCT {col} FROM {} WHERE {col} IS NOT NULL ORDER BY 1 LIMIT 50", c.table(schema, table)?))
}

pub fn tables(c: &mut Db, schema: &str) -> Res<Map<String, Value>> {
    let list: Vec<Value> = table_rows(c, Some(schema))?.iter().map(|r| json!({ "name": s(r, 1), "type": s(r, 2) })).collect();
    let mut r = ok();
    r.insert("tables".into(), json!(list));
    r.insert("routines".into(), routines(c, Some(schema)).remove(schema).unwrap_or(json!([])));
    Ok(r)
}

fn regclass(c: &Db, schema: &str, table: &str) -> String {
    let rel = if schema.is_empty() { c.q(table) } else { format!("{}.{}", c.q(schema), c.q(table)) };
    format!("{}::regclass", c.lit(&rel))
}

// [name, type, nullable, default, auto, generated, comment, pk]
pub fn column_rows(c: &mut Db, schema: &str, table: &str) -> Res<Rows> {
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT a.attname, format_type(a.atttypid, a.atttypmod), NOT a.attnotnull, pg_get_expr(d.adbin, d.adrelid), a.attidentity <> '' OR coalesce(pg_get_expr(d.adbin, d.adrelid), '') LIKE 'nextval(%', a.attgenerated <> '', col_description(a.attrelid, a.attnum),
             EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = a.attrelid AND i.indisprimary AND a.attnum = ANY(i.indkey))
             FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum WHERE a.attrelid = {} AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum",
            regclass(c, schema, table)
        ),
        Kind::My => format!(
            "SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, CASE WHEN COLUMN_DEFAULT = 'NULL' THEN NULL ELSE COLUMN_DEFAULT END, EXTRA LIKE '%auto_increment%', EXTRA LIKE '%GENERATED%', NULLIF(COLUMN_COMMENT, ''), COLUMN_KEY = 'PRI'
             FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = {} AND TABLE_NAME = {} ORDER BY ORDINAL_POSITION",
            c.lit(schema),
            c.lit(table)
        ),
    };
    c.strings(&sql)
}

// [name, table, column, schema, refSchema, refTable, refColumn]
fn key_rows(c: &mut Db, schema: &str, table: &str, imported: bool) -> Res<Rows> {
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT k.conname, t.relname, a.attname, n.nspname, rn.nspname, r.relname, ra.attname
             FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
             JOIN pg_class r ON r.oid = k.confrelid JOIN pg_namespace rn ON rn.oid = r.relnamespace
             CROSS JOIN LATERAL unnest(k.conkey, k.confkey) WITH ORDINALITY x(col, refcol, ord)
             JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.col JOIN pg_attribute ra ON ra.attrelid = k.confrelid AND ra.attnum = x.refcol
             WHERE k.contype = 'f' AND {} = {} ORDER BY {}, x.ord",
            if imported { "k.conrelid" } else { "k.confrelid" },
            regclass(c, schema, table),
            if imported { "5, 6" } else { "4, 2" }
        ),
        Kind::My => format!(
            "SELECT CONSTRAINT_NAME, TABLE_NAME, COLUMN_NAME, TABLE_SCHEMA, REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
             FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_NAME IS NOT NULL AND {} ORDER BY {}, ORDINAL_POSITION",
            if imported {
                format!("TABLE_SCHEMA = {} AND TABLE_NAME = {}", c.lit(schema), c.lit(table))
            } else {
                format!("REFERENCED_TABLE_SCHEMA = {} AND REFERENCED_TABLE_NAME = {}", c.lit(schema), c.lit(table))
            },
            if imported { "5, 6" } else { "4, 2" }
        ),
    };
    c.strings(&sql)
}

pub fn columns(c: &mut Db, schema: &str, table: &str) -> Res<Map<String, Value>> {
    let cols: Vec<Value> = column_rows(c, schema, table)?
        .iter()
        .map(|r| json!({ "name": s(r, 0), "type": s(r, 1), "nullable": b(r, 2), "default": opt(r, 3), "auto": b(r, 4), "generated": b(r, 5), "pk": b(r, 7), "comment": opt(r, 6) }))
        .collect();
    let sql = match c.kind {
        Kind::Pg => format!(
            "SELECT ic.relname, i.indisunique, coalesce(a.attname, pg_get_indexdef(i.indexrelid, k.ord::int, true)) FROM pg_index i JOIN pg_class ic ON ic.oid = i.indexrelid
             CROSS JOIN LATERAL unnest(i.indkey) WITH ORDINALITY k(attnum, ord) LEFT JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum
             WHERE i.indrelid = {} AND k.ord <= i.indnkeyatts ORDER BY NOT i.indisunique, 1, k.ord",
            regclass(c, schema, table)
        ),
        Kind::My => format!(
            "SELECT INDEX_NAME, NON_UNIQUE = 0, COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = {} AND TABLE_NAME = {} AND COLUMN_NAME IS NOT NULL ORDER BY NON_UNIQUE, 1, SEQ_IN_INDEX",
            c.lit(schema),
            c.lit(table)
        ),
    };
    let mut idx: Vec<Value> = Vec::new();
    for r in c.strings(&sql).unwrap_or_default() {
        match idx.iter_mut().find(|i| i["name"] == s(&r, 0)) {
            Some(i) => i["columns"].as_array_mut().unwrap().push(json!(s(&r, 2))),
            None => idx.push(json!({ "name": s(&r, 0), "unique": b(&r, 1), "columns": [s(&r, 2)] })),
        }
    }
    let keys = |rows: Rows| -> Vec<Value> {
        rows.iter()
            .map(|r| json!({ "name": s(r, 0), "table": s(r, 1), "column": s(r, 2), "schema": s(r, 3), "refSchema": s(r, 4), "refTable": s(r, 5), "refColumn": s(r, 6) }))
            .collect()
    };
    let fks = keys(key_rows(c, schema, table, true).unwrap_or_default());
    let refs = keys(key_rows(c, schema, table, false).unwrap_or_default());
    let mut r = ok();
    r.insert("columns".into(), json!(cols));
    r.insert("indexes".into(), json!(idx));
    r.insert("foreignKeys".into(), json!(fks));
    r.insert("referencedBy".into(), json!(refs));
    Ok(r)
}

pub fn schema(c: &mut Db, schema: &str) -> Res<Map<String, Value>> {
    let mut tables: Vec<Value> = table_rows(c, Some(schema))?.iter().take(2000).map(|r| json!({ "name": s(r, 1), "type": s(r, 2), "columns": [] })).collect();
    let (cols, pks, fks) = match c.kind {
        Kind::Pg => (
            format!(
                "SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod), NOT a.attnotnull, pg_get_expr(d.adbin, d.adrelid) FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid
                 JOIN pg_namespace n ON n.oid = c.relnamespace LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
                 WHERE n.nspname = {0} AND c.relkind IN ('r', 'v', 'm', 'f', 'p') AND a.attnum > 0 AND NOT a.attisdropped ORDER BY 1, a.attnum",
                c.lit(schema)
            ),
            format!(
                "SELECT t.relname, a.attname FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace
                 JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey) WHERE i.indisprimary AND n.nspname = {}",
                c.lit(schema)
            ),
            format!(
                "SELECT t.relname, k.conname, rn.nspname, r.relname, a.attname, ra.attname
                 FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
                 JOIN pg_class r ON r.oid = k.confrelid JOIN pg_namespace rn ON rn.oid = r.relnamespace
                 CROSS JOIN LATERAL unnest(k.conkey, k.confkey) WITH ORDINALITY x(col, refcol, ord)
                 JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.col JOIN pg_attribute ra ON ra.attrelid = k.confrelid AND ra.attnum = x.refcol
                 WHERE k.contype = 'f' AND n.nspname = {} ORDER BY 1, 2, x.ord",
                c.lit(schema)
            ),
        ),
        Kind::My => (
            format!("SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, CASE WHEN COLUMN_DEFAULT = 'NULL' THEN NULL ELSE COLUMN_DEFAULT END FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = {} ORDER BY 1, ORDINAL_POSITION", c.lit(schema)),
            format!("SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = {} AND CONSTRAINT_NAME = 'PRIMARY'", c.lit(schema)),
            format!(
                "SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME
                 FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = {} AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY 1, 2, ORDINAL_POSITION",
                c.lit(schema)
            ),
        ),
    };
    let pks = c.strings(&pks)?;
    for r in c.strings(&cols)? {
        let Some(t) = tables.iter_mut().find(|t| t["name"] == s(&r, 0)) else { continue };
        let pk = pks.iter().any(|p| s(p, 0) == s(&r, 0) && s(p, 1) == s(&r, 1));
        t["columns"].as_array_mut().unwrap().push(json!({ "name": s(&r, 1), "type": s(&r, 2), "nullable": b(&r, 3), "default": opt(&r, 4), "pk": pk }));
    }
    let mut keys: Vec<Value> = Vec::new();
    let mut last = String::new();
    for r in c.strings(&fks)? {
        let id = format!("{}\0{}", s(&r, 0), s(&r, 1));
        if id != last {
            keys.push(json!({ "table": s(&r, 0), "name": s(&r, 1), "refSchema": s(&r, 2), "refTable": s(&r, 3), "columns": [], "refColumns": [] }));
        }
        last = id;
        let fk = keys.last_mut().unwrap();
        fk["columns"].as_array_mut().unwrap().push(json!(s(&r, 4)));
        fk["refColumns"].as_array_mut().unwrap().push(json!(s(&r, 5)));
    }
    let mut r = ok();
    r.insert("tables".into(), json!(tables));
    r.insert("foreignKeys".into(), json!(keys));
    Ok(r)
}

pub fn ddl(c: &mut Db, schema: &str, name: &str, kind: &str, sig: &str) -> Res<Map<String, Value>> {
    let routine = kind == "function" || kind == "procedure";
    let text = match c.kind {
        Kind::My => {
            let show = if routine { format!("SHOW CREATE {} ", kind.to_uppercase()) } else { "SHOW CREATE TABLE ".into() };
            let sql = format!("{show}{}.{}", c.q(schema), c.q(name));
            let row = c.strings(&sql)?.into_iter().next().ok_or_else(|| t!("Introuvable : {name}", "Not found: {name}"))?;
            let text = row.get(if routine { 2 } else { 1 }).cloned().flatten().ok_or_else(|| t!("Le serveur ne montre pas sa définition à cet utilisateur.", "The server does not show its definition to this user."))?;
            text + ";"
        }
        Kind::Pg => pg_ddl(c, schema, name, routine, sig)?,
    };
    let mut r = ok();
    r.insert("ddl".into(), json!(text));
    Ok(r)
}

// PostgreSQL has no SHOW CREATE TABLE: the table is written back from the catalog.
fn pg_ddl(c: &mut Db, schema: &str, name: &str, routine: bool, sig: &str) -> Res<String> {
    let rel = format!("{}.{}", c.q(schema), c.q(name));
    let lit = c.lit(&rel);
    if routine {
        let f = c.lit(&format!("{rel}({sig})"));
        return Ok(c.one(&format!("SELECT pg_get_functiondef({f}::regprocedure)"))?.unwrap_or_default() + ";");
    }
    let kind = c.one(&format!("SELECT relkind::text FROM pg_class WHERE oid = {lit}::regclass"))?.unwrap_or_default();
    let what = match kind.as_str() {
        "v" => "VIEW",
        "m" => "MATERIALIZED VIEW",
        _ => "TABLE",
    };
    let parent = c.one(&format!(
        "SELECT i.inhparent::regclass::text || ' ' || pg_get_expr(r.relpartbound, r.oid) FROM pg_class r JOIN pg_inherits i ON i.inhrelid = r.oid WHERE r.oid = {lit}::regclass AND r.relispartition"
    ))?;
    let mut b = if what != "TABLE" {
        format!(
            "{}{rel} AS\n{}",
            if kind == "v" { "CREATE OR REPLACE VIEW " } else { "CREATE MATERIALIZED VIEW " },
            c.one(&format!("SELECT pg_get_viewdef({lit}::regclass, true)"))?.unwrap_or_default()
        )
    } else if let Some(p) = parent {
        format!("CREATE TABLE {rel} PARTITION OF {p};")
    } else {
        let mut lines = Vec::new();
        for r in c.strings(&format!(
            "SELECT a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull, pg_get_expr(d.adbin, d.adrelid), a.attidentity::text, a.attgenerated::text
             FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum WHERE a.attrelid = {lit}::regclass AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum"
        ))? {
            let mut l = format!("    {} {}", c.q(&s(&r, 0)), s(&r, 1));
            let def = r[3].clone();
            match (s(&r, 4).as_str(), s(&r, 5).as_str(), def) {
                ("a", _, _) => l += " GENERATED ALWAYS AS IDENTITY",
                ("d", _, _) => l += " GENERATED BY DEFAULT AS IDENTITY",
                (_, "s", Some(d)) => l += &format!(" GENERATED ALWAYS AS ({d}) STORED"),
                (_, _, Some(d)) => l += &format!(" DEFAULT {d}"),
                _ => {}
            }
            if b(&r, 2) {
                l += " NOT NULL";
            }
            lines.push(l);
        }
        for r in c.strings(&format!(
            "SELECT conname, pg_get_constraintdef(oid, true) FROM pg_constraint WHERE conrelid = {lit}::regclass ORDER BY CASE contype WHEN 'p' THEN 0 WHEN 'u' THEN 1 WHEN 'f' THEN 2 ELSE 3 END, conname"
        ))? {
            lines.push(format!("    CONSTRAINT {} {}", c.q(&s(&r, 0)), s(&r, 1)));
        }
        let key = c.one(&format!("SELECT pg_get_partkeydef({lit}::regclass)"))?;
        format!("CREATE TABLE {rel} (\n{}\n){};", lines.join(",\n"), key.map_or(String::new(), |k| format!(" PARTITION BY {k}")))
    };
    for i in c.column(&format!(
        "SELECT pg_get_indexdef(i.indexrelid) FROM pg_index i WHERE i.indrelid = {lit}::regclass AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid) ORDER BY 1"
    ))? {
        b += &format!("\n\n{i};");
    }
    for t in c.column(&format!("SELECT pg_get_triggerdef(oid, true) FROM pg_trigger WHERE tgrelid = {lit}::regclass AND NOT tgisinternal ORDER BY tgname"))? {
        b += &format!("\n\n{t};");
    }
    if let Some(comment) = c.one(&format!("SELECT obj_description({lit}::regclass, 'pg_class')"))? {
        b += &format!("\n\nCOMMENT ON {what} {rel} IS {};", c.lit(&comment));
    }
    for r in c.strings(&format!(
        "SELECT a.attname, col_description(a.attrelid, a.attnum) FROM pg_attribute a WHERE a.attrelid = {lit}::regclass AND a.attnum > 0 AND NOT a.attisdropped AND col_description(a.attrelid, a.attnum) IS NOT NULL ORDER BY a.attnum"
    ))? {
        b += &format!("\n\nCOMMENT ON COLUMN {rel}.{} IS {};", c.q(&s(&r, 0)), c.lit(&s(&r, 1)));
    }
    Ok(b)
}
