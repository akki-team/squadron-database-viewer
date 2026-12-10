# Databases

The databases of each Squadron project next to your agents, in the spirit of an IDE's database view.

## Use

- **Extensions › Databases**, in Squadron's header, holds the connections of every project: add one (PostgreSQL or MySQL/MariaDB, direct, through an SSH tunnel or a Kubernetes port-forward), edit it, tie it to the projects that use it. Databases, schemas, SSH hosts and keys, and Kubernetes contexts are picked from lists.
- The **Databases** button shows in the toolbar of the projects that have a connection: tie one to a project in **Extensions › Databases** and the button appears there; untie its last one and the button leaves. Click it to browse the connections of its project. **+** ties an existing connection to the project or opens the Extensions page on a new one; **⋯** unties it. Drag connections to change their order in the project.
- **SQL** on a connection opens its console, **⋯** or a right-click gives a new console, a reload, edit or duplicate.
- In a console: completion of tables and columns, **Ctrl+Enter** runs the query under the cursor or the selection, **Ctrl+Shift+Enter** the whole script (optionally in one transaction), **Shift+Alt+F** formats. The database checks the queries without running them and underlines what it refuses: while you type, or with **Check** for a connection through SSH or Kubernetes. **Explain**, **History** and **Useful queries** (sessions, locks, sizes…) are in its bar. The **Output** tab lists each statement with its time, rows, notices and errors; each result set has its own tab.
- **Double-click** a table for its rows: type a **WHERE** and an **ORDER BY** (columns are completed), or click a column to sort; choose the rows per page, **Count**, go to the first or last page, right-click a cell to **Filter** on its value, follow a foreign key with **↗**. Double-click a cell to change it, then **Submit**: the SQL shows first and runs in one transaction. **Value** shows a cell in full, **Record view** one row at a time.
- **Copy** rows as TSV, CSV, JSON, Markdown or SQL INSERT. **Export…** writes a whole result or table to a file, without the 1,000-row limit, in a folder picked from your home folder and kept for the project (Downloads by default). **Import a CSV…** loads a file into a table, all or nothing.
- **Structure** and **DDL** tabs on each table, view and materialized view (refreshed from its menu); functions and procedures under **Routines**; **Diagram** on a schema.
- A query can hold `:name` parameters: their values are asked before it runs, as SQL (`42`, `'text'`, `NULL`), and kept per connection.
- A console result taken from a single table, with its whole primary key, is edited in place like a table. Images stored as binary show in the **Value** pane.
- Sensitive columns show `••••••`: passwords, tokens, secrets, keys, IBANs and card numbers are spotted by their name, and right-clicking a column header or cell masks or shows any column, remembered per connection. Copy and export still give the real values.
- **Auto** next to **Refresh** reloads a table, or reruns a console result, every 5 to 60 seconds. The rerun is always read-only, waits while you type, select rows or have changes pending, stops at the first error, and is not offered on production, which asks before each query.
- On a connection: **Dashboard** (sessions, running queries, locks, cache, size and rates, refreshed every few seconds) and **Dump…**. On a schema: **Visual query builder**, **Compare…** (with the script that makes the other schema the same), **Transfer…** (tables copied to another connection, created if missing) and **Dump…**. On a table: **Generate data…**.
- **Settings › Extensions › Databases** turns off the connection colors, the completion or the query checking, and sets the rows per page.
- Turn on **Production database** on a connection: every query asks first, reads run on a read-only connection, and a write needs the connection's name typed. **Read-only** makes every query go through a read-only connection.

## What it asks Squadron for

- **Run `./bin/sq-db-<platform>`**: the engine, a native program built by the registry from `engine/` for Linux, macOS and Windows (x64 and arm64), talks to the databases, since an extension cannot open a network connection itself. It receives the password typed in the connection form on its standard input. For an SSH tunnel the engine starts your own `ssh -N -L`, so `~/.ssh/config`, your keys and your agent work as in a terminal. For Kubernetes it starts your own `kubectl port-forward`, with your kubeconfig and its sign-in plugins. On Linux and macOS, the engine then stays in the background for each connection, with its session and tunnel open, so that the next queries answer at once; the panel's requests reach it only through a socket in the extension's data folder that only you can open, and stops with its tunnel after 5 minutes without a query. **Dump…** starts your own `pg_dump`, `mariadb-dump` or `mysqldump`; when there is none, or it is older than the server, it runs the official `postgres`, `mariadb` or `mysql` Docker image of the server's version (`docker run --rm --network host`), which Docker downloads the first time. A new SSH server's key is accepted at first use and kept in the extension's data folder; your `~/.ssh/known_hosts` is only read, and a changed key is refused. **Export…** writes its file in the folder you pick, or your Downloads folder; to let you pick it, the engine lists the names of the folders under your home folder, hidden ones aside.
- **Connection parameters**: PostgreSQL takes `sslmode` (`disable`, `prefer` by default, `require`, `verify-ca`, `verify-full`), `connectTimeout` (seconds), `currentSchema` and `ApplicationName`; MySQL/MariaDB takes `sslMode` (`disable` by default, `trust`, `verify-ca`, `verify-full`), `useSsl`, `trustServerCertificate` and `connectTimeout` (milliseconds). `prefer`, `require` and `trust` encrypt without checking the certificate.
- **See your projects** (`projects: read`): the Databases page of the Extensions menu lists your projects, with their folder, so that each connection can be tied to the projects that use it. The extension already sees folders through `exec`.
- **Name the projects that show the button** (`agents: read`): the Databases button shows only in the projects one of the connections is tied to.
- **Passwords** go to `pgpass` in the extension's data folder, readable by you alone (600), never to Squadron's storage.

The connections are in the extension's storage, shared by all projects, each with the folders of the projects it belongs to. The consoles' text and their history are kept per connection, the open tabs per project.

## Build

```sh
rustup target add wasm32-wasip2
cargo test
cargo build --release --target wasm32-wasip2
(cd ui && npm install && node split.check.mjs && npm run build)   # the SQL editor, into panel/editor.js
./build-engine.sh   # the engine for this computer, into bin/ (git-ignored)
./engine/test-live.sh   # the engine's tests, against PostgreSQL, MariaDB and MySQL in Docker
```

Then in Squadron: Settings › Extensions › Add an extension › A folder on this computer, and choose this folder.

A tag `v*` publishes through the registry, which builds the engine for every system: never commit `bin/`.
