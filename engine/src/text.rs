use crate::db::{Kind, P};
use regex::Regex;
use std::sync::LazyLock;

// The panel counts in UTF-16 units, like JavaScript.
pub fn utf16_at(s: &str, byte: usize) -> usize {
    s[..byte].encode_utf16().count()
}

pub fn mime(b: &[u8]) -> Option<&'static str> {
    if b.starts_with(&[0x89, b'P', b'N', b'G']) && b.len() >= 8 {
        Some("image/png")
    } else if b.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("image/jpeg")
    } else if b.starts_with(b"GIF8") && b.len() >= 6 {
        Some("image/gif")
    } else if b.len() >= 12 && b.starts_with(b"RIFF") && &b[8..12] == b"WEBP" {
        Some("image/webp")
    } else {
        None
    }
}

static NEAR: LazyLock<Regex> = LazyLock::new(|| Regex::new(r#"(?s)near '(.*?)'(?::|\s+at line|\.|$)|near "(.*?)"(?::|\s+at line|\.|$)"#).unwrap());
static NAMED: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?:column|table|Table|column name|object name) '([^']+)'|no such (?:column|table): ([\w.]+)").unwrap());

// MySQL gives no offset, only the text that follows the error.
pub fn near(text: &str, sql: &str) -> Option<usize> {
    let m = NEAR.captures(text)?;
    let bit = m.get(1).or(m.get(2))?.as_str();
    if bit.is_empty() {
        return Some(sql.encode_utf16().count());
    }
    let head: String = bit.chars().take(20).collect();
    sql.find(&head).map(|b| utf16_at(sql, b))
}

pub fn named(text: &str, sql: &str) -> Option<usize> {
    let m = NAMED.captures(text)?;
    let name = m.get(1).or(m.get(2))?.as_str();
    let last = name.rsplit('.').next().unwrap_or(name).to_lowercase();
    let lower = sql.to_lowercase();
    // Lowercasing keeps byte offsets for ASCII names, the usual case.
    lower.find(&last).filter(|b| sql.is_char_boundary(*b)).map(|b| utf16_at(sql, b))
}

pub fn numeric(ty: &str) -> bool {
    static NUM: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(?i)int|serial|numeric|decimal|real|double|float|money").unwrap());
    NUM.is_match(ty) && !ty.to_lowercase().contains("interval") && !ty.to_lowercase().contains("point")
}

pub fn csv_field(v: Option<&str>, sep: char) -> String {
    let Some(v) = v else { return String::new() };
    if v.contains(sep) || v.contains(['"', '\n', '\r']) { format!("\"{}\"", v.replace('"', "\"\"")) } else { v.to_string() }
}

pub fn sql_value(v: Option<&str>, number: bool, kind: Kind) -> String {
    let Some(v) = v else { return "NULL".into() };
    if number {
        return v.to_string();
    }
    let mut s = v.replace('\'', "''");
    // MySQL reads a backslash as an escape inside quotes.
    if kind == Kind::My {
        s = s.replace('\\', "\\\\");
    }
    format!("'{s}'")
}

pub fn binary(hex: &str, kind: Kind) -> String {
    match kind {
        Kind::Pg => format!("'\\x{}'", &hex[2..]),
        Kind::My => hex.to_string(),
    }
}

pub fn parse_csv(text: &str, sep: char) -> Vec<Vec<String>> {
    let mut rows = Vec::new();
    let mut row: Vec<String> = Vec::new();
    let mut cur = String::new();
    let mut quoted = false;
    let mut chars = text.chars().peekable();
    while let Some(ch) = chars.next() {
        if quoted {
            if ch != '"' {
                cur.push(ch);
            } else if chars.peek() == Some(&'"') {
                cur.push('"');
                chars.next();
            } else {
                quoted = false;
            }
        } else if ch == '"' {
            quoted = true;
        } else if ch == sep {
            row.push(std::mem::take(&mut cur));
        } else if ch == '\n' || ch == '\r' {
            if ch == '\r' && chars.peek() == Some(&'\n') {
                chars.next();
            }
            row.push(std::mem::take(&mut cur));
            if !(row.len() == 1 && row[0].is_empty()) {
                rows.push(std::mem::take(&mut row));
            } else {
                row.clear();
            }
        } else {
            cur.push(ch);
        }
    }
    if !cur.is_empty() || !row.is_empty() {
        row.push(cur);
        rows.push(row);
    }
    rows
}

pub fn separator(text: &str) -> char {
    let head = text.split('\n').next().unwrap_or("");
    let mut best = ',';
    let mut most = 0;
    for s in [',', ';', '\t'] {
        let n = head.matches(s).count();
        if n > most {
            most = n;
            best = s;
        }
    }
    best
}

pub fn map_type(from: &str, to: Kind, same: bool) -> String {
    if same {
        return from.to_string();
    }
    let t = from.to_lowercase();
    let t = t.trim();
    let args = t.find('(').map_or("", |i| &t[i..t[i..].find(')').map_or(t.len(), |j| i + j + 1)]);
    let b = t.split('(').next().unwrap_or("").replace("unsigned", "");
    let b = b.trim();
    let pg = to == Kind::Pg;
    let is = |list: &str| list.split('|').any(|x| x == b);
    if is("bool|boolean|bit") {
        return if pg { "boolean" } else { "tinyint(1)" }.into();
    }
    if is("bigint|int8|bigserial") {
        return "bigint".into();
    }
    if is("smallint|int2|tinyint|smallserial") {
        return "smallint".into();
    }
    if is("int|int4|integer|serial|mediumint") {
        return "int".into();
    }
    if is("numeric|decimal|number|money") {
        return format!("decimal{}", if args.is_empty() { "(18,4)" } else { args });
    }
    if is("float4|float8|real|double|double precision|float") {
        return if pg { "double precision" } else { "double" }.into();
    }
    if is("varchar|character varying|nvarchar|char|character|bpchar|nchar") && !args.is_empty() {
        return format!("varchar{args}");
    }
    if b == "date" {
        return "date".into();
    }
    if is("timestamp|timestamptz|timestamp with time zone|timestamp without time zone|datetime") {
        return if pg { "timestamp" } else { "datetime" }.into();
    }
    if is("time|timetz|time with time zone|time without time zone") {
        return "time".into();
    }
    if is("bytea|blob|longblob|mediumblob|tinyblob|varbinary|binary") {
        return if pg { "bytea" } else { "longblob" }.into();
    }
    if b == "uuid" {
        return if pg { "uuid" } else { "varchar(36)" }.into();
    }
    if is("json|jsonb") {
        return if pg { "jsonb" } else { "json" }.into();
    }
    if pg { "text" } else { "longtext" }.into()
}

pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed | 1)
    }

    pub fn seeded() -> Rng {
        Rng::new(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(7, |d| d.as_nanos() as u64))
    }

    pub fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    pub fn below(&mut self, n: u64) -> u64 {
        self.next() % n.max(1)
    }

    pub fn pick<'a>(&mut self, list: &[&'a str]) -> &'a str {
        list[self.below(list.len() as u64) as usize]
    }
}

const FIRST: [&str; 19] = ["Alice", "Bruno", "Camille", "David", "Emma", "Farid", "Gabrielle", "Hugo", "Inès", "Jules", "Karim", "Léa", "Malik", "Nina", "Oscar", "Paula", "Rose", "Samir", "Théo"];
const LAST: [&str; 16] = ["Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent", "Lefebvre", "Michel", "Garcia", "Roux"];
const CITY: [&str; 12] = ["Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Lille", "Bordeaux", "Rennes", "Strasbourg", "Montpellier", "Nice", "Grenoble"];
const WORDS: [&str; 16] = ["alpha", "rapide", "solide", "projet", "client", "produit", "service", "tableau", "réseau", "système", "contrat", "rapport", "équipe", "valeur", "nouveau", "simple"];

fn plain_ascii(s: &str) -> String {
    s.chars()
        .map(|c| match c {
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'à' | 'â' => 'a',
            'î' | 'ï' => 'i',
            'ô' => 'o',
            'ù' | 'û' | 'ü' => 'u',
            'ç' => 'c',
            c => c,
        })
        .collect()
}

fn base36(mut n: u64) -> String {
    let mut s = Vec::new();
    loop {
        s.push(b"0123456789abcdefghijklmnopqrstuvwxyz"[(n % 36) as usize]);
        n /= 36;
        if n == 0 {
            break;
        }
    }
    s.reverse();
    String::from_utf8(s).unwrap()
}

pub struct FakeCol<'a> {
    pub name: &'a str,
    pub ty: &'a str,
    pub nullable: bool,
    pub pk: bool,
}

fn has(name: &str, words: &[&str]) -> bool {
    words.iter().any(|w| name.contains(w))
}

// Plausible values from the column's name and type, written as the server reads them.
pub fn fake(col: &FakeCol, r: &mut Rng, i: u64, fk: Option<&[P]>, next: u64, kind: Kind, now: chrono::NaiveDateTime) -> P {
    static CHAR_LEN: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"char.*\((\d+)\)").unwrap());
    static INT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^((big|small|tiny|medium)?int.*|int[248]|integer|.*serial)$").unwrap());
    let name = col.name.to_lowercase();
    let ty = col.ty.to_lowercase();
    if let Some(values) = fk {
        return if values.is_empty() { P::Null } else { values[r.below(values.len() as u64) as usize].clone() };
    }
    if next > 0 {
        return P::Text((next + i).to_string());
    }
    if col.nullable && !col.pk && r.below(10) == 0 {
        return P::Null;
    }
    let max: usize = CHAR_LEN.captures(&ty).and_then(|c| c[1].parse().ok()).unwrap_or(0);
    if ty.starts_with("bool") || ty.starts_with("bit") || ty == "tinyint(1)" {
        let b = r.below(2) == 1;
        return P::Text(if kind == Kind::Pg && !ty.starts_with("bit") { b.to_string() } else { u8::from(b).to_string() });
    }
    if INT.is_match(&ty) {
        if name.contains("age") {
            return P::Text((18 + r.below(63)).to_string());
        }
        if has(&name, &["year", "annee"]) {
            return P::Text((1990 + r.below(37)).to_string());
        }
        let small = ty.starts_with("small") || ty.starts_with("tiny") || ty == "int2";
        return P::Text((1 + r.below(if small { 100 } else { 1000 })).to_string());
    }
    if ["numeric", "decimal", "number", "money", "float", "double", "real"].iter().any(|p| ty.starts_with(p)) {
        let n = r.below(100_000);
        return P::Text(format!("{}.{:02}", n / 100, n % 100));
    }
    let day = chrono::Duration::days(1);
    if ty == "date" {
        return P::Text((now - day * r.below(1095) as i32).format("%Y-%m-%d").to_string());
    }
    if ty.starts_with("timestamp") || ty.starts_with("datetime") {
        return P::Text((now - chrono::Duration::seconds(r.below(1095 * 86_400) as i64)).format("%Y-%m-%d %H:%M:%S").to_string());
    }
    if ty.starts_with("time") {
        let s = r.below(86_400);
        return P::Text(format!("{:02}:{:02}:{:02}", s / 3600, s / 60 % 60, s % 60));
    }
    if ty == "uuid" {
        let mut b: Vec<u8> = (0..16).map(|_| r.next() as u8).collect();
        b[6] = b[6] & 0x0f | 0x40;
        b[8] = b[8] & 0x3f | 0x80;
        let h = crate::db::hex(&b);
        return P::Text(format!("{}-{}-{}-{}-{}", &h[..8], &h[8..12], &h[12..16], &h[16..20], &h[20..]));
    }
    if ty.starts_with("json") {
        return P::Text(format!("{{\"n\": {i}}}"));
    }
    if ty == "bytea" || ty.contains("blob") || ty.contains("binary") {
        return P::Bin((0..16).map(|_| r.next() as u8).collect());
    }
    let first = r.pick(&FIRST);
    let last = r.pick(&LAST);
    let mut v = if name.contains("mail") {
        format!("{}@example.com", plain_ascii(&format!("{first}.{last}{i}")).to_lowercase())
    } else if has(&name, &["first", "prenom"]) {
        first.to_string()
    } else if has(&name, &["last", "surname"]) {
        last.to_string()
    } else if has(&name, &["name", "nom"]) {
        format!("{first} {last}")
    } else if has(&name, &["city", "ville"]) {
        r.pick(&CITY).to_string()
    } else if has(&name, &["phone", "tel", "mobile"]) {
        format!("+33 6 {:02} {:02} {:02} {:02}", r.below(100), r.below(100), r.below(100), r.below(100))
    } else if has(&name, &["url", "site", "link"]) {
        format!("https://example.com/{i}")
    } else if has(&name, &["zip", "postal"]) {
        format!("{:05}", 1000 + r.below(94_000))
    } else if has(&name, &["address", "adresse", "street", "rue"]) {
        format!("{} rue {}", 1 + r.below(120), r.pick(&LAST))
    } else if has(&name, &["code", "ref", "sku"]) {
        (0..8).map(|_| b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[r.below(36) as usize] as char).collect()
    } else if has(&name, &["desc", "comment", "note", "body", "content", "text"]) {
        (0..10).map(|_| r.pick(&WORDS)).collect::<Vec<_>>().join(" ") + "."
    } else {
        format!("{} {} {i}", r.pick(&WORDS), r.pick(&WORDS))
    };
    if col.pk {
        let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_nanos() as u64);
        v = format!("{}{i}", base36(nanos % 1_000_000));
    }
    if max > 0 && v.chars().count() > max {
        v = v.chars().take(max).collect();
    }
    P::Text(v)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn map_types() {
        assert_eq!(map_type("int4", Kind::My, false), "int");
        assert_eq!(map_type("jsonb", Kind::Pg, true), "jsonb");
        assert_eq!(map_type("text", Kind::My, false), "longtext");
        assert_eq!(map_type("numeric(10,2)", Kind::My, false), "decimal(10,2)");
        assert_eq!(map_type("decimal(10,2) unsigned", Kind::Pg, false), "decimal(10,2)");
        assert_eq!(map_type("character varying(80)", Kind::My, false), "varchar(80)");
        assert_eq!(map_type("timestamp(3) with time zone", Kind::My, false), "datetime");
        assert_eq!(map_type("tinyint(1)", Kind::Pg, false), "smallint");
        assert_eq!(map_type("boolean", Kind::My, false), "tinyint(1)");
        assert_eq!(map_type("longblob", Kind::Pg, false), "bytea");
    }

    #[test]
    fn fake_email_fits() {
        let col = FakeCol { name: "email", ty: "varchar(40)", nullable: false, pk: false };
        let now = chrono::NaiveDate::from_ymd_opt(2026, 1, 1).unwrap().and_hms_opt(0, 0, 0).unwrap();
        let P::Text(v) = fake(&col, &mut Rng::new(1), 3, None, 0, Kind::Pg, now) else { panic!() };
        assert!(v.len() <= 40 && Regex::new(r"^[a-z.]+3@example\.com$").unwrap().is_match(&v), "{v}");
        let date = FakeCol { name: "born", ty: "date", nullable: false, pk: false };
        let P::Text(d) = fake(&date, &mut Rng::new(2), 0, None, 0, Kind::Pg, now) else { panic!() };
        assert!(Regex::new(r"^20(2[3-6])-\d\d-\d\d$").unwrap().is_match(&d), "{d}");
        let flag = FakeCol { name: "active", ty: "tinyint(1)", nullable: false, pk: false };
        assert!(matches!(fake(&flag, &mut Rng::new(3), 0, None, 0, Kind::My, now), P::Text(s) if s == "0" || s == "1"));
        assert_eq!(fake(&date, &mut Rng::new(2), 4, None, 10, Kind::Pg, now), P::Text("14".into()));
    }

    #[test]
    fn pictures() {
        assert_eq!(mime(&[0x89, b'P', b'N', b'G', 13, 10, 26, 10]), Some("image/png"));
        assert!(mime(b"GIF89a").is_some() && mime(b"hello world!").is_none());
    }

    #[test]
    fn error_positions() {
        assert_eq!(near("You have an error in your SQL syntax; check the manual for the right syntax to use near 'form t where a = 1' at line 1", "select * form t where a = 1"), Some(9));
        assert_eq!(near("near '' at line 1", "select * from"), Some(13));
        assert_eq!(near("no such table: x", "select * from x"), None);
        assert_eq!(near("syntax to use near 'form t' at line 1", "select 'é' form t"), Some(11));
        assert_eq!(named("Table 'shop.customerz' doesn't exist", "delete from customerz"), Some(12));
        assert_eq!(named("Unknown column 'nope' in 'field list'", "select NOPE from t"), Some(7));
    }

    #[test]
    fn csv() {
        assert_eq!(parse_csv("a;b\r\n\"x;\"\"y\";\n\n2;3", ';'), [vec!["a", "b"], vec!["x;\"y", ""], vec!["2", "3"]]);
        assert_eq!(parse_csv("a,b\n\"multi\nline\",1", ',')[1][0], "multi\nline");
        assert!(separator("a;b;c\n1,2") == ';' && separator("a\tb") == '\t' && separator("a") == ',');
        assert!(csv_field(Some("a\"b"), ',') == "\"a\"\"b\"" && csv_field(Some("plain"), ';') == "plain");
    }

    #[test]
    fn literals() {
        assert_eq!(sql_value(Some("it's \\"), false, Kind::My), "'it''s \\\\'");
        assert_eq!(sql_value(Some("it's \\"), false, Kind::Pg), "'it''s \\'");
        assert_eq!(binary("0xdead", Kind::Pg), "'\\xdead'");
        assert_eq!(binary("0xdead", Kind::My), "0xdead");
        assert!(numeric("int4") && numeric("DECIMAL") && numeric("double precision") && !numeric("interval") && !numeric("varchar"));
    }
}
