## 0.12.1 · 2026-12-10

- A new logo: a teal stack of disks, easier to tell apart from the blue Jira, Azure and Bitbucket ones.

## 0.12.0 · 2026-12-09

- Export… opens a card under its button: pick the format, then the folder in a tree of your home folder, without typing a path. The card then shows the file written, with a button to copy its path.
- The export folder you pick comes back at every export in the project, until you go back to Downloads.

## 0.11.0 · 2026-12-08

- The Databases button shows only in the projects that have a connection, new projects included, with nothing to hide by hand: tie a connection to a project in Extensions › Databases to bring the button there.

## 0.10.0 · 2026-12-07

- Tables and queries answer at once after the first one: on Linux and macOS each connection keeps its session and its SSH or Kubernetes tunnel open for 5 minutes, still read-only when it should be, and reconnects by itself when it was cut.

## 0.9.1 · 2026-12-07

- In the connection form, Delete, Duplicate, Test the connection and Save stay at the bottom of the page while you scroll, with the test result next to them.

## 0.9.0 · 2026-12-07

- While a table loads, its grid shows placeholder rows instead of the Loading… text, with the column names when they are already known.

## 0.8.2 · 2026-12-07

- In the connection form, the port, the SSH port and the timeout can be typed, not only changed with − and +.

## 0.8.1 · 2026-12-07

- A connection being typed in Extensions › Databases is kept: closing the page and coming back, or New connection from a project, brings back the form as you left it, without the password.

## 0.8.0 · 2026-12-07

- In the connection form, Projects moves to the bottom: the chosen projects as tags, a field that finds a project as you type, the list grouped by folder with an Add all button per group.
- With no connection yet, Extensions › Databases shows the PostgreSQL, MySQL and MariaDB logos and a single New connection button, without the search and project filter.

## 0.7.0 · 2026-12-07

- Connections now belong to Squadron, not to one project: Extensions › Databases, in the header, lists them all, with the projects each one is tied to, and holds the connection form.
- In a project, + ties an existing connection to it or opens that page on a new one, already tied to the project; ⋯ edits it there or removes it from the project.
- The connections saved in each project move to that page on their own, tied to the same projects.
- Needs Squadron 0.81.0.

## 0.6.0 · 2026-12-04

- New look, in Squadron's style: a tree with the PostgreSQL and MySQL/MariaDB logos, a padlock for read-only connections and a PROD badge, a home page with one card per connection, tabs tinted by their connection.
- Connections can be reordered by dragging them in the tree or on the home page, or with Move up / Move down.
- The connection form is split into sections (engine, identity, server, network access, encryption and timeouts), with switches instead of checkboxes.
- Databases, schemas, SSH hosts and keys, and Kubernetes contexts, namespaces, resources and ports are picked from lists read from the server or this computer. Encryption and timeout are no longer typed as parameters.
- In a table, "Filter" adds a condition from a column and one of its values; the WHERE and ORDER BY lines stay as they were. The footer switches between grid, value and record views.
- Saved connections keep working as before: their parameters become the new fields (encryption, timeout, default schema), MySQL/MariaDB ones without encryption stay unencrypted and the timeout stays 15 s; a parameter without a field is shown in the form and can be removed.
- The dashboard no longer refreshes on its own until you choose an interval.

## 0.5.0 · 2026-12-04

- Java is no longer needed: a native engine, built by the registry for Linux, macOS and Windows, talks to the databases. Saved passwords keep working.
- SQLite, SQL Server and Oracle are no longer supported: a connection of these types says so and can only be deleted.
- Connection parameters: `sslmode`, `connectTimeout`, `currentSchema` and `ApplicationName` for PostgreSQL, `sslMode`, `useSsl`, `trustServerCertificate` and `connectTimeout` for MySQL/MariaDB; any other one is refused with the list.
- Needs Squadron 0.80.0.

## 0.4.0 · 2026-11-24

- SQL Server and Oracle, with their JDBC drivers downloaded on first use; their reads run in a transaction that is always rolled back.
- `:name` parameters in queries: their values are asked before the run and remembered per connection.
- A server dashboard per connection: sessions, running queries, locks, cache, size and per-second rates, refreshed every few seconds.
- Full dumps with pg_dump or mysqldump, the computer's own or the official Docker image of the server's version; SQLite is copied with VACUUM INTO.
- Schema comparison, with the script that makes the other schema the same (removals stay commented out).
- Transfer tables between two databases, even of different engines, creating the missing tables.
- A data generator: plausible rows from the columns' names and types, foreign keys taken from existing rows.
- A visual query builder: tables joined by their foreign keys, columns, aggregates, conditions and sorting.
- Images stored as binary show in the value pane, and a console result taken from one table can be edited in place.
- Sensitive columns are masked: passwords, tokens, secrets, keys, IBANs and card numbers by their name, and any column from its right-click menu, remembered per connection.
- Automatic refresh of a table or of a console result, every 5 to 60 seconds, always read-only; it waits while you type, select rows or have changes pending, and never reruns a query on production.

## 0.3.0 · 2026-11-24

- Connect through Kubernetes: the extension runs `kubectl port-forward` to a service or pod for each query, with your own kubeconfig.
- A filter bar on tables: WHERE and ORDER BY with column completion, rows per page, first and last page, and Filter on a cell (=, <>, LIKE, IS NULL) added to the current filter.
- The database checks the console's queries without running them: syntax errors and unknown names are underlined, while typing or with Check.
- Materialized views can be refreshed from the tree, export works on views, and the DDL of partitioned tables, partitions and materialized views is complete.
- Settings in Squadron: connection colors, completion, query checking and rows per page.
- Errors from the engine and the database follow the system language, English or French.

## 0.2.0 · 2026-11-24

- A real SQL editor: colors, completion of tables and columns, search, Shift+Alt+F to format, several consoles per connection.
- Run the query under the cursor (Ctrl+Enter) or the whole script (Ctrl+Shift+Enter), in a transaction if you want, with an Output tab and one tab per result.
- Explain a query, and open ready-made queries: active sessions, locks, table sizes, unused indexes, server settings.
- Tables: sort by clicking a column, filter with a WHERE, count the rows, follow a foreign key to the row it points to.
- Edit rows in place: change a cell, set NULL, add, duplicate or delete rows, then submit them in one transaction after seeing the SQL.
- Copy rows as TSV, CSV, JSON, Markdown or SQL INSERT; export a whole result or table to a file without the 1,000-row limit.
- Import a CSV into a table, all or nothing.
- A value pane (JSON laid out) and a record view of one row at a time.
- Structure with foreign keys both ways, and the DDL of tables, views, functions and procedures.
- A diagram of each schema, which copies as Mermaid.
- A color per connection, on its tabs, in the tree and behind its consoles; production takes red when you tick it.
- A read-only option per connection.
- Right-click a table to generate SELECT, INSERT, UPDATE, DELETE, ALTER or DROP in the console.

## 0.1.0 · 2026-11-20

- First version: the databases of each project in a panel next to your agents, PostgreSQL, MySQL, MariaDB and SQLite.
- Connections through an SSH tunnel, with your own `ssh`, its config, keys and agent.
- Double-click a table to see its rows, page by page, and its structure: columns, keys, indexes and foreign keys.
- An SQL console per connection: the query under the cursor with Ctrl+Enter, and its history.
- A production connection asks before each query, runs reads read-only, and wants its name typed before a write.
- Passwords stay in a file only you can read, in the `.pgpass` format.
