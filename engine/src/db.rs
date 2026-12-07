use bytes::BytesMut;
use mysql::prelude::Queryable;
use postgres::SimpleQueryMessage;
use postgres::types::{Format, IsNull, ToSql, Type, to_sql_checked};
use std::sync::{Arc, Mutex};

#[derive(Debug, Default)]
pub struct Fail {
    pub msg: String,
    pub state: String,
    pub code: u16,
    // 1-based character offset given by PostgreSQL.
    pub pos: Option<usize>,
    pub text: String,
}

pub type Res<T> = Result<T, Fail>;

impl From<String> for Fail {
    fn from(msg: String) -> Self {
        Fail { text: msg.clone(), msg, ..Default::default() }
    }
}

impl From<&str> for Fail {
    fn from(msg: &str) -> Self {
        msg.to_string().into()
    }
}

impl From<std::io::Error> for Fail {
    fn from(e: std::io::Error) -> Self {
        e.to_string().into()
    }
}

impl From<postgres::Error> for Fail {
    fn from(e: postgres::Error) -> Self {
        let Some(db) = e.as_db_error() else {
            let mut msg = e.to_string();
            let mut src = std::error::Error::source(&e);
            while let Some(s) = src {
                msg = format!("{msg}: {s}");
                src = s.source();
            }
            return msg.into();
        };
        let mut text = format!("{}: {}", db.severity(), db.message());
        if let Some(d) = db.detail() {
            text += &format!("\n  {} {d}", t!("Détail :", "Detail:"));
        }
        if let Some(h) = db.hint() {
            text += &format!("\n  {} {h}", t!("Conseil :", "Hint:"));
        }
        let pos = match db.position() {
            Some(postgres::error::ErrorPosition::Original(p)) => Some(*p as usize),
            _ => None,
        };
        let state = db.code().code().to_string();
        Fail { msg: format!("{text} [{state}]"), text, state, code: 0, pos }
    }
}

impl From<mysql::Error> for Fail {
    fn from(e: mysql::Error) -> Self {
        match e {
            mysql::Error::MySqlError(m) => Fail { msg: format!("{} [{}]", m.message, m.state), text: m.message, state: m.state, code: m.code, pos: None },
            e => e.to_string().into(),
        }
    }
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Kind {
    Pg,
    My,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Origin {
    None,
    Pg(u32, i16),
    My(String, String, String),
}

#[derive(Clone, Debug)]
pub struct Col {
    pub name: String,
    pub ty: String,
    pub binary: bool,
    pub origin: Origin,
}

pub type Cell = Option<Vec<u8>>;

pub struct Set {
    pub cols: Vec<Col>,
    pub rows: Vec<Vec<Cell>>,
    pub more: bool,
}

pub enum Out {
    Set(Set),
    Count(u64),
}

#[derive(Clone, Debug, PartialEq)]
pub enum P {
    Null,
    Text(String),
    Bin(Vec<u8>),
}

// Sent as text, typed by the server like JDBC's stringtype=unspecified: a value goes back to the column's type.
#[derive(Debug)]
struct Untyped(Option<String>);

impl ToSql for Untyped {
    fn to_sql(&self, _: &Type, out: &mut BytesMut) -> Result<IsNull, Box<dyn std::error::Error + Sync + Send>> {
        match &self.0 {
            None => Ok(IsNull::Yes),
            Some(s) => {
                out.extend_from_slice(s.as_bytes());
                Ok(IsNull::No)
            }
        }
    }

    fn accepts(_: &Type) -> bool {
        true
    }

    fn encode_format(&self, _: &Type) -> Format {
        Format::Text
    }

    to_sql_checked!();
}

enum Inner {
    Pg(postgres::Client),
    My(mysql::Conn),
}

pub struct Db {
    inner: Inner,
    pub kind: Kind,
    pub host: String,
    pub port: u16,
    pub version: String,
    pub maria: bool,
    pub notices: Arc<Mutex<Vec<String>>>,
    pub tx: bool,
}

pub fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

fn unhex(s: &str) -> Vec<u8> {
    let s = s.strip_prefix("\\x").unwrap_or(s);
    (0..s.len() / 2).filter_map(|i| u8::from_str_radix(&s[2 * i..2 * i + 2], 16).ok()).collect()
}

fn pg_cols(stmt: &postgres::Statement) -> Vec<Col> {
    stmt.columns()
        .iter()
        .map(|c| Col {
            name: c.name().to_string(),
            ty: c.type_().name().to_string(),
            binary: *c.type_() == Type::BYTEA,
            origin: match (c.table_oid(), c.column_id()) {
                (Some(t), Some(a)) if t > 0 && a > 0 => Origin::Pg(t, a),
                _ => Origin::None,
            },
        })
        .collect()
}

fn my_type(c: &mysql::Column) -> (String, bool) {
    use mysql::consts::ColumnType::*;
    let bin = c.character_set() == 63;
    let unsigned = c.flags().contains(mysql::consts::ColumnFlags::UNSIGNED_FLAG);
    let name = match c.column_type() {
        MYSQL_TYPE_TINY => "TINYINT",
        MYSQL_TYPE_SHORT => "SMALLINT",
        MYSQL_TYPE_INT24 => "MEDIUMINT",
        MYSQL_TYPE_LONG => "INT",
        MYSQL_TYPE_LONGLONG => "BIGINT",
        MYSQL_TYPE_DECIMAL | MYSQL_TYPE_NEWDECIMAL => "DECIMAL",
        MYSQL_TYPE_FLOAT => "FLOAT",
        MYSQL_TYPE_DOUBLE => "DOUBLE",
        MYSQL_TYPE_BIT => "BIT",
        MYSQL_TYPE_DATE | MYSQL_TYPE_NEWDATE => "DATE",
        MYSQL_TYPE_DATETIME | MYSQL_TYPE_DATETIME2 => "DATETIME",
        MYSQL_TYPE_TIMESTAMP | MYSQL_TYPE_TIMESTAMP2 => "TIMESTAMP",
        MYSQL_TYPE_TIME | MYSQL_TYPE_TIME2 => "TIME",
        MYSQL_TYPE_YEAR => "YEAR",
        MYSQL_TYPE_JSON => "JSON",
        MYSQL_TYPE_ENUM => "ENUM",
        MYSQL_TYPE_SET => "SET",
        MYSQL_TYPE_GEOMETRY => "GEOMETRY",
        MYSQL_TYPE_VARCHAR | MYSQL_TYPE_VAR_STRING if bin => "VARBINARY",
        MYSQL_TYPE_VARCHAR | MYSQL_TYPE_VAR_STRING => "VARCHAR",
        MYSQL_TYPE_STRING if bin => "BINARY",
        MYSQL_TYPE_STRING => "CHAR",
        MYSQL_TYPE_TINY_BLOB | MYSQL_TYPE_MEDIUM_BLOB | MYSQL_TYPE_LONG_BLOB | MYSQL_TYPE_BLOB if bin => "BLOB",
        MYSQL_TYPE_TINY_BLOB | MYSQL_TYPE_MEDIUM_BLOB | MYSQL_TYPE_LONG_BLOB | MYSQL_TYPE_BLOB => "TEXT",
        _ => "",
    };
    let binary = bin && matches!(name, "VARBINARY" | "BINARY" | "BLOB" | "GEOMETRY");
    (if unsigned && name.ends_with("INT") { format!("{name} UNSIGNED") } else { name.to_string() }, binary)
}

fn my_cols(cols: &[mysql::Column]) -> Vec<Col> {
    cols.iter()
        .map(|c| {
            let (ty, binary) = my_type(c);
            let table = c.org_table_str().to_string();
            Col {
                name: c.name_str().to_string(),
                ty,
                binary,
                origin: if table.is_empty() { Origin::None } else { Origin::My(c.schema_str().to_string(), table, c.org_name_str().to_string()) },
            }
        })
        .collect()
}

fn my_cell(v: mysql::Value) -> Cell {
    match v {
        mysql::Value::NULL => None,
        mysql::Value::Bytes(b) => Some(b),
        v => Some(v.as_sql(true).trim_matches('\'').as_bytes().to_vec()),
    }
}

// The cursor is only for what DECLARE takes: a query that reads.
pub fn cursorable(sql: &str) -> bool {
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
    matches!(word.as_str(), "select" | "with" | "values" | "table")
}

impl Db {
    pub fn pg(client: postgres::Client, notices: Arc<Mutex<Vec<String>>>, host: String, port: u16) -> Db {
        Db { inner: Inner::Pg(client), kind: Kind::Pg, host, port, version: String::new(), maria: false, notices, tx: false }
    }

    pub fn my(conn: mysql::Conn, host: String, port: u16) -> Db {
        Db { inner: Inner::My(conn), kind: Kind::My, host, port, version: String::new(), maria: false, notices: Arc::default(), tx: false }
    }

    pub fn server(&self) -> String {
        match self.kind {
            Kind::Pg => format!("PostgreSQL {}", self.version),
            Kind::My if self.maria => format!("MariaDB {}", self.version),
            Kind::My => format!("MySQL {}", self.version),
        }
    }

    pub fn q(&self, name: &str) -> String {
        match self.kind {
            Kind::Pg => format!("\"{}\"", name.replace('"', "\"\"")),
            Kind::My => format!("`{}`", name.replace('`', "``")),
        }
    }

    // Only for the engine's own catalog queries: standard_conforming_strings is on, and MySQL's backslash is doubled.
    pub fn lit(&self, s: &str) -> String {
        match self.kind {
            Kind::Pg => format!("'{}'", s.replace('\'', "''")),
            Kind::My => format!("'{}'", s.replace('\\', "\\\\").replace('\'', "''")),
        }
    }

    pub fn table(&self, schema: &str, table: &str) -> Res<String> {
        if table.is_empty() {
            return Err(t!("Aucune table.", "No table.").into());
        }
        Ok(if schema.is_empty() { self.q(table) } else { format!("{}.{}", self.q(schema), self.q(table)) })
    }

    pub fn ph(&self, n: usize) -> String {
        match self.kind {
            Kind::Pg => format!("${n}"),
            Kind::My => "?".into(),
        }
    }

    pub fn batch(&mut self, sql: &str) -> Res<()> {
        match &mut self.inner {
            Inner::Pg(c) => c.batch_execute(sql)?,
            Inner::My(c) => c.query_drop(sql)?,
        }
        Ok(())
    }

    pub fn reset_pg(&mut self, sql: &str) -> Res<()> {
        if let Inner::Pg(c) = &mut self.inner {
            if c.is_closed() {
                return Err("closed".into());
            }
            c.batch_execute(sql)?;
        }
        self.tx = false;
        Ok(())
    }

    pub fn reset_my(&mut self) -> Res<()> {
        if let Inner::My(c) = &mut self.inner {
            c.reset()?;
        }
        self.tx = false;
        Ok(())
    }

    pub fn begin(&mut self) -> Res<()> {
        self.batch(if self.kind == Kind::Pg { "BEGIN" } else { "START TRANSACTION" })?;
        self.tx = true;
        Ok(())
    }

    pub fn commit(&mut self) -> Res<()> {
        self.tx = false;
        self.batch("COMMIT")
    }

    pub fn rollback(&mut self) {
        self.tx = false;
        let _ = self.batch("ROLLBACK");
    }

    // Catalog queries: every value as text.
    pub fn strings(&mut self, sql: &str) -> Res<Vec<Vec<Option<String>>>> {
        let mut out = Vec::new();
        match &mut self.inner {
            Inner::Pg(c) => {
                for m in c.simple_query(sql)? {
                    if let SimpleQueryMessage::Row(r) = m {
                        out.push((0..r.len()).map(|i| r.get(i).map(str::to_string)).collect());
                    }
                }
            }
            Inner::My(c) => {
                let mut res = c.query_iter(sql)?;
                while let Some(set) = res.iter() {
                    for row in set {
                        out.push(row?.unwrap().into_iter().map(|v| my_cell(v).map(|b| String::from_utf8_lossy(&b).into_owned())).collect());
                    }
                }
            }
        }
        Ok(out)
    }

    pub fn column(&mut self, sql: &str) -> Res<Vec<String>> {
        Ok(self.strings(sql)?.into_iter().filter_map(|r| r.into_iter().next().flatten()).collect())
    }

    pub fn one(&mut self, sql: &str) -> Res<Option<String>> {
        Ok(self.strings(sql)?.into_iter().next().and_then(|r| r.into_iter().next().flatten()))
    }

    pub fn exec(&mut self, sql: &str, params: &[P]) -> Res<u64> {
        match &mut self.inner {
            Inner::Pg(c) => {
                let vals: Vec<Untyped> = params
                    .iter()
                    .map(|p| {
                        Untyped(match p {
                            P::Null => None,
                            P::Text(s) => Some(s.clone()),
                            P::Bin(b) => Some(format!("\\x{}", hex(b))),
                        })
                    })
                    .collect();
                let refs: Vec<&(dyn ToSql + Sync)> = vals.iter().map(|v| v as &(dyn ToSql + Sync)).collect();
                Ok(c.execute(sql, &refs)?)
            }
            Inner::My(c) => {
                let vals: Vec<mysql::Value> = params
                    .iter()
                    .map(|p| match p {
                        P::Null => mysql::Value::NULL,
                        P::Text(s) => mysql::Value::Bytes(s.as_bytes().to_vec()),
                        P::Bin(b) => mysql::Value::Bytes(b.clone()),
                    })
                    .collect();
                if vals.is_empty() {
                    c.query_drop(sql)?;
                } else {
                    c.exec_drop(sql, mysql::Params::Positional(vals))?;
                }
                Ok(c.affected_rows())
            }
        }
    }

    // Prepared, never run: the server parses the statement and resolves its names.
    pub fn prepare(&mut self, sql: &str) -> Res<()> {
        match &mut self.inner {
            Inner::Pg(c) => {
                c.prepare(sql)?;
            }
            Inner::My(c) => {
                let s = c.prep(sql)?;
                c.close(s)?;
            }
        }
        Ok(())
    }

    // Runs one statement and keeps at most `max` rows per result.
    pub fn run(&mut self, sql: &str, max: usize) -> Res<Vec<Out>> {
        if self.kind == Kind::Pg && cursorable(sql) {
            let mut rows = Vec::new();
            let mut more = false;
            if let Some(cols) = self.pg_cursor(sql, max + 1, &mut |_, r| {
                if rows.len() == max {
                    more = true;
                    return Ok(false);
                }
                rows.push(r);
                Ok(true)
            })? {
                return Ok(vec![Out::Set(Set { cols, rows, more })]);
            }
        }
        let mut out = Vec::new();
        match &mut self.inner {
            Inner::Pg(c) => {
                let typed = c.prepare(sql).map(|s| pg_cols(&s)).ok();
                let mut set: Option<Set> = None;
                for m in c.simple_query(sql)? {
                    match m {
                        SimpleQueryMessage::RowDescription(d) => {
                            let cols = match &typed {
                                Some(t) if t.len() == d.len() && out.is_empty() => t.clone(),
                                _ => d.iter().map(|c| Col { name: c.name().to_string(), ty: String::new(), binary: false, origin: Origin::None }).collect(),
                            };
                            set = Some(Set { cols, rows: Vec::new(), more: false });
                        }
                        SimpleQueryMessage::Row(r) => {
                            if let Some(s) = set.as_mut() {
                                if s.rows.len() == max {
                                    s.more = true;
                                    continue;
                                }
                                let row = (0..r.len()).map(|i| r.get(i).map(|v| if s.cols[i].binary { unhex(v) } else { v.as_bytes().to_vec() })).collect();
                                s.rows.push(row);
                            }
                        }
                        SimpleQueryMessage::CommandComplete(n) => match set.take() {
                            Some(s) => out.push(Out::Set(s)),
                            None => out.push(Out::Count(n)),
                        },
                        _ => {}
                    }
                }
            }
            Inner::My(c) => {
                let mut res = c.query_iter(sql)?;
                let mut warnings = 0;
                while let Some(set) = res.iter() {
                    let cols = my_cols(set.columns().as_ref());
                    if cols.is_empty() {
                        out.push(Out::Count(set.affected_rows()));
                        warnings += set.warnings();
                        continue;
                    }
                    let mut s = Set { cols, rows: Vec::new(), more: false };
                    for row in set {
                        let row = row?;
                        if s.rows.len() == max {
                            s.more = true;
                            break;
                        }
                        s.rows.push(row.unwrap().into_iter().map(my_cell).collect());
                    }
                    out.push(Out::Set(s));
                }
                warnings += res.warnings();
                drop(res);
                if warnings > 0 {
                    let said: Vec<String> = c.query_map("SHOW WARNINGS", |(_l, _c, m): (String, u32, String)| m).unwrap_or_default();
                    self.notices.lock().unwrap().extend(said);
                }
            }
        }
        Ok(out)
    }

    // PostgreSQL reads with a cursor, `fetch` rows at a time; None when the query cannot be declared as one.
    fn pg_cursor(&mut self, sql: &str, fetch: usize, each: &mut dyn FnMut(&[Col], Vec<Cell>) -> Res<bool>) -> Res<Option<Vec<Col>>> {
        let Inner::Pg(c) = &mut self.inner else { return Ok(None) };
        let Ok(stmt) = c.prepare(sql) else { return Ok(None) };
        let cols = pg_cols(&stmt);
        drop(stmt);
        // A savepoint tells whether a transaction is open, the user's own BEGIN included.
        let own = match c.batch_execute("SAVEPOINT sq_cursor") {
            Ok(()) => false,
            Err(e) if e.code() == Some(&postgres::error::SqlState::NO_ACTIVE_SQL_TRANSACTION) => {
                c.batch_execute("BEGIN")?;
                true
            }
            Err(_) => return Ok(None),
        };
        let undo = |c: &mut postgres::Client| {
            let _ = c.batch_execute(if own { "ROLLBACK" } else { "ROLLBACK TO SAVEPOINT sq_cursor" });
        };
        if c.batch_execute(&format!("DECLARE sq_cursor NO SCROLL CURSOR FOR {sql}\n")).is_err() {
            undo(c);
            return Ok(None);
        }
        let fetch_sql = format!("FETCH {fetch} FROM sq_cursor");
        let result = (|| -> Res<()> {
            loop {
                let mut n = 0;
                for m in c.simple_query(&fetch_sql)? {
                    if let SimpleQueryMessage::Row(r) = m {
                        n += 1;
                        let row = (0..r.len()).map(|i| r.get(i).map(|v| if cols[i].binary { unhex(v) } else { v.as_bytes().to_vec() })).collect();
                        if !each(&cols, row)? {
                            return Ok(());
                        }
                    }
                }
                if n < fetch {
                    return Ok(());
                }
            }
        })();
        if let Err(e) = result {
            undo(c);
            return Err(e);
        }
        c.batch_execute(if own { "CLOSE sq_cursor; COMMIT" } else { "CLOSE sq_cursor; RELEASE SAVEPOINT sq_cursor" })?;
        Ok(Some(cols))
    }

    // Reads a whole result without holding it: `each` returns false to stop.
    pub fn stream(&mut self, sql: &str, each: &mut dyn FnMut(&[Col], Vec<Cell>) -> Res<bool>) -> Res<Vec<Col>> {
        if self.kind == Kind::Pg {
            if let Some(cols) = self.pg_cursor(sql, 1000, each)? {
                return Ok(cols);
            }
            let mut cols = Vec::new();
            for o in self.run(sql, usize::MAX)? {
                if let Out::Set(s) = o {
                    cols = s.cols;
                    for r in s.rows {
                        if !each(&cols, r)? {
                            break;
                        }
                    }
                    break;
                }
            }
            return Ok(cols);
        }
        let Inner::My(c) = &mut self.inner else { unreachable!() };
        let mut res = c.query_iter(sql)?;
        let mut cols = Vec::new();
        if let Some(set) = res.iter() {
            cols = my_cols(set.columns().as_ref());
            for row in set {
                if !each(&cols, row?.unwrap().into_iter().map(my_cell).collect())? {
                    break;
                }
            }
        }
        Ok(cols)
    }
}
