import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.MessageDigest;
import java.sql.*;
import java.util.*;
import java.util.regex.*;

public class Engine {
    static final Map<String, String> PINNED = Map.of(
        "postgresql-42.7.14.jar", "73914527305a40cce504b0d3d90b23caf565136912d607ae8ae7c5895512332c",
        "mariadb-java-client-4.0.0.jar", "bb1211dac59ef4c54b7a8ad4755a913d36d2e81b34ca1d4cb9ffa9d5633df01f",
        "sqlite-jdbc-3.54.1.0.jar", "f8dce420a6016278497f4f0560f65602b9db858de141b541cf91a4644ebe4639",
        "mssql-jdbc-13.6.2.jre11.jar", "5fbc0a70fe4d1d563d431a41b23f493d68807571f0bb49db0bb1737e83e9161f",
        "ojdbc11-23.26.3.0.0.jar", "764cc3f88454d1be117e155d01ed617467b984c9c68f13090dd6083799d2bb8c");
    static final Map<String, String[]> DRIVERS = Map.of(
        "postgresql", new String[] {"postgresql-42.7.14.jar", "org.postgresql.Driver"},
        "mysql", new String[] {"mariadb-java-client-4.0.0.jar", "org.mariadb.jdbc.Driver"},
        "sqlite", new String[] {"sqlite-jdbc-3.54.1.0.jar", "org.sqlite.JDBC"},
        "sqlserver", new String[] {"mssql-jdbc-13.6.2.jre11.jar", "com.microsoft.sqlserver.jdbc.SQLServerDriver"},
        "oracle", new String[] {"ojdbc11-23.26.3.0.0.jar", "oracle.jdbc.OracleDriver"});
    static final Map<String, Integer> PORTS = Map.of("postgresql", 5432, "mysql", 3306, "sqlserver", 1433, "oracle", 1521);
    static String TYPE = "";
    // Oracle and SQL Server have no read-only session the server enforces: a read runs in a transaction that is rolled back.
    static boolean GUARD;
    static final int MAX_ROWS = 1000;
    static final int MAX_TEXT = 2000;
    // Squadron stops `java` after 120 s: stop at 105 s so that an answer still goes out.
    static final long DEADLINE = System.currentTimeMillis() + 105_000;

    static int left() {
        return (int) Math.max(1, (DEADLINE - System.currentTimeMillis()) / 1000);
    }

    static boolean late() {
        return DEADLINE - System.currentTimeMillis() < 3000;
    }

    public static void main(String[] args) {
        Object out;
        try {
            if (args.length > 0 && args[0].equals("--self-test")) {
                selfTest();
                out = Map.of("ok", true);
            } else {
                Path data = Paths.get(args[0]);
                Object req = Json.parse(new String(System.in.readAllBytes(), StandardCharsets.UTF_8));
                out = handle(data, asMap(req));
            }
        } catch (Throwable e) {
            out = Map.of("ok", false, "error", message(e));
        }
        System.out.print(Json.write(out));
        System.out.flush();
        // Drivers may leave threads behind (timers, cleaners): the answer is out, stop now.
        System.exit(0);
    }

    static boolean EN;

    static String t(String fr, String en) {
        return EN ? en : fr;
    }

    static String message(Throwable e) {
        Throwable root = e;
        while (root.getCause() != null && root.getMessage() == null) root = root.getCause();
        String m = root.getMessage() == null ? root.getClass().getSimpleName() : root.getMessage();
        if (root instanceof SQLException s && s.getSQLState() != null && !m.contains(s.getSQLState())) m += " [" + s.getSQLState() + "]";
        return m;
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> asMap(Object o) {
        return o instanceof Map ? (Map<String, Object>) o : new LinkedHashMap<>();
    }

    @SuppressWarnings("unchecked")
    static List<Object> asList(Object o) {
        return o instanceof List ? (List<Object>) o : new ArrayList<>();
    }

    static boolean yes(Map<String, Object> m, String k) {
        return Boolean.TRUE.equals(m.get(k));
    }

    static String str(Map<String, Object> m, String k) {
        Object v = m.get(k);
        return v == null ? "" : v.toString().trim();
    }

    static int num(Map<String, Object> m, String k, int dflt) {
        Object v = m.get(k);
        if (v instanceof Number n) return n.intValue();
        try { return Integer.parseInt(str(m, k)); } catch (NumberFormatException e) { return dflt; }
    }

    static Map<String, Object> ok() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("ok", true);
        return m;
    }

    static Object handle(Path data, Map<String, Object> req) throws Exception {
        String action = str(req, "action");
        EN = "en".equals(str(req, "lang"));
        Map<String, Object> conn = asMap(req.get("conn"));
        switch (action) {
            case "version": {
                Map<String, Object> r = ok();
                r.put("version", 1);
                return r;
            }
            case "password": {
                Object pw = req.get("password");
                savePassword(data, conn, pw == null ? null : pw.toString());
                return ok();
            }
            default:
        }
        List<Process> tunnels = new ArrayList<>();
        // MariaDB refuses to prepare a write in a read-only session; a prepared statement is never run.
        boolean write = Boolean.TRUE.equals(req.get("write")) || action.equals("check") && str(conn, "type").equals("mysql");
        Object override = req.get("password");
        long start = System.nanoTime();
        TYPE = str(conn, "type");
        GUARD = !write && (TYPE.equals("oracle") || TYPE.equals("sqlserver"));
        try (Connection c = open(data, conn, write, action.equals("check"), override == null ? null : override.toString(), tunnels); Closeable undo = () -> {
            try {
                if (GUARD) c.rollback();
            } catch (SQLException e) {
                // Closing ends the transaction anyway.
            }
        }) {
            String type = TYPE;
            String schema = str(req, "schema");
            Map<String, Object> r = switch (action) {
                case "test" -> test(c);
                case "tree" -> tree(c, type);
                case "tables" -> tables(c, type, schema);
                case "columns" -> columns(c, type, schema, str(req, "table"));
                case "rows" -> rows(c, type, req);
                case "script" -> script(c, asList(req.get("statements")), yes(req, "transaction"));
                case "edit" -> edit(c, type, schema, str(req, "table"), asList(req.get("changes")));
                case "ddl" -> ddl(c, type, schema, str(req, "name"), str(req, "kind"), str(req, "sig"));
                case "schema" -> schemaInfo(c, type, schema);
                case "export" -> export(c, type, req);
                case "import" -> importCsv(c, type, req);
                case "check" -> checkSql(c, type, asList(req.get("statements")));
                case "dump" -> dump(c, type, req, conn, override == null ? readPassword(data, conn) : override.toString());
                case "dashboard" -> dashboard(c, type);
                case "transfer" -> transfer(c, type, req, data, tunnels);
                case "generate" -> generate(c, type, req);
                default -> throw new IllegalArgumentException(t("Action inconnue : ", "Unknown action: ") + action);
            };
            r.put("ms", (System.nanoTime() - start) / 1_000_000);
            return r;
        } finally {
            for (Process p : tunnels) p.destroyForcibly();
        }
    }


    static String sha256(Path file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = Files.newInputStream(file)) {
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0; ) md.update(buf, 0, n);
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    static Driver driver(Path data, String type) throws Exception {
        String[] d = DRIVERS.get(type);
        if (d == null) throw new IllegalArgumentException(t("Type de base inconnu : ", "Unknown database type: ") + type);
        Path jar = data.resolve("drivers").resolve(d[0]);
        // The extension downloads the jar, then asks again.
        if (!Files.exists(jar)) throw new IllegalStateException("missing-driver:" + d[0]);
        if (!sha256(jar).equals(PINNED.get(d[0]))) {
            Files.delete(jar);
            throw new IllegalStateException("missing-driver:" + d[0]);
        }
        ClassLoader loader = new URLClassLoader(new URL[] {jar.toUri().toURL()}, Engine.class.getClassLoader());
        return (Driver) Class.forName(d[1], true, loader).getDeclaredConstructor().newInstance();
    }


    static int freePort() throws IOException {
        try (ServerSocket s = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            return s.getLocalPort();
        }
    }

    static String home(String path) {
        return path.startsWith("~/") ? System.getProperty("user.home") + path.substring(1) : path;
    }

    static Process tunnel(Path data, Map<String, Object> ssh, String dbHost, int dbPort, int local) throws Exception {
        // ~/.ssh/known_hosts is only read; a new server's key goes to the extension's own file, a changed key is refused.
        String known = data.resolve("known_hosts") + " " + System.getProperty("user.home") + "/.ssh/known_hosts";
        List<String> cmd = new ArrayList<>(List.of("ssh", "-N", "-o", "BatchMode=yes", "-o", "ExitOnForwardFailure=yes",
            "-o", "ConnectTimeout=15", "-o", "StrictHostKeyChecking=accept-new", "-o", "UserKnownHostsFile=" + known,
            "-L", "127.0.0.1:" + local + ":" + dbHost + ":" + dbPort));
        if (!str(ssh, "port").isEmpty()) cmd.addAll(List.of("-p", str(ssh, "port")));
        if (!str(ssh, "key").isEmpty()) cmd.addAll(List.of("-i", home(str(ssh, "key"))));
        cmd.add(str(ssh, "user").isEmpty() ? str(ssh, "host") : str(ssh, "user") + "@" + str(ssh, "host"));
        return forward(cmd, local, "SSH");
    }

    static Process kube(Map<String, Object> k8s, int dbPort, int local) throws Exception {
        List<String> cmd = new ArrayList<>(List.of("kubectl"));
        if (!str(k8s, "context").isEmpty()) cmd.add("--context=" + str(k8s, "context"));
        if (!str(k8s, "namespace").isEmpty()) cmd.add("--namespace=" + str(k8s, "namespace"));
        cmd.addAll(List.of("port-forward", "--address=127.0.0.1", str(k8s, "resource"), local + ":" + (str(k8s, "port").isEmpty() ? dbPort : str(k8s, "port"))));
        return forward(cmd, local, "Kubernetes");
    }

    static Process forward(List<String> cmd, int local, String what) throws Exception {
        Process p;
        try {
            p = new ProcessBuilder(cmd).redirectErrorStream(true).redirectInput(ProcessBuilder.Redirect.from(new File("/dev/null"))).start();
        } catch (IOException e) {
            throw new IllegalStateException(t(cmd.get(0) + " introuvable : installez-le ou ajoutez-le au PATH de Squadron.", cmd.get(0) + " not found: install it or add it to Squadron’s PATH."));
        }
        long end = System.currentTimeMillis() + 20_000;
        while (System.currentTimeMillis() < end) {
            if (!p.isAlive()) {
                String said = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
                throw new IllegalStateException(what + t(" : ", ": ") + (said.isEmpty() ? t("la connexion a échoué (code ", "the connection failed (code ") + p.exitValue() + ")." : said));
            }
            try (Socket s = new Socket()) {
                s.connect(new InetSocketAddress("127.0.0.1", local), 300);
                return p;
            } catch (IOException e) {
                Thread.sleep(150);
            }
        }
        p.destroyForcibly();
        throw new IllegalStateException(what + t(" : le tunnel ne s’est pas ouvert en 20 s.", ": the tunnel did not open within 20 s."));
    }

    static Connection open(Path data, Map<String, Object> conn, boolean write, boolean prepare, String password, List<Process> tunnels) throws Exception {
        String type = str(conn, "type");
        Driver driver = driver(data, type);
        Properties p = new Properties();
        String url;
        if (type.equals("sqlite")) {
            url = "jdbc:sqlite:" + home(str(conn, "file"));
            if (!write) p.setProperty("open_mode", "1"); // SQLITE_OPEN_READONLY
        } else {
            String host = str(conn, "host").isEmpty() ? "127.0.0.1" : str(conn, "host");
            int port = num(conn, "port", PORTS.getOrDefault(type, 0));
            Map<String, Object> ssh = asMap(conn.get("ssh"));
            if (!str(ssh, "host").isEmpty()) {
                int local = freePort();
                tunnels.add(tunnel(data, ssh, host, port, local));
                host = "127.0.0.1";
                port = local;
            }
            Map<String, Object> k8s = asMap(conn.get("k8s"));
            if (!str(k8s, "resource").isEmpty()) {
                int local = freePort();
                tunnels.add(kube(k8s, port, local));
                host = "127.0.0.1";
                port = local;
            }
            conn.put("_host", host);
            conn.put("_port", port);
            String db = str(conn, "database");
            String params = str(conn, "params").replaceFirst("^[?;]", "");
            url = switch (type) {
                case "oracle" -> "jdbc:oracle:thin:@//" + host + ":" + port + "/" + db;
                case "sqlserver" -> "jdbc:sqlserver://" + host + ":" + port + ";databaseName=" + db + (params.isEmpty() ? "" : ";" + params.replace('&', ';'));
                default -> (type.equals("postgresql") ? "jdbc:postgresql://" : "jdbc:mariadb://") + host + ":" + port + "/" + db + (params.isEmpty() ? "" : "?" + params);
            };
            if (type.equals("oracle")) for (String kv : params.split("[&;]")) if (kv.contains("=")) p.setProperty(kv.substring(0, kv.indexOf('=')), kv.substring(kv.indexOf('=') + 1));
            p.setProperty("user", str(conn, "user"));
            String pw = password != null ? password : readPassword(data, conn);
            if (pw != null) p.setProperty("password", pw);
            if (type.equals("postgresql")) {
                p.setProperty("connectTimeout", "15");
                p.setProperty("ApplicationName", "Squadron");
                // Without it, read-only is only kept inside explicit transactions.
                p.setProperty("readOnlyMode", "always");
                // Edited and imported values are text: the server casts them to the column's type.
                p.setProperty("stringtype", "unspecified");
            } else if (type.equals("oracle")) {
                p.setProperty("oracle.net.CONNECT_TIMEOUT", "15000");
            } else if (type.equals("sqlserver")) {
                p.setProperty("loginTimeout", "15");
                p.setProperty("applicationName", "Squadron");
            } else {
                p.setProperty("connectTimeout", "15000");
                // TINYINT(1) as 0/1, not true/false, so that an edited value goes back as it came.
                p.setProperty("tinyInt1isBit", "false");
                if (prepare) p.setProperty("useServerPrepStmts", "true");
            }
        }
        Connection c = driver.connect(url, p);
        if (c == null) throw new IllegalStateException(t("Le pilote refuse l’adresse ", "The driver refuses the address ") + url);
        if (!type.equals("sqlite")) {
            c.setReadOnly(!write);
            if (GUARD) {
                c.setAutoCommit(false);
                if (type.equals("oracle")) try (Statement st = c.createStatement()) { st.execute("SET TRANSACTION READ ONLY"); }
            }
            if (!write && type.equals("mysql")) {
                try (Statement st = c.createStatement()) { st.execute("SET SESSION TRANSACTION READ ONLY"); }
            }
        }
        return c;
    }


    static String esc(String s) {
        return s.replace("\\", "\\\\").replace(":", "\\:");
    }

    // Through SSH the host is `user@ssh-host/db-host`, so that two servers never share a password line.
    static List<String> keyOf(Map<String, Object> conn) {
        Map<String, Object> ssh = asMap(conn.get("ssh"));
        String host = str(conn, "host").isEmpty() ? "127.0.0.1" : str(conn, "host");
        if (!str(ssh, "host").isEmpty()) host = (str(ssh, "user").isEmpty() ? "" : str(ssh, "user") + "@") + str(ssh, "host") + "/" + host;
        String port = str(conn, "port").isEmpty() ? String.valueOf(PORTS.getOrDefault(str(conn, "type"), 0)) : str(conn, "port");
        Map<String, Object> k8s = asMap(conn.get("k8s"));
        if (!str(k8s, "resource").isEmpty()) {
            host = "k8s/" + str(k8s, "context") + "/" + str(k8s, "namespace") + "/" + str(k8s, "resource");
            if (!str(k8s, "port").isEmpty()) port = str(k8s, "port");
        }
        return List.of(host, port, str(conn, "database"), str(conn, "user"));
    }

    static List<String> fields(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '\\' && i + 1 < line.length()) cur.append(line.charAt(++i));
            else if (ch == ':' && out.size() < 4) { out.add(cur.toString()); cur.setLength(0); }
            else cur.append(ch);
        }
        out.add(cur.toString());
        return out;
    }

    static boolean matches(List<String> f, List<String> key) {
        if (f.size() != 5) return false;
        for (int i = 0; i < 4; i++) if (!f.get(i).equals("*") && !f.get(i).equals(key.get(i))) return false;
        return true;
    }

    static String readPassword(Path data, Map<String, Object> conn) throws IOException {
        Path file = data.resolve("pgpass");
        if (!Files.exists(file)) return null;
        List<String> key = keyOf(conn);
        for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
            if (line.isBlank() || line.startsWith("#")) continue;
            List<String> f = fields(line);
            if (matches(f, key)) return f.get(4);
        }
        return null;
    }

    static void savePassword(Path data, Map<String, Object> conn, String password) throws IOException {
        Path file = data.resolve("pgpass");
        List<String> key = keyOf(conn);
        List<String> kept = new ArrayList<>();
        if (Files.exists(file)) {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                List<String> f = fields(line);
                boolean same = f.size() == 5 && f.subList(0, 4).equals(key);
                if (!same && !line.isBlank()) kept.add(line);
            }
        }
        if (password != null) kept.add(String.join(":", key.stream().map(Engine::esc).toList()) + ":" + esc(password));
        Files.createDirectories(data);
        if (!Files.exists(file)) Files.createFile(file, PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")));
        Files.setPosixFilePermissions(file, PosixFilePermissions.fromString("rw-------"));
        Files.write(file, kept, StandardCharsets.UTF_8);
    }


    static Map<String, Object> test(Connection c) throws SQLException {
        DatabaseMetaData md = c.getMetaData();
        Map<String, Object> r = ok();
        r.put("server", md.getDatabaseProductName() + " " + md.getDatabaseProductVersion());
        return r;
    }

    static final String[] TYPES = {"TABLE", "VIEW", "MATERIALIZED VIEW", "FOREIGN TABLE", "PARTITIONED TABLE"};
    static final Set<String> HIDDEN = Set.of("pg_catalog", "information_schema", "pg_toast", "mysql", "performance_schema", "sys");

    static Set<String> ORACLE_USERS;
    static final Set<String> MSSQL_HIDDEN = Set.of("sys", "INFORMATION_SCHEMA", "guest", "db_owner", "db_accessadmin", "db_securityadmin", "db_ddladmin",
        "db_backupoperator", "db_datareader", "db_datawriter", "db_denydatareader", "db_denydatawriter");

    static void oracleUsers(Connection c) throws SQLException {
        if (TYPE.equals("oracle") && ORACLE_USERS == null) ORACLE_USERS = new HashSet<>(column(c, "SELECT username FROM all_users WHERE oracle_maintained = 'N'"));
    }

    static boolean hidden(String schema) {
        if (schema != null && ORACLE_USERS != null) return !ORACLE_USERS.contains(schema);
        if (schema != null && TYPE.equals("sqlserver") && MSSQL_HIDDEN.contains(schema)) return true;
        return schema == null || HIDDEN.contains(schema) || schema.startsWith("pg_temp_") || schema.startsWith("pg_toast_temp_");
    }

    static List<Object> tableList(ResultSet rs) throws SQLException {
        List<Object> out = new ArrayList<>();
        try (rs) {
            while (rs.next()) {
                Map<String, Object> t = new LinkedHashMap<>();
                t.put("name", rs.getString("TABLE_NAME"));
                t.put("type", rs.getString("TABLE_TYPE"));
                out.add(t);
            }
        }
        return out;
    }

    // MySQL calls a database a catalog; the others have schemas.
    static boolean catalogs(String type) {
        return type.equals("mysql");
    }

    static Map<String, List<Object>> routines(Connection c, String type, String schema) {
        Map<String, List<Object>> by = new HashMap<>();
        try {
            oracleUsers(c);
        } catch (SQLException e) {
            return by;
        }
        String sql = switch (type) {
            case "postgresql" -> "SELECT n.nspname, p.proname, CASE p.prokind WHEN 'p' THEN 'procedure' ELSE 'function' END, oidvectortypes(p.proargtypes)"
                + " FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE p.prokind IN ('f', 'p')"
                + " AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')"
                + (schema == null ? "" : " AND n.nspname = ?") + " ORDER BY 2, 4";
            case "mysql" -> "SELECT ROUTINE_SCHEMA, ROUTINE_NAME, LOWER(ROUTINE_TYPE), '' FROM information_schema.ROUTINES"
                + (schema == null ? "" : " WHERE ROUTINE_SCHEMA = ?") + " ORDER BY 2";
            case "sqlserver" -> "SELECT ROUTINE_SCHEMA, ROUTINE_NAME, LOWER(ROUTINE_TYPE), '' FROM INFORMATION_SCHEMA.ROUTINES"
                + (schema == null ? "" : " WHERE ROUTINE_SCHEMA = ?") + " ORDER BY 2";
            case "oracle" -> "SELECT owner, object_name, LOWER(object_type), '' FROM all_objects WHERE object_type IN ('FUNCTION', 'PROCEDURE')"
                + (schema == null ? "" : " AND owner = ?") + " ORDER BY 2";
            default -> null;
        };
        if (sql == null) return by;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            if (schema != null) ps.setString(1, schema);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (hidden(rs.getString(1))) continue;
                    Map<String, Object> f = new LinkedHashMap<>();
                    f.put("name", rs.getString(2));
                    f.put("kind", rs.getString(3));
                    f.put("sig", rs.getString(4));
                    by.computeIfAbsent(rs.getString(1), k -> new ArrayList<>()).add(f);
                }
            }
        } catch (SQLException e) {
            // No routines shown: an old server, or no right to read them.
        }
        return by;
    }

    static Map<String, Object> schemaNode(String name, List<Object> tables, List<Object> routines) {
        Map<String, Object> s = new LinkedHashMap<>();
        s.put("name", name);
        s.put("tables", tables);
        s.put("routines", routines);
        return s;
    }

    static Map<String, Object> tree(Connection c, String type) throws SQLException {
        oracleUsers(c);
        DatabaseMetaData md = c.getMetaData();
        List<Object> schemas = new ArrayList<>();
        if (type.equals("sqlite")) {
            schemas.add(schemaNode("main", tableList(md.getTables(null, null, "%", new String[] {"TABLE", "VIEW"})), List.of()));
        } else if (catalogs(type)) {
            String current = c.getCatalog();
            try (ResultSet rs = md.getCatalogs()) {
                while (rs.next()) {
                    String name = rs.getString(1);
                    if (hidden(name)) continue;
                    boolean here = name.equals(current);
                    schemas.add(schemaNode(name, here ? tableList(md.getTables(name, null, "%", TYPES)) : null,
                        here ? routines(c, type, name).getOrDefault(name, List.of()) : null));
                }
            }
        } else {
            Map<String, List<Object>> by = new TreeMap<>();
            try (ResultSet rs = md.getSchemas()) {
                while (rs.next()) if (!hidden(rs.getString("TABLE_SCHEM"))) by.put(rs.getString("TABLE_SCHEM"), new ArrayList<>());
            }
            try (ResultSet rs = md.getTables(c.getCatalog(), null, "%", TYPES)) {
                while (rs.next()) {
                    String s = rs.getString("TABLE_SCHEM");
                    if (hidden(s)) continue;
                    Map<String, Object> t = new LinkedHashMap<>();
                    t.put("name", rs.getString("TABLE_NAME"));
                    t.put("type", rs.getString("TABLE_TYPE"));
                    by.computeIfAbsent(s, k -> new ArrayList<>()).add(t);
                }
            }
            Map<String, List<Object>> fns = routines(c, type, null);
            for (var e : by.entrySet()) schemas.add(schemaNode(e.getKey(), e.getValue(), fns.getOrDefault(e.getKey(), List.of())));
        }
        Map<String, Object> r = ok();
        r.put("schemas", schemas);
        return r;
    }

    static Map<String, Object> tables(Connection c, String type, String schema) throws SQLException {
        DatabaseMetaData md = c.getMetaData();
        Map<String, Object> r = ok();
        r.put("tables", catalogs(type) ? tableList(md.getTables(schema, null, "%", TYPES)) : tableList(md.getTables(c.getCatalog(), schema, "%", TYPES)));
        r.put("routines", routines(c, type, schema).getOrDefault(schema, List.of()));
        return r;
    }

    static String[] where(Connection c, String type, String schema) throws SQLException {
        if (catalogs(type)) return new String[] {schema, null};
        if (type.equals("sqlite")) return new String[] {null, null};
        return new String[] {c.getCatalog(), schema};
    }

    static Map<String, Object> columns(Connection c, String type, String schema, String table) throws SQLException {
        DatabaseMetaData md = c.getMetaData();
        String[] w = where(c, type, schema);
        String cat = w[0], sch = w[1];
        Set<String> pk = new HashSet<>();
        try (ResultSet rs = md.getPrimaryKeys(cat, sch, table)) {
            while (rs.next()) pk.add(rs.getString("COLUMN_NAME"));
        }
        List<Object> cols = new ArrayList<>();
        try (ResultSet rs = md.getColumns(cat, sch, table, "%")) {
            while (rs.next()) {
                Map<String, Object> col = new LinkedHashMap<>();
                String name = rs.getString("COLUMN_NAME");
                String t = rs.getString("TYPE_NAME");
                int size = rs.getInt("COLUMN_SIZE");
                if (!rs.wasNull() && size > 0 && size < 100_000 && t != null && t.matches("(?i).*(char|binary|numeric|decimal).*") && !t.contains("(")) {
                    int digits = rs.getInt("DECIMAL_DIGITS");
                    t += "(" + size + (t.matches("(?i).*(numeric|decimal).*") && digits > 0 ? "," + digits : "") + ")";
                }
                col.put("name", name);
                col.put("type", t);
                col.put("nullable", "YES".equals(rs.getString("IS_NULLABLE")));
                col.put("default", rs.getString("COLUMN_DEF"));
                col.put("auto", "YES".equals(rs.getString("IS_AUTOINCREMENT")));
                try {
                    col.put("generated", "YES".equals(rs.getString("IS_GENERATEDCOLUMN")));
                } catch (SQLException e) {
                    col.put("generated", false);
                }
                col.put("pk", pk.contains(name));
                col.put("comment", rs.getString("REMARKS"));
                cols.add(col);
            }
        }
        Map<String, Map<String, Object>> idx = new LinkedHashMap<>();
        try (ResultSet rs = md.getIndexInfo(cat, sch, table, false, true)) {
            while (rs.next()) {
                String name = rs.getString("INDEX_NAME");
                if (name == null || rs.getShort("TYPE") == DatabaseMetaData.tableIndexStatistic) continue;
                Map<String, Object> i = idx.computeIfAbsent(name, k -> new LinkedHashMap<>(Map.of("name", k, "columns", new ArrayList<>())));
                i.put("unique", !rs.getBoolean("NON_UNIQUE"));
                asList(i.get("columns")).add(rs.getString("COLUMN_NAME"));
            }
        } catch (SQLException e) {
            // Some views have no index information.
        }
        Map<String, Object> r = ok();
        r.put("columns", cols);
        r.put("indexes", new ArrayList<>(idx.values()));
        r.put("foreignKeys", keys(md, type, schema, cat, sch, table, true));
        r.put("referencedBy", keys(md, type, schema, cat, sch, table, false));
        return r;
    }

    static List<Object> keys(DatabaseMetaData md, String type, String schema, String cat, String sch, String table, boolean imported) {
        List<Object> out = new ArrayList<>();
        try (ResultSet rs = imported ? md.getImportedKeys(cat, sch, table) : md.getExportedKeys(cat, sch, table)) {
            while (rs.next()) {
                Map<String, Object> k = new LinkedHashMap<>();
                k.put("name", rs.getString("FK_NAME"));
                k.put("table", rs.getString("FKTABLE_NAME"));
                k.put("column", rs.getString("FKCOLUMN_NAME"));
                String refSchema = catalogs(type) ? rs.getString("PKTABLE_CAT") : rs.getString("PKTABLE_SCHEM");
                String fkSchema = catalogs(type) ? rs.getString("FKTABLE_CAT") : rs.getString("FKTABLE_SCHEM");
                k.put("schema", type.equals("sqlite") || fkSchema == null ? schema : fkSchema);
                k.put("refSchema", type.equals("sqlite") || refSchema == null ? schema : refSchema);
                k.put("refTable", rs.getString("PKTABLE_NAME"));
                k.put("refColumn", rs.getString("PKCOLUMN_NAME"));
                out.add(k);
            }
        } catch (SQLException e) {
            // Views have no keys.
        }
        return out;
    }

    static String quote(Connection c, String name) throws SQLException {
        String q = c.getMetaData().getIdentifierQuoteString();
        if (q == null || q.isBlank()) q = "\"";
        return q + name.replace(q, q + q) + q;
    }

    static String table(Connection c, String type, String schema, String table) throws SQLException {
        if (table.isEmpty()) throw new IllegalArgumentException(t("Aucune table.", "No table."));
        return type.equals("sqlite") || schema.isEmpty() ? quote(c, table) : quote(c, schema) + "." + quote(c, table);
    }

    // The filter is the user's own SQL, run like the console's on a read-only connection.
    static String from(Connection c, String type, Map<String, Object> req) throws SQLException {
        String sql = " FROM " + table(c, type, str(req, "schema"), str(req, "table"));
        return str(req, "where").isEmpty() ? sql : sql + " WHERE " + str(req, "where");
    }

    static String orderBy(Connection c, Map<String, Object> req) throws SQLException {
        if (!str(req, "orderBy").isBlank()) return " ORDER BY " + str(req, "orderBy");
        List<String> parts = new ArrayList<>();
        for (Object o : asList(req.get("order"))) {
            Map<String, Object> m = asMap(o);
            parts.add(quote(c, str(m, "column")) + (yes(m, "desc") ? " DESC" : ""));
        }
        return parts.isEmpty() ? "" : " ORDER BY " + String.join(", ", parts);
    }

    static String page(String type, String sql, boolean ordered, int limit, int offset) {
        return switch (type) {
            case "oracle" -> sql + " OFFSET " + offset + " ROWS FETCH NEXT " + limit + " ROWS ONLY";
            case "sqlserver" -> sql + (ordered ? "" : " ORDER BY (SELECT NULL)") + " OFFSET " + offset + " ROWS FETCH NEXT " + limit + " ROWS ONLY";
            default -> sql + " LIMIT " + limit + " OFFSET " + offset;
        };
    }

    static Map<String, Object> rows(Connection c, String type, Map<String, Object> req) throws SQLException {
        int limit = Math.max(1, Math.min(num(req, "limit", 200), MAX_ROWS));
        String sql = "SELECT *" + from(c, type, req) + orderBy(c, req);
        Map<String, Object> r = ok();
        try (Statement st = c.createStatement()) {
            st.setQueryTimeout(left());
            // One row more than the page tells whether a next page exists.
            try (ResultSet rs = st.executeQuery(page(type, sql, !orderBy(c, req).isEmpty(), limit + 1, Math.max(0, num(req, "offset", 0))))) {
                r.putAll(read(rs, limit));
            }
            if (yes(req, "count")) {
                try (ResultSet rs = st.executeQuery("SELECT COUNT(*)" + from(c, type, req))) {
                    rs.next();
                    r.put("count", rs.getLong(1));
                }
            }
        }
        if (yes(req, "meta")) r.put("meta", columns(c, type, str(req, "schema"), str(req, "table")));
        r.put("sql", sql);
        return r;
    }

    // A cut or binary value comes as {"cut": text} so that the panel never writes it back.
    // What a page of results may carry as pictures, so that a large result stays light.
    static long images = 4_000_000;

    static String mime(byte[] b) {
        if (b.length >= 8 && (b[0] & 0xff) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length >= 3 && (b[0] & 0xff) == 0xFF && (b[1] & 0xff) == 0xD8 && (b[2] & 0xff) == 0xFF) return "image/jpeg";
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') return "image/gif";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        return null;
    }

    static Object cell(ResultSet rs, int i) throws SQLException {
        Object v = rs.getObject(i);
        if (v == null) return null;
        if (v instanceof byte[] || v instanceof Blob) {
            long size = v instanceof Blob bl ? bl.length() : ((byte[]) v).length;
            byte[] head = v instanceof Blob bl ? bl.getBytes(1, (int) Math.min(size, 16)) : (byte[]) v;
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("cut", t("(binaire, ", "(binary, ") + size + t(" octets)", " bytes)"));
            String mime = mime(head);
            if (mime != null && size <= images) {
                images -= size;
                byte[] all = v instanceof Blob bl ? bl.getBytes(1, (int) size) : (byte[]) v;
                out.put("image", "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(all));
            }
            return out;
        }
        String s = v instanceof Clob cl ? cl.getSubString(1, (int) Math.min(cl.length(), MAX_TEXT + 1)) : rs.getString(i);
        if (s == null) return null;
        return s.length() > MAX_TEXT ? Map.of("cut", s.substring(0, MAX_TEXT) + "…") : s;
    }

    static Map<String, Object> read(ResultSet rs, int max) throws SQLException {
        ResultSetMetaData md = rs.getMetaData();
        int n = md.getColumnCount();
        List<Object> cols = new ArrayList<>();
        for (int i = 1; i <= n; i++) cols.add(Map.of("name", md.getColumnLabel(i), "type", String.valueOf(md.getColumnTypeName(i))));
        List<Object> rows = new ArrayList<>();
        boolean more = false;
        while (rs.next()) {
            if (rows.size() == max) {
                more = true;
                break;
            }
            List<Object> row = new ArrayList<>(n);
            for (int i = 1; i <= n; i++) row.add(cell(rs, i));
            rows.add(row);
        }
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("columns", cols);
        r.put("rows", rows);
        r.put("truncated", more);
        return r;
    }

    static String base(ResultSetMetaData md, String method, int i) {
        try {
            Object v = md.getClass().getMethod(method, int.class).invoke(md, i);
            return v == null ? "" : v.toString();
        } catch (Exception | LinkageError e) {
            return "";
        }
    }

    static String first(String... values) {
        for (String v : values) if (v != null && !v.isEmpty()) return v;
        return "";
    }

    // A result is editable when its columns come from one table and include its whole primary key.
    static Map<String, Object> source(Connection c, ResultSet rs) {
        try {
            ResultSetMetaData md = rs.getMetaData();
            String schema = null, table = null;
            List<Object> cols = new ArrayList<>();
            for (int i = 1; i <= md.getColumnCount(); i++) {
                String tb = first(base(md, "getBaseTableName", i), md.getTableName(i));
                if (tb.isEmpty()) {
                    cols.add(null);
                    continue;
                }
                String sc = first(base(md, "getBaseSchemaName", i), md.getSchemaName(i), TYPE.equals("mysql") ? md.getCatalogName(i) : "");
                if (table != null && !(table.equals(tb) && schema.equals(sc))) return null;
                table = tb;
                schema = sc;
                cols.add(first(base(md, "getBaseColumnName", i), md.getColumnName(i)));
            }
            if (table == null) return null;
            String[] w = where(c, TYPE, schema);
            List<String> pk = new ArrayList<>();
            try (ResultSet k = c.getMetaData().getPrimaryKeys(w[0], w[1] == null || w[1].isEmpty() ? null : w[1], table)) {
                while (k.next()) pk.add(k.getString("COLUMN_NAME"));
            }
            if (pk.isEmpty() || !cols.containsAll(pk)) return null;
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("schema", schema);
            r.put("table", table);
            r.put("pk", pk);
            r.put("columns", cols);
            return r;
        } catch (SQLException e) {
            return null;
        }
    }

    static Map<String, Object> script(Connection c, List<Object> statements, boolean transaction) throws SQLException {
        if (statements.isEmpty()) throw new IllegalArgumentException(t("Aucune requête.", "No query."));
        if (transaction) c.setAutoCommit(false);
        List<Object> results = new ArrayList<>();
        boolean failed = false;
        for (Object o : statements) {
            String sql = String.valueOf(o);
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("sql", sql);
            results.add(res);
            if (late()) {
                res.put("error", t("Arrêtée avant de commencer : Squadron limite une exécution à 120 s.", "Stopped before starting: Squadron limits a run to 120 s."));
                failed = true;
                break;
            }
            long start = System.nanoTime();
            try (Statement st = c.createStatement()) {
                st.setMaxRows(MAX_ROWS + 1);
                st.setQueryTimeout(left());
                List<Object> sets = new ArrayList<>();
                List<Object> updates = new ArrayList<>();
                boolean isRs = st.execute(sql);
                while (true) {
                    if (isRs) {
                        try (ResultSet rs = st.getResultSet()) {
                            Map<String, Object> set = read(rs, MAX_ROWS);
                            Map<String, Object> src = source(c, rs);
                            if (src != null) set.put("source", src);
                            sets.add(set);
                        }
                    } else {
                        int count = st.getUpdateCount();
                        if (count == -1) break;
                        updates.add(count);
                    }
                    isRs = st.getMoreResults();
                }
                res.put("sets", sets);
                res.put("updates", updates);
                List<Object> notices = new ArrayList<>();
                for (SQLWarning w = st.getWarnings(); w != null && notices.size() < 50; w = w.getNextWarning()) notices.add(w.getMessage());
                if (!notices.isEmpty()) res.put("notices", notices);
            } catch (SQLException e) {
                res.put("error", message(e));
                failed = true;
            }
            res.put("ms", (System.nanoTime() - start) / 1_000_000);
            if (failed) break;
        }
        if (transaction) {
            if (failed || GUARD) c.rollback();
            else c.commit();
        }
        Map<String, Object> r = ok();
        r.put("results", results);
        r.put("rolledBack", transaction && failed);
        return r;
    }


    static final Pattern NEAR = Pattern.compile("near (['\"])(.*?)\\1(?::|\\s+at line|\\.|$)", Pattern.DOTALL);
    static final Pattern POSITION = Pattern.compile("\\n[\\s\\u00a0]*Position[\\s\\u00a0]*: (\\d+)");

    static final Pattern NAMED = Pattern.compile("(?:column|table|Table|column name|object name) '([^']+)'|no such (?:column|table): ([\\w.]+)");

    static int named(String text, String sql) {
        Matcher m = NAMED.matcher(text);
        if (!m.find()) return -1;
        String name = m.group(1) != null ? m.group(1) : m.group(2);
        return sql.toLowerCase(Locale.ROOT).indexOf(name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT));
    }

    // MySQL and SQLite give no offset, only the text that follows the error.
    static int near(String text, String sql) {
        Matcher m = NEAR.matcher(text);
        if (!m.find()) return -1;
        String bit = m.group(2);
        return bit.isEmpty() ? sql.length() : sql.indexOf(bit.length() > 20 ? bit.substring(0, 20) : bit);
    }

    // Syntax errors are certain; an unknown name may come from an earlier statement of the script that was not run.
    static Map<String, Object> checkSql(Connection c, String type, List<Object> statements) throws SQLException {
        if (type.equals("mysql")) c.setAutoCommit(false);
        List<Object> errors = new ArrayList<>();
        int done = 0;
        for (int i = 0; i < statements.size() && !late(); i++, done++) {
            String sql = String.valueOf(statements.get(i));
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                if (type.equals("oracle")) ps.getMetaData();
                else if (!type.equals("sqlite")) ps.getParameterMetaData();
            } catch (SQLException e) {
                String state = e.getSQLState() == null ? "" : e.getSQLState();
                if (e.getErrorCode() == 1295) continue;
                String text = message(e);
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("i", i);
                Matcher at = POSITION.matcher(text);
                if (at.find()) {
                    m.put("pos", Integer.parseInt(at.group(1)) - 1);
                    text = text.substring(0, at.start()).trim();
                } else if (near(text, sql) >= 0) {
                    m.put("pos", near(text, sql));
                } else if (named(text, sql) >= 0) {
                    m.put("pos", named(text, sql));
                }
                boolean syntax = state.equals("42601") || e.getErrorCode() == 1064 || text.toLowerCase(Locale.ROOT).contains("syntax") || type.equals("oracle") && e.getErrorCode() >= 900 && e.getErrorCode() < 1000;
                m.put("severity", syntax ? "error" : "warning");
                m.put("error", text);
                errors.add(m);
            }
        }
        if (type.equals("mysql")) c.rollback();
        Map<String, Object> r = ok();
        r.put("errors", errors);
        r.put("checked", done);
        return r;
    }

    static void bind(PreparedStatement ps, int i, Object v) throws SQLException {
        if (v == null) ps.setNull(i, Types.NULL);
        else ps.setString(i, v.toString());
    }

    static String whereKey(Connection c, Map<String, Object> key, List<Object> params) throws SQLException {
        if (key.isEmpty()) throw new IllegalArgumentException(t("Ligne sans clé primaire : modification refusée.", "Row without a primary key: change refused."));
        List<String> parts = new ArrayList<>();
        for (var e : key.entrySet()) {
            if (e.getValue() == null) {
                parts.add(quote(c, e.getKey()) + " IS NULL");
            } else {
                parts.add(quote(c, e.getKey()) + " = ?");
                params.add(e.getValue());
            }
        }
        return " WHERE " + String.join(" AND ", parts);
    }

    static Map<String, Object> edit(Connection c, String type, String schema, String tableName, List<Object> changes) throws Exception {
        String name = table(c, type, schema, tableName);
        c.setAutoCommit(false);
        int changed = 0;
        try {
            for (Object o : changes) {
                Map<String, Object> ch = asMap(o);
                Map<String, Object> values = asMap(ch.get("values"));
                String op = str(ch, "op");
                List<Object> params = new ArrayList<>();
                String sql;
                switch (op) {
                    case "insert" -> {
                        if (values.isEmpty()) {
                            sql = type.equals("mysql") ? "INSERT INTO " + name + " () VALUES ()" : "INSERT INTO " + name + " DEFAULT VALUES";
                        } else {
                            List<String> cols = new ArrayList<>();
                            for (var e : values.entrySet()) {
                                cols.add(quote(c, e.getKey()));
                                params.add(e.getValue());
                            }
                            sql = "INSERT INTO " + name + " (" + String.join(", ", cols) + ") VALUES (" + String.join(", ", Collections.nCopies(cols.size(), "?")) + ")";
                        }
                    }
                    case "update" -> {
                        if (values.isEmpty()) continue;
                        List<String> sets = new ArrayList<>();
                        for (var e : values.entrySet()) {
                            sets.add(quote(c, e.getKey()) + " = ?");
                            params.add(e.getValue());
                        }
                        sql = "UPDATE " + name + " SET " + String.join(", ", sets) + whereKey(c, asMap(ch.get("key")), params);
                    }
                    case "delete" -> sql = "DELETE FROM " + name + whereKey(c, asMap(ch.get("key")), params);
                    default -> throw new IllegalArgumentException(t("Modification inconnue : ", "Unknown change: ") + op);
                }
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    ps.setQueryTimeout(left());
                    for (int i = 0; i < params.size(); i++) bind(ps, i + 1, params.get(i));
                    int n = ps.executeUpdate();
                    if (!op.equals("insert") && n != 1) {
                        throw new IllegalStateException(t("Une ligne a changé ou disparu entre-temps (", "A row changed or disappeared in the meantime (") + n + t(" lignes touchées au lieu d’une) : rien n’a été enregistré. Rechargez la table.", " rows touched instead of one): nothing was saved. Reload the table."));
                    }
                    changed += n;
                }
            }
            c.commit();
        } catch (Exception e) {
            c.rollback();
            throw e;
        }
        Map<String, Object> r = ok();
        r.put("changed", changed);
        return r;
    }


    static List<String> column(Connection c, String sql, String... params) throws SQLException {
        List<String> out = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            for (int i = 0; i < params.length; i++) ps.setString(i + 1, params[i]);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) out.add(rs.getString(1));
            }
        }
        return out;
    }

    static String one(Connection c, String sql, String... params) throws SQLException {
        List<String> l = column(c, sql, params);
        return l.isEmpty() ? null : l.get(0);
    }

    static String pgId(String s) {
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    static String literal(String s) {
        return "'" + s.replace("'", "''") + "'";
    }

    static Map<String, Object> ddl(Connection c, String type, String schema, String name, String kind, String sig) throws SQLException {
        boolean routine = kind.equals("function") || kind.equals("procedure");
        String text;
        if (type.equals("mysql")) {
            String show = routine ? "SHOW CREATE " + kind.toUpperCase() + " " : "SHOW CREATE TABLE ";
            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(show + quote(c, schema) + "." + quote(c, name))) {
                if (!rs.next()) throw new IllegalArgumentException(t("Introuvable : ", "Not found: ") + name);
                text = rs.getString(routine ? 3 : 2);
                if (text == null) throw new IllegalStateException(t("Le serveur ne montre pas sa définition à cet utilisateur.", "The server does not show its definition to this user."));
                text += ";";
            }
        } else if (type.equals("oracle")) {
            String what = routine ? kind.toUpperCase() : one(c, "SELECT object_type FROM all_objects WHERE owner = ? AND object_name = ? AND object_type IN ('TABLE', 'VIEW', 'MATERIALIZED VIEW') ORDER BY object_type DESC FETCH FIRST 1 ROWS ONLY", schema, name);
            if (what == null) throw new IllegalArgumentException(t("Introuvable : ", "Not found: ") + name);
            text = one(c, "SELECT DBMS_METADATA.GET_DDL(?, ?, ?) FROM dual", what.replace(' ', '_'), name, schema).trim() + (routine ? "" : ";");
        } else if (type.equals("sqlserver")) {
            text = one(c, "SELECT OBJECT_DEFINITION(OBJECT_ID(?))", quote(c, schema) + "." + quote(c, name));
            text = text == null ? genericDdl(c, type, schema, name) : text.trim();
        } else if (type.equals("sqlite")) {
            text = String.join(";\n\n", column(c, "SELECT sql FROM sqlite_master WHERE tbl_name = ? AND sql IS NOT NULL ORDER BY type <> 'table', type <> 'view', name", name)) + ";";
        } else {
            text = pgDdl(c, schema, name, routine, sig);
        }
        Map<String, Object> r = ok();
        r.put("ddl", text);
        return r;
    }

    static String genericDdl(Connection c, String type, String schema, String name) throws SQLException {
        Map<String, Object> info = columns(c, type, schema, name);
        String rel = table(c, type, schema, name);
        List<String> lines = new ArrayList<>();
        List<String> pk = new ArrayList<>();
        for (Object o : asList(info.get("columns"))) {
            Map<String, Object> col = asMap(o);
            String l = "    " + quote(c, str(col, "name")) + " " + str(col, "type") + (col.get("default") == null ? "" : " DEFAULT " + col.get("default")) + (yes(col, "nullable") ? "" : " NOT NULL");
            lines.add(l);
            if (yes(col, "pk")) pk.add(quote(c, str(col, "name")));
        }
        if (!pk.isEmpty()) lines.add("    PRIMARY KEY (" + String.join(", ", pk) + ")");
        Map<String, List<String>> fks = new LinkedHashMap<>();
        Map<String, String> refs = new HashMap<>();
        for (Object o : asList(info.get("foreignKeys"))) {
            Map<String, Object> k = asMap(o);
            fks.computeIfAbsent(str(k, "name"), x -> new ArrayList<>()).add(quote(c, str(k, "column")));
            refs.merge(str(k, "name"), table(c, type, str(k, "refSchema"), str(k, "refTable")) + "|" + quote(c, str(k, "refColumn")), (x, y) -> x + ", " + y.substring(y.indexOf('|') + 1));
        }
        for (var e : fks.entrySet()) {
            String ref = refs.get(e.getKey());
            lines.add("    CONSTRAINT " + quote(c, e.getKey()) + " FOREIGN KEY (" + String.join(", ", e.getValue()) + ") REFERENCES " + ref.substring(0, ref.indexOf('|')) + " (" + ref.substring(ref.indexOf('|') + 1) + ")");
        }
        StringBuilder b = new StringBuilder("CREATE TABLE " + rel + " (\n" + String.join(",\n", lines) + "\n);");
        for (Object o : asList(info.get("indexes"))) {
            Map<String, Object> i = asMap(o);
            List<String> cols = asList(i.get("columns")).stream().map(x -> {
                try {
                    return quote(c, String.valueOf(x));
                } catch (SQLException e) {
                    return String.valueOf(x);
                }
            }).toList();
            if (yes(i, "unique") && cols.equals(pk)) continue;
            b.append("\n\nCREATE ").append(yes(i, "unique") ? "UNIQUE " : "").append("INDEX ").append(quote(c, str(i, "name"))).append(" ON ").append(rel).append(" (").append(String.join(", ", cols)).append(");");
        }
        return b.toString();
    }

    // PostgreSQL has no SHOW CREATE TABLE: the table is written back from the catalog.
    static String pgDdl(Connection c, String schema, String name, boolean routine, String sig) throws SQLException {
        String rel = pgId(schema) + "." + pgId(name);
        if (routine) return one(c, "SELECT pg_get_functiondef(?::regprocedure)", rel + "(" + sig + ")") + ";";
        String kind = one(c, "SELECT relkind::text FROM pg_class WHERE oid = ?::regclass", rel);
        String what = "v".equals(kind) ? "VIEW" : "m".equals(kind) ? "MATERIALIZED VIEW" : "TABLE";
        StringBuilder b;
        String parent = one(c, "SELECT i.inhparent::regclass::text || ' ' || pg_get_expr(r.relpartbound, r.oid) FROM pg_class r JOIN pg_inherits i ON i.inhrelid = r.oid WHERE r.oid = ?::regclass AND r.relispartition", rel);
        if (!what.equals("TABLE")) {
            b = new StringBuilder(("v".equals(kind) ? "CREATE OR REPLACE VIEW " : "CREATE MATERIALIZED VIEW ") + rel + " AS\n" + one(c, "SELECT pg_get_viewdef(?::regclass, true)", rel));
        } else if (parent != null) {
            b = new StringBuilder("CREATE TABLE " + rel + " PARTITION OF " + parent + ";");
        } else {
            b = new StringBuilder("CREATE TABLE " + rel + " (\n" + String.join(",\n", pgColumns(c, rel)) + "\n)");
            String key = one(c, "SELECT pg_get_partkeydef(?::regclass)", rel);
            b.append(key == null ? "" : " PARTITION BY " + key).append(';');
        }
        for (String i : column(c, "SELECT pg_get_indexdef(i.indexrelid) FROM pg_index i WHERE i.indrelid = ?::regclass"
            + " AND NOT EXISTS (SELECT 1 FROM pg_constraint k WHERE k.conindid = i.indexrelid) ORDER BY 1", rel)) b.append("\n\n").append(i).append(';');
        for (String t : column(c, "SELECT pg_get_triggerdef(oid, true) FROM pg_trigger WHERE tgrelid = ?::regclass AND NOT tgisinternal ORDER BY tgname", rel)) b.append("\n\n").append(t).append(';');
        String comment = one(c, "SELECT obj_description(?::regclass, 'pg_class')", rel);
        if (comment != null) b.append("\n\nCOMMENT ON ").append(what).append(' ').append(rel).append(" IS ").append(literal(comment)).append(';');
        try (PreparedStatement ps = c.prepareStatement("SELECT a.attname, col_description(a.attrelid, a.attnum) FROM pg_attribute a"
            + " WHERE a.attrelid = ?::regclass AND a.attnum > 0 AND NOT a.attisdropped AND col_description(a.attrelid, a.attnum) IS NOT NULL ORDER BY a.attnum")) {
            ps.setString(1, rel);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) b.append("\n\nCOMMENT ON COLUMN ").append(rel).append('.').append(pgId(rs.getString(1))).append(" IS ").append(literal(rs.getString(2))).append(';');
            }
        }
        return b.toString();
    }


    static List<String> pgColumns(Connection c, String rel) throws SQLException {
        List<String> lines = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement("SELECT a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull, pg_get_expr(d.adbin, d.adrelid), a.attidentity::text, a.attgenerated::text"
            + " FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum"
            + " WHERE a.attrelid = ?::regclass AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum")) {
            ps.setString(1, rel);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String l = "    " + pgId(rs.getString(1)) + " " + rs.getString(2);
                    String def = rs.getString(4);
                    if ("a".equals(rs.getString(5))) l += " GENERATED ALWAYS AS IDENTITY";
                    else if ("d".equals(rs.getString(5))) l += " GENERATED BY DEFAULT AS IDENTITY";
                    else if ("s".equals(rs.getString(6))) l += " GENERATED ALWAYS AS (" + def + ") STORED";
                    else if (def != null) l += " DEFAULT " + def;
                    if (rs.getBoolean(3)) l += " NOT NULL";
                    lines.add(l);
                }
            }
        }
        try (PreparedStatement ps = c.prepareStatement("SELECT conname, pg_get_constraintdef(oid, true) FROM pg_constraint WHERE conrelid = ?::regclass"
            + " ORDER BY CASE contype WHEN 'p' THEN 0 WHEN 'u' THEN 1 WHEN 'f' THEN 2 ELSE 3 END, conname")) {
            ps.setString(1, rel);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lines.add("    CONSTRAINT " + pgId(rs.getString(1)) + " " + rs.getString(2));
            }
        }
        return lines;
    }

    static Map<String, Object> schemaInfo(Connection c, String type, String schema) throws SQLException {
        DatabaseMetaData md = c.getMetaData();
        String[] w = where(c, type, schema);
        Map<String, Map<String, Object>> tables = new LinkedHashMap<>();
        try (ResultSet rs = md.getTables(w[0], w[1], "%", type.equals("sqlite") ? new String[] {"TABLE", "VIEW"} : TYPES)) {
            while (rs.next() && tables.size() < 2000) {
                Map<String, Object> t = new LinkedHashMap<>();
                t.put("name", rs.getString("TABLE_NAME"));
                t.put("type", rs.getString("TABLE_TYPE"));
                t.put("columns", new ArrayList<>());
                tables.put(rs.getString("TABLE_NAME"), t);
            }
        }
        try (ResultSet rs = md.getColumns(w[0], w[1], "%", "%")) {
            while (rs.next()) {
                Map<String, Object> t = tables.get(rs.getString("TABLE_NAME"));
                if (t == null) continue;
                Map<String, Object> col = new LinkedHashMap<>();
                col.put("name", rs.getString("COLUMN_NAME"));
                col.put("type", String.valueOf(rs.getString("TYPE_NAME")));
                int size = rs.getInt("COLUMN_SIZE");
                if (size > 0 && size < 100_000 && String.valueOf(col.get("type")).matches("(?i).*(char|numeric|decimal).*")) col.put("type", col.get("type") + "(" + size + (rs.getInt("DECIMAL_DIGITS") > 0 && String.valueOf(col.get("type")).matches("(?i).*(numeric|decimal).*") ? "," + rs.getInt("DECIMAL_DIGITS") : "") + ")");
                col.put("nullable", "YES".equals(rs.getString("IS_NULLABLE")));
                col.put("default", rs.getString("COLUMN_DEF"));
                asList(t.get("columns")).add(col);
            }
        }
        Map<String, Set<String>> pks = new HashMap<>();
        List<Object> fks = new ArrayList<>();
        if (!type.equals("postgresql") && !type.equals("mysql")) {
            for (String t : tables.keySet()) {
                try (ResultSet rs = md.getPrimaryKeys(w[0], w[1], t)) {
                    while (rs.next()) pks.computeIfAbsent(t, k -> new HashSet<>()).add(rs.getString("COLUMN_NAME"));
                }
                // A new key starts when the column sequence goes back to its start.
                int last = Integer.MAX_VALUE;
                try (ResultSet rs = md.getImportedKeys(w[0], w[1], t)) {
                    while (rs.next()) {
                        int seq = rs.getInt("KEY_SEQ");
                        if (seq <= last) fks.add(link(t, schema, String.valueOf(rs.getString("FK_NAME")), rs.getString("PKTABLE_NAME")));
                        last = seq;
                        Map<String, Object> fk = asMap(fks.get(fks.size() - 1));
                        asList(fk.get("columns")).add(rs.getString("FKCOLUMN_NAME"));
                        asList(fk.get("refColumns")).add(rs.getString("PKCOLUMN_NAME"));
                    }
                }
            }
        } else {
            String pkSql = type.equals("mysql")
                ? "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND CONSTRAINT_NAME = 'PRIMARY'"
                : "SELECT t.relname, a.attname FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace"
                    + " JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey) WHERE i.indisprimary AND n.nspname = ?";
            try (PreparedStatement ps = c.prepareStatement(pkSql)) {
                ps.setString(1, schema);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) pks.computeIfAbsent(rs.getString(1), k -> new HashSet<>()).add(rs.getString(2));
                }
            }
            String fkSql = type.equals("mysql")
                ? "SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_SCHEMA, REFERENCED_TABLE_NAME, COLUMN_NAME, REFERENCED_COLUMN_NAME"
                    + " FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY 1, 2, ORDINAL_POSITION"
                : "SELECT t.relname, k.conname, rn.nspname, r.relname, a.attname, ra.attname"
                    + " FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace"
                    + " JOIN pg_class r ON r.oid = k.confrelid JOIN pg_namespace rn ON rn.oid = r.relnamespace"
                    + " CROSS JOIN LATERAL unnest(k.conkey, k.confkey) WITH ORDINALITY x(col, refcol, ord)"
                    + " JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.col JOIN pg_attribute ra ON ra.attrelid = k.confrelid AND ra.attnum = x.refcol"
                    + " WHERE k.contype = 'f' AND n.nspname = ? ORDER BY 1, 2, x.ord";
            try (PreparedStatement ps = c.prepareStatement(fkSql)) {
                ps.setString(1, schema);
                try (ResultSet rs = ps.executeQuery()) {
                    String last = null;
                    while (rs.next()) {
                        String id = rs.getString(1) + "\u0000" + rs.getString(2);
                        if (!id.equals(last)) fks.add(link(rs.getString(1), rs.getString(3), rs.getString(2), rs.getString(4)));
                        last = id;
                        Map<String, Object> fk = asMap(fks.get(fks.size() - 1));
                        asList(fk.get("columns")).add(rs.getString(5));
                        asList(fk.get("refColumns")).add(rs.getString(6));
                    }
                }
            }
        }
        for (var t : tables.values()) {
            Set<String> pk = pks.getOrDefault((String) t.get("name"), Set.of());
            for (Object col : asList(t.get("columns"))) asMap(col).put("pk", pk.contains(str(asMap(col), "name")));
        }
        Map<String, Object> r = ok();
        r.put("tables", new ArrayList<>(tables.values()));
        r.put("foreignKeys", fks);
        return r;
    }

    static Map<String, Object> link(String table, String refSchema, String name, String refTable) {
        Map<String, Object> fk = new LinkedHashMap<>();
        fk.put("table", table);
        fk.put("name", name);
        fk.put("refSchema", refSchema);
        fk.put("refTable", refTable);
        fk.put("columns", new ArrayList<>());
        fk.put("refColumns", new ArrayList<>());
        return fk;
    }


    static Path downloads() {
        Path home = Paths.get(System.getProperty("user.home"));
        try {
            for (String line : Files.readAllLines(home.resolve(".config/user-dirs.dirs"))) {
                if (!line.startsWith("XDG_DOWNLOAD_DIR=")) continue;
                Path p = Paths.get(line.substring(17).replace("\"", "").replace("$HOME", home.toString()));
                if (Files.isDirectory(p)) return p;
            }
        } catch (IOException e) {
            // No XDG folders on this system.
        }
        Path d = home.resolve("Downloads");
        return Files.isDirectory(d) ? d : home;
    }

    static String hex(byte[] b) {
        StringBuilder s = new StringBuilder("0x");
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    static String full(ResultSet rs, int i) throws SQLException {
        Object v = rs.getObject(i);
        if (v == null) return null;
        if (v instanceof byte[] b) return hex(b);
        if (v instanceof Blob b) return hex(b.getBytes(1, (int) b.length()));
        if (v instanceof Clob cl) return cl.getSubString(1, (int) cl.length());
        return rs.getString(i);
    }

    static boolean numeric(int sqlType) {
        return switch (sqlType) {
            case Types.TINYINT, Types.SMALLINT, Types.INTEGER, Types.BIGINT, Types.DECIMAL, Types.NUMERIC, Types.REAL, Types.FLOAT, Types.DOUBLE -> true;
            default -> false;
        };
    }

    static String csvField(String v, char sep) {
        if (v == null) return "";
        boolean quote = v.indexOf(sep) >= 0 || v.indexOf('"') >= 0 || v.indexOf('\n') >= 0 || v.indexOf('\r') >= 0;
        return quote ? "\"" + v.replace("\"", "\"\"") + "\"" : v;
    }

    static String sqlValue(String v, boolean number, String type) {
        if (v == null) return "NULL";
        if (number) return v;
        String s = v.replace("'", "''");
        // MySQL reads a backslash as an escape inside quotes.
        if (type.equals("mysql")) s = s.replace("\\", "\\\\");
        return "'" + s + "'";
    }

    // pg_dump and mysqldump must not be older than the server: without a local one that fits, the server's own image runs it.
    static Map<String, Object> dump(Connection c, String type, Map<String, Object> req, Map<String, Object> conn, String password) throws Exception {
        String what = str(req, "what");
        String schema = str(req, "schema"), table = str(req, "table");
        String stamp = new java.text.SimpleDateFormat("yyyyMMdd-HHmm").format(new java.util.Date());
        String name = (type.equals("sqlite") ? Paths.get(home(str(conn, "file"))).getFileName().toString().replaceAll("\\.\\w+$", "") : str(conn, "database"))
            + (schema.isEmpty() || type.equals("mysql") ? "" : "-" + schema) + (table.isEmpty() ? "" : "-" + table) + "-" + stamp;
        Map<String, Object> r = ok();
        if (type.equals("sqlite")) {
            Path file = outFile(req, name, "sqlite");
            try (Statement st = c.createStatement()) {
                st.execute("VACUUM INTO " + literal(file.toString()));
            }
            r.put("file", file.toString());
            r.put("bytes", Files.size(file));
            r.put("tool", "VACUUM INTO");
            return r;
        }
        if (!type.equals("postgresql") && !type.equals("mysql")) throw new IllegalArgumentException(t("Pas de dump intégré pour Oracle ni SQL Server : utilisez Data Pump (expdp) ou sqlpackage.", "No built-in dump for Oracle or SQL Server: use Data Pump (expdp) or sqlpackage."));
        DatabaseMetaData md = c.getMetaData();
        boolean maria = (md.getDatabaseProductName() + md.getDatabaseProductVersion()).toLowerCase(Locale.ROOT).contains("mariadb");
        String host = String.valueOf(conn.get("_host")), port = String.valueOf(conn.get("_port"));
        List<String> args = new ArrayList<>();
        String tool, image;
        Map<String, String> env = new HashMap<>();
        if (type.equals("postgresql")) {
            tool = "pg_dump";
            image = "postgres:" + md.getDatabaseMajorVersion();
            args.addAll(List.of("-h", host, "-p", port, "-U", str(conn, "user"), "-d", str(conn, "database"), "--no-password"));
            if (what.equals("schema")) args.add("--schema-only");
            if (what.equals("data")) args.add("--data-only");
            if (!table.isEmpty()) args.addAll(List.of("-t", pgId(schema) + "." + pgId(table)));
            else if (!schema.isEmpty()) args.addAll(List.of("-n", pgId(schema)));
            if (password != null) env.put("PGPASSWORD", password);
        } else {
            tool = maria ? "mariadb-dump" : "mysqldump";
            image = (maria ? "mariadb:" : "mysql:") + md.getDatabaseMajorVersion() + "." + md.getDatabaseMinorVersion();
            args.addAll(List.of("-h", host, "-P", port, "-u", str(conn, "user"), "--protocol=TCP", "--single-transaction", "--routines", "--triggers"));
            if (what.equals("schema")) args.add("--no-data");
            if (what.equals("data")) args.add("--no-create-info");
            args.add(schema.isEmpty() ? str(conn, "database") : schema);
            if (!table.isEmpty()) args.add(table);
            if (password != null) env.put("MYSQL_PWD", password);
        }
        Path file = outFile(req, name, "sql");
        String used = tool + t(" local", " (local)");
        String said;
        try {
            said = runDump(withTool(tool, args), env, file);
        } catch (IOException e) {
            said = "missing";
        }
        if (said != null && (said.equals("missing") || said.contains("version mismatch"))) {
            List<String> cmd = new ArrayList<>(List.of("docker", "run", "--rm", "--network", "host"));
            for (String k : env.keySet()) cmd.addAll(List.of("-e", k));
            cmd.add(image);
            cmd.addAll(withTool(tool, args));
            used = tool + t(" de l’image ", " from the image ") + image;
            try {
                said = runDump(cmd, env, file);
            } catch (IOException e) {
                throw new IllegalStateException(t("Ni " + tool + " ni Docker sur ce poste : installez le client de la base (postgresql-client, mariadb-client) ou Docker.", "Neither " + tool + " nor Docker on this computer: install the database client (postgresql-client, mariadb-client) or Docker."));
            }
        }
        if (said != null) {
            Files.deleteIfExists(file);
            if (said.equals("late")) throw new IllegalStateException(t("Dump trop long pour les 120 s que Squadron laisse (l’image " + image + " se télécharge peut-être encore). Dans un terminal : ", "Dump too long for the 120 s Squadron allows (the " + image + " image may still be downloading). In a terminal: ") + String.join(" ", withTool(tool, args)) + " > " + file);
            throw new IllegalStateException(said);
        }
        r.put("file", file.toString());
        r.put("bytes", Files.size(file));
        r.put("tool", used);
        return r;
    }

    static List<String> withTool(String tool, List<String> args) {
        List<String> cmd = new ArrayList<>(List.of(tool));
        cmd.addAll(args);
        return cmd;
    }

    // null when it worked, "late" when out of time, otherwise what the tool said.
    static String runDump(List<String> cmd, Map<String, String> env, Path file) throws Exception {
        Path err = Files.createTempFile("sq-dump", ".err");
        try {
            ProcessBuilder pb = new ProcessBuilder(cmd).redirectOutput(file.toFile()).redirectError(err.toFile()).redirectInput(ProcessBuilder.Redirect.from(new File("/dev/null")));
            pb.environment().putAll(env);
            Process p = pb.start();
            if (!p.waitFor(Math.max(1, left() - 3), java.util.concurrent.TimeUnit.SECONDS)) {
                p.destroyForcibly();
                return "late";
            }
            String said = Files.readString(err).trim();
            return p.exitValue() == 0 ? null : said.isEmpty() ? cmd.get(0) + t(" s’est arrêté (code ", " stopped (code ") + p.exitValue() + ")." : said;
        } finally {
            Files.deleteIfExists(err);
        }
    }

    static void stat(Connection c, Map<String, Object> stats, String key, String sql) {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            if (rs.next() && rs.getObject(1) != null) stats.put(key, rs.getBigDecimal(1));
        } catch (SQLException e) {
            // Not readable with this user's rights: left out.
        }
    }

    static void list(Connection c, List<Object> lists, String title, String sql) {
        try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            Map<String, Object> l = read(rs, 50);
            l.put("title", title);
            lists.add(l);
        } catch (SQLException e) {
            // Not readable with this user's rights: left out.
        }
    }

    static Map<String, Object> dashboard(Connection c, String type) {
        Map<String, Object> stats = new LinkedHashMap<>();
        List<Object> lists = new ArrayList<>();
        List<String> counters = new ArrayList<>();
        switch (type) {
            case "postgresql" -> {
                stat(c, stats, "connections", "SELECT count(*) FROM pg_stat_activity WHERE backend_type = 'client backend'");
                stat(c, stats, "active", "SELECT count(*) FROM pg_stat_activity WHERE state = 'active' AND pid <> pg_backend_pid()");
                stat(c, stats, "waiting", "SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock'");
                stat(c, stats, "longest", "SELECT coalesce(max(extract(epoch FROM now() - xact_start)), 0)::int FROM pg_stat_activity WHERE xact_start IS NOT NULL AND pid <> pg_backend_pid()");
                stat(c, stats, "cacheHit", "SELECT round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 1) FROM pg_stat_database WHERE datname = current_database()");
                stat(c, stats, "size", "SELECT pg_database_size(current_database())");
                stat(c, stats, "transactions", "SELECT xact_commit + xact_rollback FROM pg_stat_database WHERE datname = current_database()");
                stat(c, stats, "rowsRead", "SELECT tup_returned + tup_fetched FROM pg_stat_database WHERE datname = current_database()");
                stat(c, stats, "rowsWritten", "SELECT tup_inserted + tup_updated + tup_deleted FROM pg_stat_database WHERE datname = current_database()");
                counters.addAll(List.of("transactions", "rowsRead", "rowsWritten"));
                list(c, lists, "sessions", "SELECT pid, usename AS user, application_name AS app, client_addr::text AS client, state, date_trunc('second', now() - query_start)::text AS duration, left(query, 200) AS query"
                    + " FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND datname = current_database() ORDER BY state = 'active' DESC, query_start LIMIT 50");
                list(c, lists, "locks", "SELECT a.pid, a.usename AS user, l.mode, l.relation::regclass::text AS object, date_trunc('second', now() - a.query_start)::text AS duration, left(a.query, 200) AS query"
                    + " FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid WHERE NOT l.granted LIMIT 50");
                list(c, lists, "tables", "SELECT n.nspname AS schema, c.relname AS table, pg_size_pretty(pg_total_relation_size(c.oid)) AS size, c.reltuples::bigint AS rows"
                    + " FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind IN ('r', 'm', 'p') AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY pg_total_relation_size(c.oid) DESC LIMIT 10");
            }
            case "mysql" -> {
                stat(c, stats, "connections", "SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = 'THREADS_CONNECTED'");
                stat(c, stats, "active", "SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = 'THREADS_RUNNING'");
                stat(c, stats, "size", "SELECT SUM(data_length + index_length) FROM information_schema.TABLES WHERE table_schema = DATABASE()");
                stat(c, stats, "queries", "SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = 'QUESTIONS'");
                stat(c, stats, "slow", "SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = 'SLOW_QUERIES'");
                stat(c, stats, "uptime", "SELECT VARIABLE_VALUE FROM information_schema.GLOBAL_STATUS WHERE VARIABLE_NAME = 'UPTIME'");
                counters.addAll(List.of("queries", "slow"));
                list(c, lists, "sessions", "SELECT id, user, host, db, command, time AS seconds, state, LEFT(info, 200) AS query FROM information_schema.PROCESSLIST WHERE id <> CONNECTION_ID() ORDER BY command <> 'Sleep' DESC, time DESC LIMIT 50");
                list(c, lists, "tables", "SELECT table_name AS `table`, ROUND((data_length + index_length) / 1048576, 1) AS mb, table_rows AS `rows` FROM information_schema.TABLES WHERE table_schema = DATABASE() ORDER BY data_length + index_length DESC LIMIT 10");
            }
            case "sqlserver" -> {
                stat(c, stats, "connections", "SELECT COUNT(*) FROM sys.dm_exec_sessions WHERE is_user_process = 1");
                stat(c, stats, "active", "SELECT COUNT(*) FROM sys.dm_exec_requests WHERE session_id <> @@SPID AND session_id > 50");
                stat(c, stats, "waiting", "SELECT COUNT(*) FROM sys.dm_exec_requests WHERE blocking_session_id <> 0");
                stat(c, stats, "size", "SELECT SUM(CAST(size AS bigint)) * 8192 FROM sys.database_files");
                stat(c, stats, "queries", "SELECT cntr_value FROM sys.dm_os_performance_counters WHERE counter_name = 'Batch Requests/sec'");
                counters.add("queries");
                list(c, lists, "sessions", "SELECT r.session_id AS id, s.login_name AS [user], r.status, r.command, r.total_elapsed_time / 1000 AS seconds, LEFT(q.text, 200) AS query"
                    + " FROM sys.dm_exec_requests r JOIN sys.dm_exec_sessions s ON s.session_id = r.session_id CROSS APPLY sys.dm_exec_sql_text(r.sql_handle) q WHERE r.session_id <> @@SPID");
                list(c, lists, "tables", "SELECT TOP 10 s.name AS [schema], t.name AS [table], SUM(p.rows) AS [rows] FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id"
                    + " JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1) GROUP BY s.name, t.name ORDER BY SUM(p.rows) DESC");
            }
            case "oracle" -> {
                stat(c, stats, "connections", "SELECT COUNT(*) FROM v$session WHERE type = 'USER'");
                stat(c, stats, "active", "SELECT COUNT(*) FROM v$session WHERE type = 'USER' AND status = 'ACTIVE'");
                stat(c, stats, "size", "SELECT SUM(bytes) FROM user_segments");
                list(c, lists, "sessions", "SELECT sid, username AS \"user\", status, program, last_call_et AS seconds, sql_id FROM v$session WHERE type = 'USER' FETCH FIRST 50 ROWS ONLY");
                list(c, lists, "tables", "SELECT segment_name AS \"table\", ROUND(SUM(bytes) / 1048576, 1) AS mb FROM user_segments WHERE segment_type = 'TABLE' GROUP BY segment_name ORDER BY 2 DESC FETCH FIRST 10 ROWS ONLY");
            }
            default -> {
                stat(c, stats, "size", "SELECT page_count * page_size FROM pragma_page_count(), pragma_page_size()");
                stat(c, stats, "tables", "SELECT count(*) FROM sqlite_master WHERE type = 'table'");
                stat(c, stats, "indexes", "SELECT count(*) FROM sqlite_master WHERE type = 'index'");
                list(c, lists, "objects", "SELECT type, name, tbl_name AS \"table\" FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name LIMIT 50");
            }
        }
        Map<String, Object> r = ok();
        r.put("stats", stats);
        r.put("counters", counters);
        r.put("lists", lists);
        r.put("at", System.currentTimeMillis());
        return r;
    }

    static String mapType(String from, String to, String fromType) {
        if (to.equals(fromType)) return from;
        String t = from.toLowerCase(Locale.ROOT).trim();
        String args = t.contains("(") ? t.substring(t.indexOf('(')) : "";
        String b = t.replaceAll("\\(.*", "").replace("unsigned", "").trim();
        boolean ora = to.equals("oracle"), ms = to.equals("sqlserver"), my = to.equals("mysql"), pg = to.equals("postgresql");
        if (b.matches("bool|boolean|bit")) return pg ? "boolean" : my ? "tinyint(1)" : ms ? "bit" : ora ? "NUMBER(1)" : "integer";
        if (b.matches("bigint|int8|bigserial")) return ora ? "NUMBER(19)" : "bigint";
        if (b.matches("smallint|int2|tinyint|smallserial")) return ora ? "NUMBER(5)" : "smallint";
        if (b.matches("int|int4|integer|serial|mediumint")) return ora ? "NUMBER(10)" : to.equals("sqlite") ? "integer" : "int";
        if (b.matches("numeric|decimal|number|money")) return (ora ? "NUMBER" : "decimal") + (args.isEmpty() ? (ora ? "" : "(18,4)") : args);
        if (b.matches("float4|float8|real|double|double precision|float|binary_double")) return pg ? "double precision" : my ? "double" : ms ? "float" : ora ? "BINARY_DOUBLE" : "real";
        if (b.matches("varchar|character varying|nvarchar|varchar2|nvarchar2|char|character|bpchar|nchar") && !args.isEmpty() && !args.contains("max")) return (ora ? "VARCHAR2" : ms ? "nvarchar" : "varchar") + args;
        if (b.matches("date")) return ora ? "DATE" : "date";
        if (b.matches("timestamp|timestamptz|timestamp with time zone|timestamp without time zone|datetime|datetime2|datetimeoffset|smalldatetime")) return pg ? "timestamp" : my ? "datetime" : ms ? "datetime2" : ora ? "TIMESTAMP" : "text";
        if (b.matches("time|timetz")) return ora ? "VARCHAR2(20)" : "time";
        if (b.matches("bytea|blob|longblob|mediumblob|tinyblob|varbinary|binary|image|raw|long raw")) return pg ? "bytea" : my ? "longblob" : ms ? "varbinary(max)" : ora ? "BLOB" : "blob";
        if (b.matches("uuid|uniqueidentifier")) return pg ? "uuid" : ms ? "uniqueidentifier" : ora ? "VARCHAR2(36)" : "varchar(36)";
        if (b.matches("json|jsonb")) return pg ? "jsonb" : my ? "json" : ms ? "nvarchar(max)" : ora ? "CLOB" : "text";
        return pg ? "text" : my ? "longtext" : ms ? "nvarchar(max)" : ora ? "CLOB" : "text";
    }

    static Object portable(ResultSet rs, int i) throws SQLException {
        Object v = rs.getObject(i);
        if (v == null || v instanceof String || v instanceof Number || v instanceof Boolean || v instanceof byte[] || v instanceof java.util.Date) return v;
        if (v instanceof Blob b) return b.getBytes(1, (int) b.length());
        if (v instanceof Clob cl) return cl.getSubString(1, (int) cl.length());
        if (v instanceof java.time.temporal.Temporal) return v;
        return rs.getString(i);
    }

    // Rows go into tables of the same name, column by column of the same name; each table is all or nothing.
    static Map<String, Object> transfer(Connection c, String type, Map<String, Object> req, Path data, List<Process> tunnels) throws Exception {
        Map<String, Object> target = asMap(req.get("target"));
        String to = str(target, "type");
        String from = str(req, "schema"), into = str(req, "targetSchema");
        List<Object> out = new ArrayList<>();
        boolean partial = false;
        if (!type.equals("sqlite") && !GUARD) c.setAutoCommit(false);
        try (Connection d = open(data, target, true, false, null, tunnels)) {
            DatabaseMetaData tmd = d.getMetaData();
            String[] tw = where(d, to, into);
            Map<String, String> existing = new HashMap<>();
            try (ResultSet rs = tmd.getTables(tw[0], tw[1], "%", new String[] {"TABLE"})) {
                while (rs.next()) existing.put(rs.getString("TABLE_NAME").toLowerCase(Locale.ROOT), rs.getString("TABLE_NAME"));
            }
            for (Object o : asList(req.get("tables"))) {
                String name = String.valueOf(o);
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("table", name);
                out.add(res);
                if (late()) {
                    partial = true;
                    res.put("error", t("Pas commencée : plus de temps.", "Not started: out of time."));
                    continue;
                }
                d.setAutoCommit(false);
                try {
                    List<Object> cols = asList(columns(c, type, from, name).get("columns"));
                    String real = existing.get(name.toLowerCase(Locale.ROOT));
                    if (real == null) {
                        if (!yes(req, "create")) throw new IllegalArgumentException(t("absente de la base cible.", "missing in the target database."));
                        real = to.equals("oracle") ? name.toUpperCase(Locale.ROOT) : name;
                        List<String> lines = new ArrayList<>(), pk = new ArrayList<>();
                        for (Object x : cols) {
                            Map<String, Object> col = asMap(x);
                            lines.add(quote(d, str(col, "name")) + " " + mapType(str(col, "type"), to, type) + (yes(col, "nullable") ? "" : " NOT NULL"));
                            if (yes(col, "pk")) pk.add(quote(d, str(col, "name")));
                        }
                        if (!pk.isEmpty()) lines.add("PRIMARY KEY (" + String.join(", ", pk) + ")");
                        try (Statement st = d.createStatement()) {
                            st.execute("CREATE TABLE " + table(d, to, into, real) + " (" + String.join(", ", lines) + ")");
                        }
                        res.put("created", true);
                    }
                    Map<String, String> targetCols = new HashMap<>();
                    try (ResultSet rs = tmd.getColumns(tw[0], tw[1], real, "%")) {
                        while (rs.next()) targetCols.put(rs.getString("COLUMN_NAME").toLowerCase(Locale.ROOT), rs.getString("COLUMN_NAME"));
                    }
                    List<String> src = new ArrayList<>(), dst = new ArrayList<>();
                    for (Object x : cols) {
                        String col = str(asMap(x), "name");
                        if (targetCols.containsKey(col.toLowerCase(Locale.ROOT))) {
                            src.add(quote(c, col));
                            dst.add(quote(d, targetCols.get(col.toLowerCase(Locale.ROOT))));
                        }
                    }
                    if (dst.isEmpty()) throw new IllegalArgumentException(t("aucune colonne en commun.", "no column in common."));
                    if (yes(req, "empty")) try (Statement st = d.createStatement()) {
                        st.executeUpdate("DELETE FROM " + table(d, to, into, real));
                    }
                    long n = 0;
                    try (Statement st = c.createStatement();
                         PreparedStatement ps = d.prepareStatement("INSERT INTO " + table(d, to, into, real) + " (" + String.join(", ", dst) + ") VALUES (" + String.join(", ", Collections.nCopies(dst.size(), "?")) + ")")) {
                        st.setFetchSize(1000);
                        try (ResultSet rs = st.executeQuery("SELECT " + String.join(", ", src) + " FROM " + table(c, type, from, name))) {
                            while (rs.next()) {
                                for (int i = 1; i <= dst.size(); i++) ps.setObject(i, portable(rs, i));
                                ps.addBatch();
                                if (++n % 500 == 0) {
                                    ps.executeBatch();
                                    if (late()) throw new IllegalStateException(t("trop longue pour les 120 s que Squadron laisse : rien n’a été copié.", "too long for the 120 s Squadron allows: nothing was copied."));
                                }
                            }
                        }
                        ps.executeBatch();
                    }
                    d.commit();
                    res.put("rows", n);
                } catch (Exception e) {
                    try {
                        d.rollback();
                    } catch (SQLException x) {
                        // The connection already ended the transaction.
                    }
                    res.put("error", message(e));
                    if (late()) partial = true;
                }
            }
        }
        if (!type.equals("sqlite") && !GUARD) c.rollback();
        Map<String, Object> r = ok();
        r.put("tables", out);
        r.put("partial", partial);
        return r;
    }

    static final String[] FIRST = {"Alice", "Bruno", "Camille", "David", "Emma", "Farid", "Gabrielle", "Hugo", "Inès", "Jules", "Karim", "Léa", "Malik", "Nina", "Oscar", "Paula", "Rose", "Samir", "Théo"};
    static final String[] LAST = {"Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent", "Lefebvre", "Michel", "Garcia", "Roux"};
    static final String[] CITY = {"Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Lille", "Bordeaux", "Rennes", "Strasbourg", "Montpellier", "Nice", "Grenoble"};
    static final String[] WORDS = {"alpha", "rapide", "solide", "projet", "client", "produit", "service", "tableau", "réseau", "système", "contrat", "rapport", "équipe", "valeur", "nouveau", "simple"};

    static Object fake(Map<String, Object> col, Random r, int i, List<Object> fk, long next) {
        String name = str(col, "name").toLowerCase(Locale.ROOT);
        String type = str(col, "type").toLowerCase(Locale.ROOT);
        if (fk != null) return fk.isEmpty() ? null : fk.get(r.nextInt(fk.size()));
        if (next > 0) return next + i;
        if (yes(col, "nullable") && !yes(col, "pk") && r.nextInt(10) == 0) return null;
        int max = type.matches(".*char.*\\((\\d+)\\).*") ? Integer.parseInt(type.replaceAll(".*\\((\\d+)\\).*", "$1")) : 0;
        if (type.matches("bool.*|bit.*|tinyint\\(1\\)")) return type.startsWith("tinyint") ? (Object) r.nextInt(2) : (Object) r.nextBoolean();
        if (type.matches("(big|small|tiny|medium)?int.*|int[248]|integer|.*serial|number\\(\\d+\\)")) {
            if (name.matches(".*(age).*")) return 18 + r.nextInt(63);
            if (name.matches(".*(year|annee).*")) return 1990 + r.nextInt(37);
            return 1 + r.nextInt(type.matches("small.*|tiny.*|int2") ? 100 : 1000);
        }
        if (type.matches("(numeric|decimal|number|money|float|double|real).*")) return java.math.BigDecimal.valueOf(r.nextInt(100_000), 2);
        long day = 86_400_000L, now = System.currentTimeMillis();
        if (type.matches("date")) return new java.sql.Date(now - (long) r.nextInt(1095) * day);
        if (type.matches("(timestamp|datetime).*")) return new Timestamp(now - (long) (r.nextDouble() * 1095 * day));
        if (type.matches("time.*")) return Time.valueOf(java.time.LocalTime.ofSecondOfDay(r.nextInt(86_400)));
        if (type.matches("uuid|uniqueidentifier")) return UUID.randomUUID().toString();
        if (type.matches("json.*")) return "{\"n\": " + i + "}";
        if (type.matches("bytea|.*blob|.*binary.*|raw|image")) {
            byte[] b = new byte[16];
            r.nextBytes(b);
            return b;
        }
        String first = FIRST[r.nextInt(FIRST.length)], last = LAST[r.nextInt(LAST.length)];
        String v;
        if (name.contains("mail")) v = java.text.Normalizer.normalize(first + "." + last + i, java.text.Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT) + "@example.com";
        else if (name.matches(".*(first|prenom).*")) v = first;
        else if (name.matches(".*(last|surname).*")) v = last;
        else if (name.matches(".*(name|nom).*")) v = first + " " + last;
        else if (name.matches(".*(city|ville).*")) v = CITY[r.nextInt(CITY.length)];
        else if (name.matches(".*(phone|tel|mobile).*")) v = String.format("+33 6 %02d %02d %02d %02d", r.nextInt(100), r.nextInt(100), r.nextInt(100), r.nextInt(100));
        else if (name.matches(".*(url|site|link).*")) v = "https://example.com/" + i;
        else if (name.matches(".*(zip|postal).*")) v = String.format("%05d", 1000 + r.nextInt(94_000));
        else if (name.matches(".*(address|adresse|street|rue).*")) v = (1 + r.nextInt(120)) + " rue " + LAST[r.nextInt(LAST.length)];
        else if (name.matches(".*(code|ref|sku).*")) v = Long.toString(Long.MAX_VALUE / 2 + r.nextInt(Integer.MAX_VALUE), 36).toUpperCase(Locale.ROOT).substring(0, 8);
        else if (name.matches(".*(desc|comment|note|body|content|text).*")) v = String.join(" ", r.ints(10, 0, WORDS.length).mapToObj(k -> WORDS[k]).toList()) + ".";
        else v = WORDS[r.nextInt(WORDS.length)] + " " + WORDS[r.nextInt(WORDS.length)] + " " + i;
        if (yes(col, "pk")) v = Long.toString(System.nanoTime() % 1_000_000, 36) + i;
        return max > 0 && v.length() > max ? v.substring(0, max) : v;
    }

    static Map<String, Object> generate(Connection c, String type, Map<String, Object> req) throws Exception {
        String schema = str(req, "schema"), table = str(req, "table");
        int count = Math.max(1, Math.min(num(req, "count", 100), 10_000));
        boolean preview = yes(req, "preview");
        if (preview) count = Math.min(count, 20);
        Map<String, Object> info = columns(c, type, schema, table);
        Map<String, List<Object>> fks = new HashMap<>();
        for (Object o : asList(info.get("foreignKeys"))) {
            Map<String, Object> k = asMap(o);
            List<Object> values = new ArrayList<>();
            try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery(page(type, "SELECT DISTINCT " + quote(c, str(k, "refColumn")) + " FROM " + table(c, type, str(k, "refSchema"), str(k, "refTable")) + " ORDER BY 1", true, 1000, 0))) {
                while (rs.next()) values.add(rs.getObject(1));
            }
            fks.put(str(k, "column"), values);
        }
        List<Map<String, Object>> cols = new ArrayList<>();
        Map<String, Long> next = new HashMap<>();
        for (Object o : asList(info.get("columns"))) {
            Map<String, Object> col = asMap(o);
            if (yes(col, "auto") || yes(col, "generated")) continue;
            cols.add(col);
            if (yes(col, "pk") && !fks.containsKey(str(col, "name")) && str(col, "type").toLowerCase(Locale.ROOT).matches(".*int.*|number.*|numeric.*")) {
                try (Statement st = c.createStatement(); ResultSet rs = st.executeQuery("SELECT MAX(" + quote(c, str(col, "name")) + ") FROM " + table(c, type, schema, table))) {
                    next.put(str(col, "name"), (rs.next() ? rs.getLong(1) : 0) + 1);
                }
            }
        }
        if (cols.isEmpty()) throw new IllegalArgumentException(t("Aucune colonne à remplir : elles sont toutes automatiques.", "No column to fill: they are all automatic."));
        for (var e : fks.entrySet()) {
            Map<String, Object> col = cols.stream().filter(x -> str(x, "name").equals(e.getKey())).findFirst().orElse(null);
            if (col != null && e.getValue().isEmpty() && !yes(col, "nullable")) throw new IllegalArgumentException(t("La colonne " + e.getKey() + " référence une table vide : remplissez-la d’abord.", "Column " + e.getKey() + " references an empty table: fill it first."));
        }
        Random r = new Random();
        List<String> names = new ArrayList<>();
        for (Map<String, Object> col : cols) names.add(str(col, "name"));
        Map<String, Object> res = ok();
        if (preview) {
            List<Object> rows = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                List<Object> row = new ArrayList<>();
                for (Map<String, Object> col : cols) {
                    Object v = fake(col, r, i, fks.get(str(col, "name")), next.getOrDefault(str(col, "name"), 0L));
                    row.add(v == null ? null : v instanceof byte[] b ? Map.of("cut", t("(binaire, ", "(binary, ") + b.length + t(" octets)", " bytes)")) : String.valueOf(v));
                }
                rows.add(row);
            }
            res.put("columns", names.stream().map(x -> Map.of("name", x, "type", "")).toList());
            res.put("rows", rows);
            return res;
        }
        List<String> quoted = new ArrayList<>();
        for (String n : names) quoted.add(quote(c, n));
        c.setAutoCommit(false);
        try (PreparedStatement ps = c.prepareStatement("INSERT INTO " + table(c, type, schema, table) + " (" + String.join(", ", quoted) + ") VALUES (" + String.join(", ", Collections.nCopies(cols.size(), "?")) + ")")) {
            for (int i = 0; i < count; i++) {
                for (int j = 0; j < cols.size(); j++) ps.setObject(j + 1, fake(cols.get(j), r, i, fks.get(names.get(j)), next.getOrDefault(names.get(j), 0L)));
                ps.addBatch();
                if ((i + 1) % 500 == 0) {
                    ps.executeBatch();
                    if (late()) throw new IllegalStateException(t("Trop long pour les 120 s que Squadron laisse : rien n’a été inséré.", "Too long for the 120 s Squadron allows: nothing was inserted."));
                }
            }
            ps.executeBatch();
            c.commit();
        } catch (Exception e) {
            c.rollback();
            throw e;
        }
        res.put("inserted", count);
        return res;
    }

    static Path outFile(Map<String, Object> req, String name, String ext) {
        Path dir = str(req, "dir").isEmpty() ? downloads() : Paths.get(home(str(req, "dir")));
        if (!Files.isDirectory(dir)) throw new IllegalArgumentException(t("Dossier introuvable : ", "Folder not found: ") + dir);
        String base = name.replaceAll("[^\\p{L}\\p{N}._-]+", "_");
        Path file = dir.resolve(base + "." + ext);
        for (int i = 2; Files.exists(file); i++) file = dir.resolve(base + "-" + i + "." + ext);
        return file;
    }

    static Map<String, Object> export(Connection c, String type, Map<String, Object> req) throws Exception {
        String format = str(req, "format");
        if (!List.of("csv", "tsv", "json", "sql", "md").contains(format)) throw new IllegalArgumentException(t("Format inconnu : ", "Unknown format: ") + format);
        char sep = str(req, "sep").equals(";") ? ';' : ',';
        String target = str(req, "table");
        String sql = str(req, "sql");
        if (sql.isEmpty()) sql = "SELECT *" + from(c, type, req) + orderBy(c, req);
        String into = target.isEmpty() ? quote(c, "resultat") : table(c, type, str(req, "schema"), target);
        Path file = outFile(req, str(req, "name").isEmpty() ? (target.isEmpty() ? "resultat" : target) : str(req, "name"), format);
        long count = 0;
        boolean partial = false;
        // Without autocommit, PostgreSQL reads with a cursor, 1000 rows at a time, instead of all at once.
        c.setAutoCommit(false);
        try (Statement st = c.createStatement()) {
            st.setFetchSize(1000);
            st.setQueryTimeout(left());
            try (ResultSet rs = st.executeQuery(sql);
                 Writer w = Files.newBufferedWriter(file, StandardCharsets.UTF_8, StandardOpenOption.CREATE_NEW)) {
                ResultSetMetaData md = rs.getMetaData();
                int n = md.getColumnCount();
                String[] names = new String[n];
                boolean[] num = new boolean[n];
                boolean[] bin = new boolean[n];
                for (int i = 0; i < n; i++) {
                    names[i] = md.getColumnLabel(i + 1);
                    num[i] = numeric(md.getColumnType(i + 1));
                    bin[i] = Set.of(Types.BINARY, Types.VARBINARY, Types.LONGVARBINARY, Types.BLOB).contains(md.getColumnType(i + 1));
                }
                List<String> quoted = new ArrayList<>();
                for (String name : names) quoted.add(quote(c, name));
                switch (format) {
                    case "csv" -> {
                        // Excel reads a ;-separated file as UTF-8 only with a byte order mark.
                        if (sep == ';') w.write('\uFEFF');
                        w.write(String.join(String.valueOf(sep), Arrays.stream(names).map(x -> csvField(x, sep)).toList()) + "\r\n");
                    }
                    case "tsv" -> w.write(String.join("\t", names) + "\n");
                    case "json" -> w.write("[");
                    case "md" -> w.write("| " + String.join(" | ", Arrays.stream(names).map(x -> x.replace("|", "\\|")).toList()) + " |\n|" + "---|".repeat(n) + "\n");
                    default -> { }
                }
                String[] v = new String[n];
                while (rs.next()) {
                    if (late()) {
                        partial = true;
                        break;
                    }
                    for (int i = 0; i < n; i++) v[i] = full(rs, i + 1);
                    StringBuilder line = new StringBuilder();
                    switch (format) {
                        case "csv" -> {
                            for (int i = 0; i < n; i++) line.append(i > 0 ? String.valueOf(sep) : "").append(csvField(v[i], sep));
                            line.append("\r\n");
                        }
                        case "tsv" -> {
                            for (int i = 0; i < n; i++) line.append(i > 0 ? "\t" : "").append(v[i] == null ? "" : v[i].replaceAll("[\t\r\n]", " "));
                            line.append('\n');
                        }
                        case "json" -> {
                            Map<String, Object> o = new LinkedHashMap<>();
                            for (int i = 0; i < n; i++) o.put(names[i], v[i] != null && num[i] && v[i].matches("-?\\d+(\\.\\d+)?([eE][+-]?\\d+)?") ? new RawNumber(v[i]) : v[i]);
                            line.append(count > 0 ? ",\n" : "\n").append(Json.write(o));
                        }
                        case "sql" -> {
                            line.append("INSERT INTO ").append(into).append(" (").append(String.join(", ", quoted)).append(") VALUES (");
                            for (int i = 0; i < n; i++) line.append(i > 0 ? ", " : "").append(bin[i] && v[i] != null ? binary(v[i], type) : sqlValue(v[i], num[i], type));
                            line.append(");\n");
                        }
                        default -> {
                            line.append('|');
                            for (int i = 0; i < n; i++) line.append(' ').append(v[i] == null ? "NULL" : v[i].replace("|", "\\|").replaceAll("\r?\n", "<br>")).append(" |");
                            line.append('\n');
                        }
                    }
                    w.write(line.toString());
                    count++;
                }
                if (format.equals("json")) w.write("\n]\n");
            }
        }
        Map<String, Object> r = ok();
        r.put("path", file.toString());
        r.put("rows", count);
        r.put("partial", partial);
        return r;
    }

    static String binary(String hex, String type) {
        String h = hex.substring(2);
        return switch (type) {
            case "postgresql" -> "'\\x" + h + "'";
            case "sqlite" -> "X'" + h + "'";
            case "oracle" -> "HEXTORAW('" + h + "')";
            default -> hex;
        };
    }

    record RawNumber(String text) {
        @Override
        public String toString() {
            return text;
        }
    }


    static List<List<String>> parseCsv(String text, char sep) {
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            if (quoted) {
                if (ch != '"') cur.append(ch);
                else if (i + 1 < text.length() && text.charAt(i + 1) == '"') {
                    cur.append('"');
                    i++;
                } else quoted = false;
            } else if (ch == '"') {
                quoted = true;
            } else if (ch == sep) {
                row.add(cur.toString());
                cur.setLength(0);
            } else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') i++;
                row.add(cur.toString());
                cur.setLength(0);
                if (!(row.size() == 1 && row.get(0).isEmpty())) rows.add(row);
                row = new ArrayList<>();
            } else {
                cur.append(ch);
            }
        }
        if (cur.length() > 0 || !row.isEmpty()) {
            row.add(cur.toString());
            rows.add(row);
        }
        return rows;
    }

    static char separator(String text) {
        int end = text.indexOf('\n');
        String head = end < 0 ? text : text.substring(0, end);
        char best = ',';
        long most = 0;
        for (char s : new char[] {',', ';', '\t'}) {
            long n = head.chars().filter(ch -> ch == s).count();
            if (n > most) {
                most = n;
                best = s;
            }
        }
        return best;
    }

    static Map<String, Object> importCsv(Connection c, String type, Map<String, Object> req) throws Exception {
        Object raw = req.get("csv");
        String text = raw == null ? "" : raw.toString();
        if (text.startsWith("\uFEFF")) text = text.substring(1);
        List<List<String>> rows = parseCsv(text, separator(text));
        if (rows.size() < 2) throw new IllegalArgumentException(t("Le fichier n’a aucune ligne sous son en-tête.", "The file has no line under its header."));
        String schema = str(req, "schema"), tableName = str(req, "table");
        String[] w = where(c, type, schema);
        Map<String, String> known = new HashMap<>();
        try (ResultSet rs = c.getMetaData().getColumns(w[0], w[1], tableName, "%")) {
            while (rs.next()) known.put(rs.getString("COLUMN_NAME").toLowerCase(Locale.ROOT), rs.getString("COLUMN_NAME"));
        }
        List<String> cols = new ArrayList<>();
        for (String head : rows.get(0)) {
            String real = known.get(head.trim().toLowerCase(Locale.ROOT));
            if (real == null) throw new IllegalArgumentException(t("Colonne inconnue dans l’en-tête : « ", "Unknown column in the header: “") + head + t(" ». Colonnes de la table : ", "”. Columns of the table: ") + String.join(", ", known.values()) + ".");
            cols.add(quote(c, real));
        }
        boolean emptyNull = !Boolean.FALSE.equals(req.get("emptyNull"));
        String sql = "INSERT INTO " + table(c, type, schema, tableName) + " (" + String.join(", ", cols) + ") VALUES (" + String.join(", ", Collections.nCopies(cols.size(), "?")) + ")";
        c.setAutoCommit(false);
        int from = 1;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            for (int r = 1; r < rows.size(); r++) {
                List<String> row = rows.get(r);
                if (row.size() != cols.size()) throw new IllegalArgumentException(t("Enregistrement ", "Record ") + r + t(" : ", ": ") + row.size() + t(" valeurs pour ", " values for ") + cols.size() + t(" colonnes. Rien n’a été importé.", " columns. Nothing was imported."));
                for (int i = 0; i < cols.size(); i++) bind(ps, i + 1, emptyNull && row.get(i).isEmpty() ? null : row.get(i));
                ps.addBatch();
                if (r % 500 == 0 || r == rows.size() - 1) {
                    if (late()) throw new IllegalStateException(t("Import trop long pour les 120 s que Squadron laisse : rien n’a été importé.", "Import too long for the 120 s Squadron allows: nothing was imported."));
                    ps.setQueryTimeout(left());
                    try {
                        ps.executeBatch();
                    } catch (SQLException e) {
                        throw new SQLException(t("Enregistrements ", "Records ") + from + t(" à ", " to ") + r + t(" : ", ": ") + message(e) + t(" Rien n’a été importé.", " Nothing was imported."), e);
                    }
                    from = r + 1;
                }
            }
            c.commit();
        } catch (Exception e) {
            c.rollback();
            throw e;
        }
        Map<String, Object> r = ok();
        r.put("inserted", rows.size() - 1);
        return r;
    }


    static void check(boolean ok, String what) {
        if (!ok) throw new AssertionError(what);
    }

    static void selfTest() throws Exception {
        check(mapType("varchar(80)", "oracle", "postgresql").equals("VARCHAR2(80)") && mapType("int4", "mysql", "postgresql").equals("int") && mapType("jsonb", "postgresql", "postgresql").equals("jsonb"), "map types");
        check(mapType("bool", "sqlserver", "postgresql").equals("bit") && mapType("text", "mysql", "postgresql").equals("longtext") && mapType("numeric(10,2)", "oracle", "mysql").equals("NUMBER(10,2)"), "map types 2");
        Map<String, Object> mail = new HashMap<>(Map.of("name", "email", "type", "varchar(40)", "nullable", false));
        Object fakeMail = fake(mail, new Random(1), 3, null, 0);
        check(String.valueOf(fakeMail).length() <= 40 && String.valueOf(fakeMail).matches("[a-z.]+3@example\\.com"), "fake email " + fakeMail);
        check("image/png".equals(mime(new byte[] {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10})), "png");
        check(mime("GIF89a".getBytes()) != null && mime("hello world!".getBytes()) == null, "gif");
        check(page("sqlserver", "SELECT * FROM t", false, 5, 10).endsWith("ORDER BY (SELECT NULL) OFFSET 10 ROWS FETCH NEXT 5 ROWS ONLY"), "mssql page");
        check(page("postgresql", "SELECT * FROM t", false, 5, 0).endsWith("LIMIT 5 OFFSET 0"), "pg page");
        check(near("You have an error in your SQL syntax; check the manual for the right syntax to use near 'form t where a = 1' at line 1", "select * form t where a = 1") == 9, "mysql near");
        check(near("near '' at line 1", "select * from") == 13, "mysql near end");
        check(near("[SQLITE_ERROR] SQL error or missing database (near \"selec\": syntax error)", "  selec 1") == 2, "sqlite near");
        check(near("no such table: x", "select * from x") == -1, "no near");
        check(named("Table 'shop.customerz' doesn't exist", "delete from customerz") == 12, "mysql table");
        check(named("(no such column: nope)", "select NOPE from t") == 7, "sqlite column");
        check(named("Invalid object name 'customerz'.", "update customerz set a = 1") == 7 && near("Incorrect syntax near '*'.", "selec * from t") == 6, "mssql positions");
        check(POSITION.matcher("ERROR: syntax error at or near \"form\"\n  Position\u00a0: 10").find(), "pg position fr");
        check(POSITION.matcher("ERROR: syntax error at or near \"form\"\n  Position: 10").find(), "pg position en");
        Object parsed = Json.parse("{\"a\":[1,2.5,-3,true,null,\"x\\\"y\\u00e9\\n\"],\"b\":{}}");
        check(Json.write(parsed).equals("{\"a\":[1,2.5,-3,true,null,\"x\\\"yé\\n\"],\"b\":{}}"), "json round trip: " + Json.write(parsed));
        check(fields("h\\:1:5432:db:u:p\\:w:x").equals(List.of("h:1", "5432", "db", "u", "p:w:x")), "pgpass fields");
        Path dir = Files.createTempDirectory("sq-db");
        Map<String, Object> conn = new LinkedHashMap<>(Map.of("type", "postgresql", "host", "db", "database", "app", "user", "me"));
        conn.put("ssh", Map.of("host", "bastion", "user", "deploy"));
        savePassword(dir, conn, "s:e\\cret");
        savePassword(dir, conn, "new:one");
        check("new:one".equals(readPassword(dir, conn)), "password replaced");
        check(Files.readAllLines(dir.resolve("pgpass")).size() == 1, "one line per connection");
        check(PosixFilePermissions.toString(Files.getPosixFilePermissions(dir.resolve("pgpass"))).equals("rw-------"), "pgpass is 600");
        Map<String, Object> other = new LinkedHashMap<>(conn);
        other.remove("ssh");
        check(readPassword(dir, other) == null, "another server never reads it");
        savePassword(dir, conn, null);
        check(readPassword(dir, conn) == null, "password forgotten");
        check(parseCsv("a;b\r\n\"x;\"\"y\";\n\n2;3", ';').equals(List.of(List.of("a", "b"), List.of("x;\"y", ""), List.of("2", "3"))), "csv parse");
        check(parseCsv("a,b\n\"multi\nline\",1", ',').get(1).get(0).equals("multi\nline"), "csv quoted newline");
        check(separator("a;b;c\n1,2") == ';' && separator("a\tb") == '\t' && separator("a") == ',', "csv separator");
        check(csvField("a\"b", ',').equals("\"a\"\"b\"") && csvField("plain", ';').equals("plain"), "csv field");
        check(sqlValue("it's \\", false, "mysql").equals("'it''s \\\\'") && sqlValue("it's \\", false, "postgresql").equals("'it''s \\'"), "sql literal");
        check(Json.write(Map.of("n", new RawNumber("1.5"))).equals("{\"n\":1.5}"), "raw number");
        check(binary("0xdead", "postgresql").equals("'\\xdead'") && binary("0xdead", "sqlite").equals("X'dead'") && binary("0xdead", "mysql").equals("0xdead"), "binary literal");
    }


    static final class Json {
        private final String s;
        private int i;

        private Json(String s) {
            this.s = s;
        }

        static Object parse(String s) {
            Json j = new Json(s);
            Object v = j.value();
            j.ws();
            if (j.i != s.length()) throw new IllegalArgumentException("JSON : texte en trop à " + j.i);
            return v;
        }

        private void ws() {
            while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
        }

        private Object value() {
            ws();
            if (i >= s.length()) throw new IllegalArgumentException("JSON incomplet");
            char c = s.charAt(i);
            if (c == '{') {
                i++;
                Map<String, Object> m = new LinkedHashMap<>();
                ws();
                if (s.charAt(i) == '}') { i++; return m; }
                while (true) {
                    ws();
                    String k = string();
                    ws();
                    expect(':');
                    m.put(k, value());
                    ws();
                    if (s.charAt(i) == ',') { i++; continue; }
                    expect('}');
                    return m;
                }
            }
            if (c == '[') {
                i++;
                List<Object> l = new ArrayList<>();
                ws();
                if (s.charAt(i) == ']') { i++; return l; }
                while (true) {
                    l.add(value());
                    ws();
                    if (s.charAt(i) == ',') { i++; continue; }
                    expect(']');
                    return l;
                }
            }
            if (c == '"') return string();
            if (s.startsWith("true", i)) { i += 4; return true; }
            if (s.startsWith("false", i)) { i += 5; return false; }
            if (s.startsWith("null", i)) { i += 4; return null; }
            int start = i;
            while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
            String n = s.substring(start, i);
            if (n.isEmpty()) throw new IllegalArgumentException("JSON : caractère inattendu à " + start);
            if (n.matches("-?\\d+") && n.length() < 18) return Long.parseLong(n);
            return Double.parseDouble(n);
        }

        private void expect(char c) {
            if (i >= s.length() || s.charAt(i) != c) throw new IllegalArgumentException("JSON : « " + c + " » attendu à " + i);
            i++;
        }

        private String string() {
            expect('"');
            StringBuilder b = new StringBuilder();
            while (true) {
                char c = s.charAt(i++);
                if (c == '"') return b.toString();
                if (c != '\\') { b.append(c); continue; }
                char e = s.charAt(i++);
                switch (e) {
                    case 'n' -> b.append('\n');
                    case 't' -> b.append('\t');
                    case 'r' -> b.append('\r');
                    case 'b' -> b.append('\b');
                    case 'f' -> b.append('\f');
                    case 'u' -> { b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; }
                    default -> b.append(e);
                }
            }
        }

        static String write(Object v) {
            StringBuilder b = new StringBuilder();
            write(b, v);
            return b.toString();
        }

        private static void write(StringBuilder b, Object v) {
            if (v == null) b.append("null");
            else if (v instanceof RawNumber r) b.append(r.text());
            else if (v instanceof Boolean || v instanceof Integer || v instanceof Long) b.append(v);
            else if (v instanceof Number n) b.append(Double.isFinite(n.doubleValue()) ? n.toString() : "null");
            else if (v instanceof Map<?, ?> m) {
                b.append('{');
                boolean first = true;
                for (var e : m.entrySet()) {
                    if (!first) b.append(',');
                    first = false;
                    write(b, String.valueOf(e.getKey()));
                    b.append(':');
                    write(b, e.getValue());
                }
                b.append('}');
            } else if (v instanceof Collection<?> l) {
                b.append('[');
                boolean first = true;
                for (Object o : l) {
                    if (!first) b.append(',');
                    first = false;
                    write(b, o);
                }
                b.append(']');
            } else {
                String s = v.toString();
                b.append('"');
                for (int k = 0; k < s.length(); k++) {
                    char c = s.charAt(k);
                    switch (c) {
                        case '"' -> b.append("\\\"");
                        case '\\' -> b.append("\\\\");
                        case '\n' -> b.append("\\n");
                        case '\r' -> b.append("\\r");
                        case '\t' -> b.append("\\t");
                        default -> {
                            if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                            else b.append(c);
                        }
                    }
                }
                b.append('"');
            }
        }
    }
}
