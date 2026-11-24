const me = Math.random().toString(36).slice(2)
const fr = (navigator.language || '').toLowerCase().startsWith('fr')

const S = {
  connections: ['Connexions', 'Connections'], add: ['Nouvelle connexion', 'New connection'], filter: ['Filtrer', 'Filter'],
  empty: ['Aucune connexion pour ce projet.', 'No connection for this project.'], loading: ['Chargement…', 'Loading…'],
  running: ['Exécution… (Squadron l’arrête au bout de 120 s)', 'Running… (Squadron stops it after 120 s)'],
  console: ['Console SQL', 'SQL console'], newConsole: ['Nouvelle console', 'New console'], edit: ['Modifier la connexion', 'Edit connection'],
  duplicate: ['Dupliquer', 'Duplicate'], refresh: ['Recharger', 'Reload'], diagram: ['Diagramme', 'Diagram'],
  noTable: ['Aucune table.', 'No table.'], routines: ['Routines', 'Routines'], rows: ['Données', 'Data'], structure: ['Structure', 'Structure'],
  ddl: ['DDL', 'DDL'], run: ['Exécuter', 'Run'], runAll: ['Tout exécuter', 'Run all'], explain: ['Plan', 'Explain'], format: ['Formater', 'Format'],
  runHint: ['Ctrl+Entrée : la requête sous le curseur ou la sélection · Ctrl+Maj+Entrée : tout · Maj+Alt+F : formater', 'Ctrl+Enter: the query under the cursor or the selection · Ctrl+Shift+Enter: all · Shift+Alt+F: format'],
  transaction: ['Dans une transaction', 'In a transaction'], transactionHint: ['Tout est annulé si une requête échoue', 'All is rolled back if a query fails'],
  history: ['Historique', 'History'], templates: ['Requêtes utiles', 'Useful queries'], prod: ['PROD', 'PROD'], ro: ['LECTURE', 'READ-ONLY'],
  prodBanner: ['Base de production : chaque requête demande confirmation, et une écriture le nom de la connexion.', 'Production database: every query asks first, and a write the connection’s name.'],
  confirmRead: [(n) => `Lancer sur la production « ${n} » ? Les lectures passent par une connexion en lecture seule.`, (n) => `Run on production “${n}”? Reads go through a read-only connection.`],
  confirmWrite: [(n) => `Écriture sur la production : tapez « ${n} » pour confirmer.`, (n) => `Write on production: type “${n}” to confirm.`],
  confirmPlain: ['Lancer ces requêtes ?', 'Run these queries?'],
  go: ['Confirmer', 'Confirm'], cancel: ['Annuler', 'Cancel'], output: ['Sortie', 'Output'], result: ['Résultat', 'Result'],
  lines: [(n, ms) => `${n} ligne${n > 1 ? 's' : ''}${ms != null ? ` · ${ms} ms` : ''}`, (n, ms) => `${n} row${n > 1 ? 's' : ''}${ms != null ? ` · ${ms} ms` : ''}`],
  limited: [' · limitées à 1 000 (exporte pour tout avoir)', ' · limited to 1,000 (export to get all)'],
  updated: [(n) => `${n} ligne${n > 1 ? 's' : ''} touchée${n > 1 ? 's' : ''}`, (n) => `${n} row${n > 1 ? 's' : ''} affected`],
  done: ['Exécutée.', 'Done.'], rolledBack: ['Erreur : tout le script a été annulé (transaction).', 'Error: the whole script was rolled back (transaction).'],
  stopped: ['Arrêté à cette erreur ; les requêtes d’avant sont validées.', 'Stopped at this error; the queries before it are committed.'],
  name: ['Nom', 'Name'], type: ['Type', 'Type'], host: ['Hôte', 'Host'], port: ['Port', 'Port'], database: ['Base', 'Database'], user: ['Utilisateur', 'User'],
  password: ['Mot de passe', 'Password'], unchanged: ['inchangé', 'unchanged'], file: ['Fichier SQLite', 'SQLite file'], params: ['Paramètres JDBC', 'JDBC parameters'],
  paramsHint: ['Facultatif, comme sslmode=require', 'Optional, like sslmode=require'], ssh: ['Passer par un tunnel SSH', 'Through an SSH tunnel'],
  sshHost: ['Hôte SSH (ou nom de ~/.ssh/config)', 'SSH host (or a name of ~/.ssh/config)'], sshPort: ['Port SSH', 'SSH port'], sshUser: ['Utilisateur SSH', 'SSH user'],
  sshKey: ['Clé (facultative, sinon votre config et votre agent SSH)', 'Key (optional, else your SSH config and agent)'],
  prodBox: ['Base de production : demander avant chaque requête, et le nom de la connexion pour écrire', 'Production database: ask before each query, and the connection’s name to write'],
  roBox: ['Lecture seule : tout passe par une connexion qui refuse les écritures', 'Read-only: everything goes through a connection that refuses writes'],
  test: ['Tester la connexion', 'Test the connection'], save: ['Enregistrer', 'Save'], remove: ['Supprimer', 'Delete'], confirmRemove: ['Confirmer la suppression', 'Confirm deletion'],
  connected: [(s) => `Connecté : ${s}`, (s) => `Connected: ${s}`],
  passwordHint: ['Gardé dans un fichier lisible par vous seul, au format .pgpass, jamais dans les données de Squadron.', 'Kept in a file only you can read, in the .pgpass format, never in Squadron’s data.'],
  column: ['Colonne', 'Column'], nullable: ['Null', 'Null'], default: ['Défaut', 'Default'], comment: ['Commentaire', 'Comment'], indexes: ['Index', 'Indexes'],
  fks: ['Clés étrangères', 'Foreign keys'], refBy: ['Référencée par', 'Referenced by'], unique: ['unique', 'unique'],
  page: [(a, b, n) => `Lignes ${a} à ${b}${n != null ? ` sur ${n}` : ''}`, (a, b, n) => `Rows ${a} to ${b}${n != null ? ` of ${n}` : ''}`],
  count: ['Compter', 'Count'], prev: ['‹', '‹'], next: ['›', '›'], where: ['condition, puis Entrée', 'condition, then Enter'], orderBy: ['colonnes, puis Entrée', 'columns, then Enter'],
  clear: ['Effacer', 'Clear'], clearFilters: ['Effacer les filtres', 'Clear the filters'], pageSize: ['Lignes par page', 'Rows per page'],
  perPage: [(n) => `${n} par page`, (n) => `${n} per page`], first: ['Première page', 'First page'], last: ['Dernière page', 'Last page'],
  check: ['Vérifier', 'Check'], checkHint: ['Fait analyser les requêtes par la base sans les exécuter', 'Has the database parse the queries without running them'],
  checking: ['Vérification…', 'Checking…'], checkOk: ['✓ La base accepte ces requêtes', '✓ The database accepts these queries'],
  checkErrors: [(n) => `${n} problème${n > 1 ? 's' : ''} relevé${n > 1 ? 's' : ''} par la base`, (n) => `${n} problem${n > 1 ? 's' : ''} found by the database`],
  checkFailed: [(m) => `Vérification impossible\u00a0: ${m}`, (m) => `Could not check: ${m}`],
  tunnel: ['Tunnel', 'Tunnel'], noTunnel: ['Aucun (connexion directe)', 'None (direct connection)'],
  k8sContext: ['Contexte', 'Context'], k8sCurrent: ['contexte courant', 'current context'], k8sNamespace: ['Namespace', 'Namespace'],
  k8sResource: ['Ressource', 'Resource'], k8sPort: ['Port dans le pod', 'Port in the pod'],
  k8sHint: ['L’extension lance kubectl port-forward avec votre configuration (~/.kube/config) le temps de chaque requête.', 'The extension runs kubectl port-forward with your own configuration (~/.kube/config) for each query.'],
  addRow: ['+ Ligne', '+ Row'], dupRow: ['Dupliquer', 'Duplicate'], delRows: ['Supprimer', 'Delete'], submit: [(n) => `Valider (${n})`, (n) => `Submit (${n})`],
  revert: ['Annuler les modifications', 'Revert'], noPk: ['Sans clé primaire, cette table se modifie depuis la console.', 'Without a primary key, change this table from the console.'],
  readonlyConn: ['Connexion en lecture seule.', 'Read-only connection.'], pendingFirst: ['Validez ou annulez d’abord vos modifications.', 'Submit or revert your changes first.'],
  preview: ['Requêtes qui seront lancées, dans une transaction :', 'Queries that will run, in one transaction:'], saved: [(n) => `${n} modification${n > 1 ? 's' : ''} enregistrée${n > 1 ? 's' : ''}.`, (n) => `${n} change${n > 1 ? 's' : ''} saved.`],
  copy: ['Copier', 'Copy'], copied: ['Copié', 'Copied'], copyAs: ['Copier comme', 'Copy as'], export: ['Exporter…', 'Export…'], import: ['Importer un CSV…', 'Import a CSV…'],
  record: ['Vue fiche', 'Record view'], grid: ['Vue grille', 'Grid view'], value: ['Valeur', 'Value'], find: ['Chercher dans le résultat', 'Find in result'],
  setNull: ['Mettre à NULL', 'Set NULL'], apply: ['Appliquer', 'Apply'], copyValue: ['Copier la valeur', 'Copy the value'], copyRow: ['Copier la ligne', 'Copy the row'],
  filterBy: ['Filtrer', 'Filter'], openRef: ['Ouvrir la ligne référencée', 'Open the referenced row'],
  copyManual: ['Le panneau n’a pas accès au presse-papiers : le texte est sélectionné, Ctrl+C pour le copier.', 'The panel cannot reach the clipboard: the text is selected, press Ctrl+C.'],
  exportTitle: ['Exporter tout le résultat, sans la limite de 1 000 lignes', 'Export the whole result, without the 1,000-row limit'],
  folder: ['Dossier (vide : Téléchargements)', 'Folder (empty: Downloads)'], fileName: ['Nom du fichier', 'File name'], doExport: ['Exporter', 'Export'],
  exported: [(p, n, part) => `${n} lignes écrites dans ${p}${part ? ' (arrêté à 105 s : fichier partiel)' : ''}`, (p, n, part) => `${n} rows written to ${p}${part ? ' (stopped at 105 s: partial file)' : ''}`],
  importTitle: ['Importer un CSV dans cette table : en-tête = noms des colonnes, séparateur deviné, tout ou rien', 'Import a CSV into this table: header = column names, separator guessed, all or nothing'],
  pasteCsv: ['…ou collez le contenu ici', '…or paste its content here'], emptyNull: ['Champ vide = NULL', 'Empty field = NULL'], doImport: ['Importer', 'Import'],
  imported: [(n) => `${n} lignes importées.`, (n) => `${n} rows imported.`], tooBig: ['Fichier de plus de 8 Mo : demandez l’import à un agent.', 'File over 8 MB: ask an agent for the import.'],
  generate: ['Générer en SQL', 'Generate SQL'], openData: ['Ouvrir les données', 'Open the data'], copyName: ['Copier le nom', 'Copy the name'],
  truncate: ['Vider la table…', 'Empty the table…'], drop: ['Supprimer…', 'Drop…'], addColumn: ['Ajouter une colonne…', 'Add a column…'], addIndex: ['Créer un index…', 'Create an index…'], refreshMat: ['Rafraîchir la vue matérialisée…', 'Refresh the materialized view…'],
  openConsole: ['Ouvrir dans la console', 'Open in the console'], welcome: ['Double-cliquez une table dans l’arbre, ou ouvrez une console SQL.', 'Double-click a table in the tree, or open an SQL console.'],
  zoomIn: ['Zoom +', 'Zoom +'], zoomOut: ['Zoom −', 'Zoom −'], mermaid: ['Copier en Mermaid', 'Copy as Mermaid'], moreCols: [(n) => `+ ${n} colonnes`, (n) => `+ ${n} columns`],
  noTables: ['Aucune table dans ce schéma.', 'No table in this schema.'], auto: ['auto', 'auto'], defaultValue: ['DÉFAUT', 'DEFAULT'],
  fkHint: ['Ouvrir la ligne référencée', 'Open the referenced row'],
  sessions: ['Sessions actives', 'Active sessions'], locks: ['Verrous', 'Locks'], sizes: ['Tailles des tables', 'Table sizes'], unused: ['Index jamais utilisés', 'Unused indexes'],
  settings: ['Paramètres du serveur', 'Server settings'], version: ['Version du serveur', 'Server version'], kill: ['Arrêter une requête', 'Stop a query'],
  integrity: ['Vérifier l’intégrité', 'Check integrity'], objects: ['Objets de la base', 'Database objects'], status: ['Statut du serveur', 'Server status'],
  cutValue: ['Valeur coupée ou binaire : non modifiable ici.', 'Cut or binary value: not editable here.'], cutKey: ['Clé coupée ou binaire : modifiez cette ligne depuis la console.', 'Cut or binary key: change this row from the console.'],
  copyCols: ['Copier les noms des colonnes', 'Copy the column names'], cutNote: ['valeur coupée à 2 000 caractères', 'value cut to 2,000 characters'],
  close: ['Fermer', 'Close'], color: ['Couleur des onglets et de l’arbre', 'Colour of the tabs and the tree'], noColor: ['Aucune', 'None'], firstCol: ['Valeurs de la 1re colonne (IN …)', 'Values of the first column (IN …)'], colNames: ['Noms des colonnes', 'Column names'],
  dump: ['Dump', 'Dump'], dashboard: ['Tableau de bord', 'Dashboard'], transfer: ['Transférer', 'Transfer'], compare: ['Comparer', 'Compare'],
  builder: ['Éditeur visuel de requêtes', 'Visual query builder'], generate2: ['Générer des données', 'Generate data'],
  downloads: ['Téléchargements', 'Downloads'], all: ['Toutes', 'All'], none: ['Rien pour l’instant.', 'Nothing right now.'], never: ['jamais', 'never'],
  takeOut: ['Retirer', 'Remove'], previewBtn: ['Aperçu', 'Preview'], notEditable: ['Colonne calculée\u00a0: elle ne se modifie pas.', 'Computed column: it cannot be changed.'],
  editableFrom: [(t) => `Modifiable\u00a0: les lignes viennent de ${t}`, (t) => `Editable: the rows come from ${t}`],
  paramsAsk: ['Valeurs des paramètres, en SQL tel quel (42, \'texte\', NULL)\u00a0:', 'Parameter values, as SQL (42, \'text\', NULL):'],
  dumpHint: ['Le dump passe par pg_dump ou mysqldump\u00a0: celui du poste s’il convient, sinon l’image Docker officielle de la même version que le serveur.', 'The dump goes through pg_dump or mysqldump: this computer’s if it fits, otherwise the official Docker image of the server’s version.'],
  dumpSqlite: ['Une copie cohérente du fichier SQLite (VACUUM INTO), même pendant que la base sert.', 'A consistent copy of the SQLite file (VACUUM INTO), even while the database is in use.'],
  dumpNone: ['Pas de dump intégré pour Oracle ni SQL Server\u00a0: utilisez Data Pump (expdp) ou sqlpackage.', 'No built-in dump for Oracle or SQL Server: use Data Pump (expdp) or sqlpackage.'],
  dumpWhat: ['Contenu', 'Content'], dumpAll: ['Structure et données', 'Structure and data'], dumpSchema: ['Structure seule', 'Structure only'], dumpData: ['Données seules', 'Data only'],
  dumpGo: ['Lancer le dump', 'Start the dump'], dumped: [(f, b, tool) => `Dump écrit\u00a0: ${f} (${b}, ${tool})`, (f, b, tool) => `Dump written: ${f} (${b}, ${tool})`],
  refreshEvery: ['Actualiser toutes les', 'Refresh every'],
  tablesToCopy: ['Tables à copier', 'Tables to copy'], targetConn: ['Vers la connexion', 'To the connection'], targetSchema: ['Schéma cible', 'Target schema'],
  createMissing: ['Créer les tables absentes de la cible', 'Create the tables missing in the target'], emptyFirst: ['Vider les tables cibles avant la copie', 'Empty the target tables before copying'],
  transferHint: ['Les lignes vont dans les tables de même nom, colonne par colonne de même nom. Chaque table est copiée en entier ou pas du tout, en 120\u00a0s au plus.', 'Rows go into the tables of the same name, column by column of the same name. Each table is copied whole or not at all, within 120 s.'],
  transferGo: ['Copier les données', 'Copy the data'], copied: [(n) => `${n} ligne${n > 1 ? 's' : ''} copiée${n > 1 ? 's' : ''}`, (n) => `${n} row${n > 1 ? 's' : ''} copied`],
  created: ['table créée', 'table created'], partialTransfer: ['Temps écoulé\u00a0: certaines tables n’ont pas été copiées.', 'Out of time: some tables were not copied.'],
  compareHint: ['Compare les tables et les colonnes de ce schéma avec un autre, puis écrit le script qui rend l’autre identique. Les suppressions restent en commentaire.', 'Compares the tables and columns of this schema with another one, then writes the script that makes the other one the same. Removals stay commented out.'],
  compareWith: ['Comparer avec', 'Compare with'], compareGo: ['Comparer', 'Compare'], openScript: [(n) => `Ouvrir le script dans une console de ${n}`, (n) => `Open the script in a console of ${n}`],
  sameSchemas: ['Mêmes tables, mêmes colonnes.', 'Same tables, same columns.'],
  compareDialects: ['Deux moteurs différents\u00a0: leurs noms de types diffèrent même pour une colonne équivalente, et le script reprend les types de la source.', 'Two different engines: their type names differ even for an equivalent column, and the script uses the source’s types.'], tableLabel: ['table', 'table'],
  migrationFor: [(n, s) => `Rendre ce schéma identique à ${n} › ${s}`, (n, s) => `Make this schema the same as ${n} › ${s}`],
  sqliteRebuild: [(t, c) => `SQLite ne modifie pas une colonne\u00a0: recréez ${t} pour changer ${c}`, (t, c) => `SQLite cannot change a column: rebuild ${t} to change ${c}`],
  addTable: ['Ajouter une table', 'Add a table'], sqlValue: ['valeur SQL', 'SQL value'], condition: ['Condition', 'Condition'], sortBy: ['Tri', 'Sort'],
  maxRows: ['Lignes au plus', 'Rows at most'], toConsole: ['Ouvrir dans une console', 'Open in a console'],
  generateHint: ['Des lignes vraisemblables selon le nom et le type des colonnes, les clés étrangères prises parmi les lignes existantes. Tout ou rien, dans une transaction.', 'Plausible rows from the columns’ names and types, foreign keys picked among existing rows. All or nothing, in one transaction.'],
  rowsCount: ['Nombre de lignes', 'Number of rows'], generateGo: ['Insérer', 'Insert'],
  generateWhat: [(n, t) => `Insérer ${n} lignes générées dans ${t}`, (n, t) => `Insert ${n} generated rows into ${t}`],
  generated: [(n) => `${n} lignes insérées.`, (n) => `${n} rows inserted.`],
  mask: [(c) => `Masquer la colonne ${c}`, (c) => `Mask the ${c} column`], unmask: [(c) => `Afficher la colonne ${c}`, (c) => `Show the ${c} column`],
  maskedHint: ['Colonne masquée\u00a0: clic droit pour l’afficher', 'Masked column: right-click to show it'],
  maskedEdit: ['Colonne masquée\u00a0: affichez-la d’abord (clic droit).', 'Masked column: show it first (right-click).'],
  autoRefresh: ['Actualisation automatique', 'Automatic refresh'], autoOff: ['Auto\u00a0: non', 'Auto: off'], autoEvery: [(s) => `Auto\u00a0: ${s} s`, (s) => `Auto: ${s} s`],
  autoHint: ['Actualisation automatique, en lecture seule. Elle attend pendant une saisie, une sélection de lignes ou des modifications en attente.', 'Automatic refresh, read-only. It waits while you type, while rows are selected or while changes are pending.'],
}
const L = (k, ...a) => {
  const v = S[k][fr ? 0 : 1]
  return typeof v === 'function' ? v(...a) : v
}

const TYPES = { postgresql: 'PostgreSQL', mysql: 'MySQL / MariaDB', sqlite: 'SQLite', sqlserver: 'SQL Server', oracle: 'Oracle' }
const PORTS = { postgresql: '5432', mysql: '3306', sqlserver: '1433', oracle: '1521' }
const COLORS = {
  red: ['Rouge', 'Red', '#F87171'], orange: ['Orange', 'Orange', '#FB923C'], yellow: ['Jaune', 'Yellow', '#E3B341'], green: ['Vert', 'Green', '#7CC47C'],
  teal: ['Turquoise', 'Teal', '#3CC39A'], blue: ['Bleu', 'Blue', '#4FA3E0'], violet: ['Violet', 'Violet', '#A78BFA'], grey: ['Gris', 'Grey', '#A8A29E'],
}
const OPT = { colors: true, completion: true, check: 'auto', 'page-size': 200, ...(window.squadron?.options || {}) }
const tone = (c) => (OPT.colors && c && COLORS[c.color] ? COLORS[c.color][2] : null)
const pageSize = (t) => t?.limit || Math.max(10, Math.min(1000, Number(OPT['page-size']) || 200))
const tunneled = (c) => !!(c && ((c.ssh && c.ssh.host) || (c.k8s && c.k8s.resource)))

const send = (type, extra = {}) => squadron.send({ ...extra, type, to: me, lang: fr ? 'fr' : 'en' })

const state = { conns: null, trees: {}, open: {}, tabs: [], active: null, filter: '', selected: '', consoles: {}, schemas: {}, menu: null, pending: [], masks: {} }
const MASK = '••••••'
const SECRET = /password|passwd|secret|token|apikey|privatekey|credential|iban|creditcard|cardnumber/
const SECRET_WORD = /^(pwd|pass|otp|totp|ssn|cvv|cvc|salt|pin)$/

// Secrets by column name; any column can be masked or shown from its menu, per connection.
function masked(id, name) {
  const set = state.masks[id]?.[name]
  if (set != null) return set
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().split(/[^a-z0-9]+/)
  return SECRET.test(words.join('')) || words.some((w) => SECRET_WORD.test(w))
}
const editors = new Map()
let uiTimer = 0


function h(tag, props = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (['className', 'value', 'checked', 'disabled', 'title', 'placeholder', 'type', 'spellcheck', 'tabIndex', 'readOnly'].includes(k)) el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''))
  return el
}

function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (v != null) el.setAttribute(k, v)
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false))
  return el
}

const conn = (id) => (state.conns || []).find((c) => c.id === id)
const tab = (key) => state.tabs.find((t) => t.key === key)
const dialect = (id) => conn(id)?.type || 'postgresql'

function qi(id, name) {
  return dialect(id) === 'mysql' ? '`' + name.replace(/`/g, '``') + '`' : '"' + name.replace(/"/g, '""') + '"'
}
function qt(id, schema, table) {
  return dialect(id) === 'sqlite' || !schema ? qi(id, table) : qi(id, schema) + '.' + qi(id, table)
}
const lit = (v) => (v == null ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'")
const plain = (v) => (v == null ? null : typeof v === 'object' ? v.cut : v)
const isNum = (type) => /int|serial|numeric|decimal|real|double|float|money|number/i.test(type || '')

function toast(text) {
  const el = h('div', { className: 'toast' }, text)
  document.body.append(el)
  setTimeout(() => el.remove(), 1800)
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    return toast(L('copied'))
  } catch {
    // The frame may not be allowed the clipboard: try the old way.
  }
  const ta = h('textarea', { value: text, className: 'offscreen' })
  document.body.append(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  if (ok) return toast(L('copied'))
  const box = h('textarea', { value: text, className: 'manualCopy', readOnly: true })
  const dlg = h('div', { className: 'modal', onclick: (e) => e.target === dlg && dlg.remove() }, h('div', { className: 'modalBox' }, h('p', {}, L('copyManual')), box, h('button', { onclick: () => dlg.remove() }, 'OK')))
  document.body.append(dlg)
  box.select()
}


function openMenu(e, items) {
  e.preventDefault()
  e.stopPropagation()
  closeMenu()
  const box = h('div', { className: 'menu', role: 'menu' },
    items.filter(Boolean).map((it) => (it === '-' ? h('div', { className: 'sep' })
      : it.head ? h('div', { className: 'menuHead' }, it.label)
        : h('button', { className: 'menuItem' + (it.danger ? ' danger' : ''), disabled: it.disabled, onclick: () => { closeMenu(); it.run() } }, it.label))))
  document.body.append(box)
  const r = box.getBoundingClientRect()
  box.style.left = Math.max(4, Math.min(e.clientX, innerWidth - r.width - 4)) + 'px'
  box.style.top = Math.max(4, Math.min(e.clientY, innerHeight - r.height - 4)) + 'px'
  state.menu = box
  box.querySelector('button:not([disabled])')?.focus()
}

function closeMenu() {
  state.menu?.remove()
  state.menu = null
}

function menuAt(button, items) {
  const r = button.getBoundingClientRect()
  openMenu({ preventDefault() {}, stopPropagation() {}, clientX: r.left, clientY: r.bottom + 2 }, items)
}

addEventListener('mousedown', (e) => state.menu && !state.menu.contains(e.target) && closeMenu())
addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu())
addEventListener('blur', closeMenu)


function keepUi() {
  clearTimeout(uiTimer)
  uiTimer = setTimeout(() => {
    const tabs = state.tabs.filter((t) => t.kind !== 'form').map(({ key, kind, connId, n, schema, table, view, where, order, orderBy, limit, name, objKind, sig, zoom, tool }) => ({ key, kind, connId, n, schema, table, view, where, order, orderBy, limit, name, objKind, sig, zoom, tool }))
    send('ui', { ui: { tabs, active: state.active, open: state.open, masks: state.masks } })
  }, 500)
}

function openTab(t) {
  const old = tab(t.key)
  if (!old) state.tabs.push(t)
  state.active = t.key
  keepUi()
  render()
  return old || t
}

function closeTab(key) {
  const t = tab(key)
  if (t && t.kind === 'console') flushConsole(t)
  state.tabs = state.tabs.filter((x) => x.key !== key)
  editors.delete(key)
  editors.delete(`${key}#ddl`)
  if (state.active === key) state.active = state.tabs.length ? state.tabs[state.tabs.length - 1].key : null
  keepUi()
  render()
}

function activate(key) {
  state.active = key
  const t = tab(key)
  keepUi()
  if (t && t.kind === 'table' && !t.result && !t.busy && t.view === 'rows') return load(t)
  if (t && t.kind === 'table' && t.view === 'structure' && !t.structure && !t.busy) return load(t)
  if (t && t.kind === 'table' && t.view === 'ddl' && t.ddl == null && !t.busy) return load(t)
  render()
}


function loadTree(id) {
  state.trees[id] = { loading: true }
  send('tree', { id })
}

function toggle(key, after) {
  state.open[key] = !state.open[key]
  if (after) after(state.open[key])
  keepUi()
  render()
}

function toggleConn(id) {
  state.selected = `c:${id}`
  toggle(`c:${id}`, (open) => open && !state.trees[id] && loadTree(id))
}

function toggleSchema(id, s, wasOpen) {
  state.open[`s:${id}:${s.name}`] = !wasOpen
  if (!wasOpen && s.tables == null && !s.loading) {
    s.loading = true
    send('tables', { id, schema: s.name })
  }
  keepUi()
  render()
}

const tableIcon = (type) => (/MATERIALIZED/.test(type) ? '◩' : /VIEW/.test(type) ? '◫' : '▦')

function connMenu(e, c) {
  openMenu(e, [
    { label: L('console'), run: () => openConsole(c.id) },
    { label: L('newConsole'), run: () => openConsole(c.id, true) },
    '-',
    { label: L('refresh'), run: () => { state.open[`c:${c.id}`] = true; loadTree(c.id); render() } },
    { label: L('edit'), run: () => openForm(c) },
    { label: L('duplicate'), run: () => openForm({ ...c, id: '', name: `${c.name} (2)` }) },
    '-',
    { label: L('dashboard'), run: () => openTool('dashboard', c.id) },
    { label: L('dump') + '…', run: () => openTool('dump', c.id) },
  ])
}

function schemaMenu(e, c, s) {
  openMenu(e, [
    { label: L('console'), run: () => openConsole(c.id) },
    { label: L('diagram'), run: () => openDiagram(c.id, s.name) },
    { label: L('builder'), run: () => openTool('builder', c.id, s.name) },
    { label: L('compare') + '…', run: () => openTool('compare', c.id, s.name) },
    { label: L('transfer') + '…', run: () => openTool('transfer', c.id, s.name) },
    { label: L('dump') + '…', run: () => openTool('dump', c.id, s.name) },
    { label: L('refresh'), run: () => { s.tables = null; s.loading = true; send('tables', { id: c.id, schema: s.name }); render() } },
    { label: L('copyName'), run: () => copy(s.name) },
  ])
}

function tableMenu(e, c, s, t) {
  const view = /VIEW/.test(t.type)
  const mat = /MATERIALIZED/.test(t.type)
  const name = qt(c.id, s.name, t.name)
  const gen = (make) => () => template(c.id, s.name, t.name, make)
  const pkWhere = (cols) => (cols ? cols.filter((x) => x.pk).map((x) => `${qi(c.id, x.name)} = ?`).join(' AND ') || '…' : '…')
  openMenu(e, [
    { label: L('openData'), run: () => openTable(c.id, s.name, t.name) },
    { label: L('structure'), run: () => openTable(c.id, s.name, t.name, { view: 'structure' }) },
    { label: L('ddl'), run: () => openTable(c.id, s.name, t.name, { view: 'ddl' }) },
    { label: L('diagram'), run: () => openDiagram(c.id, s.name) },
    '-',
    { label: L('generate'), head: true },
    { label: 'SELECT', run: gen((cols) => `SELECT ${cols ? cols.map((x) => qi(c.id, x.name)).join(', ') : '*'}\nFROM ${name}\nLIMIT 100;`) },
    !view && { label: 'INSERT', run: gen((cols) => (cols ? `INSERT INTO ${name} (${cols.map((x) => qi(c.id, x.name)).join(', ')})\nVALUES (${cols.map(() => '?').join(', ')});` : `INSERT INTO ${name} (…) VALUES (…);`)) },
    !view && { label: 'UPDATE', run: gen((cols) => `UPDATE ${name}\nSET ${cols ? cols.filter((x) => !x.pk).map((x) => `${qi(c.id, x.name)} = ?`).join(',\n    ') : '… = ?'}\nWHERE ${pkWhere(cols)};`) },
    !view && { label: 'DELETE', run: gen((cols) => `DELETE FROM ${name}\nWHERE ${pkWhere(cols)};`) },
    !view && { label: L('addColumn'), run: gen(() => `ALTER TABLE ${name} ADD COLUMN nouvelle_colonne ${c.type === 'mysql' ? 'VARCHAR(255)' : 'text'};`) },
    mat && { label: L('refreshMat'), run: gen(() => `REFRESH MATERIALIZED VIEW ${name};`) },
    (!view || mat) && { label: L('addIndex'), run: gen(() => `CREATE INDEX ${t.name}_idx ON ${name} (colonne);`) },
    '-',
    { label: L('export'), run: () => openTable(c.id, s.name, t.name, { panel: 'export' }) },
    !view && !c.readonly && { label: L('import'), run: () => openTable(c.id, s.name, t.name, { panel: 'import' }) },
    !view && !c.readonly && { label: L('generate2') + '…', run: () => openTable(c.id, s.name, t.name, { panel: 'generate' }) },
    !view && { label: L('transfer') + '…', run: () => openTool('transfer', c.id, s.name, t.name) },
    { label: L('dump') + '…', run: () => openTool('dump', c.id, s.name, t.name) },
    { label: L('copyName'), run: () => copy(name) },
    '-',
    !view && { label: L('truncate'), danger: true, run: gen(() => (c.type === 'sqlite' ? `DELETE FROM ${name};` : `TRUNCATE TABLE ${name};`)) },
    { label: L('drop'), danger: true, run: gen(() => `DROP ${mat ? 'MATERIALIZED VIEW' : view ? 'VIEW' : 'TABLE'} ${name};`) },
  ])
}

function sidebar() {
  const q = state.filter.toLowerCase()
  const hit = (name) => !q || name.toLowerCase().includes(q)
  const node = (key, props, ...children) => h('div', { ...props, className: `node ${props.className || ''}${state.selected === key ? ' selected' : ''}`, onmousedown: () => { state.selected = key } }, ...children)
  const items = (state.conns || []).map((c) => h('div', { className: 'connGroup' + (tone(c) ? ' toned' : ''), style: tone(c) ? `--conn: ${tone(c)}` : null }, connNodes(c)))
  return h('aside', { className: 'side' },
    h('div', { className: 'sideHead' },
      h('strong', {}, L('connections')),
      h('button', { className: 'mini', title: L('add'), 'aria-label': L('add'), onclick: () => openForm(null) }, '+')),
    h('input', { type: 'search', placeholder: L('filter'), 'aria-label': L('filter'), value: state.filter, oninput: (e) => { state.filter = e.target.value; renderSide() } }),
    h('div', { className: 'tree' }, state.conns && state.conns.length === 0 ? h('div', { className: 'pad' }, h('p', { className: 'muted' }, L('empty')), h('button', { className: 'primary', onclick: () => openForm(null) }, L('add'))) : items),
  )

  function connNodes(c) {
    const open = state.open[`c:${c.id}`]
    const tree = state.trees[c.id]
    const row = node(`c:${c.id}`, { className: 'conn', onclick: () => toggleConn(c.id), oncontextmenu: (e) => connMenu(e, c), title: TYPES[c.type] },
      h('span', { className: 'caret' }, open ? '▾' : '▸'),
      tone(c) && h('span', { className: 'swatch' }),
      h('span', { className: 'label' }, c.name),
      c.prod && h('span', { className: 'badge prod' }, L('prod')),
      c.readonly && h('span', { className: 'badge ro' }, L('ro')),
      h('button', { className: 'mini sql', title: L('console'), onclick: (e) => { e.stopPropagation(); openConsole(c.id) } }, 'SQL'),
      h('button', { className: 'mini', title: '…', onclick: (e) => { e.stopPropagation(); connMenu(e, c) } }, '⋯'))
    if (!open) return row
    if (!tree || tree.loading) return [row, h('div', { className: 'node muted l1' }, L('loading'))]
    if (tree.error) return [row, h('div', { className: 'node error l1' }, tree.error)]
    const filled = tree.schemas.filter((x) => x.tables && x.tables.length)
    return [row, tree.schemas.map((s) => {
      const sOpen = state.open[`s:${c.id}:${s.name}`] ?? (s.name === defaultSchema(c.id) || (filled.length === 1 && filled[0] === s))
      const tables = (s.tables || []).filter((t) => hit(t.name))
      const fns = (s.routines || []).filter((f) => hit(f.name))
      const rKey = `r:${c.id}:${s.name}`
      return [
        node(`s:${c.id}:${s.name}`, { className: 'schema l1', onclick: () => toggleSchema(c.id, s, sOpen), oncontextmenu: (e) => schemaMenu(e, c, s) },
          h('span', { className: 'caret' }, sOpen ? '▾' : '▸'), h('span', { className: 'label' }, s.name), s.tables && h('span', { className: 'count muted' }, String(s.tables.length))),
        sOpen && (s.tables == null
          ? h('div', { className: 'node muted l2' }, L('loading'))
          : [
              tables.length === 0 && !fns.length ? h('div', { className: 'node muted l2' }, L('noTable')) : null,
              tables.map((t) => node(`t:${c.id}:${s.name}:${t.name}`, {
                className: 'table l2', title: `${t.type} · ${fr ? 'double-clic : données · clic droit : actions' : 'double-click: data · right-click: actions'}`,
                onclick: () => render(),
                ondblclick: () => openTable(c.id, s.name, t.name),
                oncontextmenu: (e) => tableMenu(e, c, s, t),
              }, h('span', { className: 'icon' }, tableIcon(t.type)), h('span', { className: 'label' }, t.name))),
              fns.length > 0 && [
                node(rKey, { className: 'folder l2', onclick: () => toggle(rKey) }, h('span', { className: 'caret' }, state.open[rKey] ? '▾' : '▸'), h('span', { className: 'label' }, L('routines')), h('span', { className: 'count muted' }, String(fns.length))),
                state.open[rKey] && fns.map((f) => node(`f:${c.id}:${s.name}:${f.name}(${f.sig})`, { className: 'routine l3', title: `${f.kind} ${f.name}(${f.sig || ''})`, ondblclick: () => openCode(c.id, s.name, f.name, f.kind, f.sig), onclick: () => render() },
                  h('span', { className: 'icon' }, f.kind === 'procedure' ? 'ℙ' : 'ƒ'), h('span', { className: 'label' }, f.name), f.sig && h('span', { className: 'muted sig' }, `(${f.sig})`))),
              ],
            ]),
      ]
    })]
  }
}


const schemaKey = (id, schema) => `${id}:${schema}`

function needSchema(id, schema) {
  const k = schemaKey(id, schema)
  if (!state.schemas[k]) {
    state.schemas[k] = { loading: true }
    send('schema', { id, schema })
  }
  return state.schemas[k]
}

function defaultSchema(id) {
  const c = conn(id)
  if (!c) return ''
  if (c.type === 'sqlite') return 'main'
  if (c.type === 'mysql') return c.database
  if (c.type === 'sqlserver') return 'dbo'
  if (c.type === 'oracle') return c.user.toUpperCase()
  const names = (state.trees[id]?.schemas || []).map((s) => s.name)
  return names.includes('public') || !names.length ? 'public' : names[0]
}

function completion(id) {
  const def = defaultSchema(id)
  const schema = {}
  for (const s of state.trees[id]?.schemas || []) for (const t of s.tables || []) schema[`${s.name}.${t.name}`] = []
  const info = state.schemas[schemaKey(id, def)]
  for (const t of info?.tables || []) schema[`${def}.${t.name}`] = t.columns.map((c) => c.name)
  for (const [key, ed] of editors) {
    const t = tab(key)
    if (t && t.kind === 'console' && t.connId === id) ed.setSchema(OPT.completion ? schema : {}, def)
  }
}

function withColumns(id, schema, table, make) {
  const find = () => state.schemas[schemaKey(id, schema)]?.tables?.find((t) => t.name === table)?.columns || null
  const info = state.schemas[schemaKey(id, schema)]
  if (info && !info.loading) return make(find())
  state.pending.push({ key: schemaKey(id, schema), run: () => make(find()) })
  needSchema(id, schema)
}

function template(id, schema, table, make) {
  withColumns(id, schema, table, (cols) => {
    const sql = make(cols)
    const t = openConsole(id)
    const ed = editors.get(t.key)
    if (ed) ed.append(sql)
    else t.append = (t.append ? t.append + '\n\n' : '') + sql
    render()
  })
}


function openConsole(id, fresh = false) {
  const open = state.tabs.filter((t) => t.kind === 'console' && t.connId === id)
  if (!fresh) {
    const cur = tab(state.active)
    const t = cur && cur.kind === 'console' && cur.connId === id ? cur : open.find((x) => x.n === 1) || open[0]
    if (t) {
      activate(t.key)
      return t
    }
  }
  const used = new Set(open.map((t) => t.n))
  let n = 1
  while (used.has(n)) n++
  const t = { key: `console:${id}:${n}`, kind: 'console', connId: id, n }
  if (!state.consoles[id]) send('console', { id })
  if (!state.trees[id]) loadTree(id)
  needSchema(id, defaultSchema(id))
  return openTab(t)
}

function flushConsole(t) {
  const ed = editors.get(t.key)
  if (!ed) return
  clearTimeout(t.saveTimer)
  const texts = (state.consoles[t.connId] ||= { texts: {}, history: [] }).texts
  if ((texts[t.n] || '') !== ed.doc) {
    texts[t.n] = ed.doc
    send('sql', { id: t.connId, n: String(t.n), sql: ed.doc })
  }
}

const EXPLAIN = { postgresql: 'EXPLAIN ', mysql: 'EXPLAIN ', sqlite: 'EXPLAIN QUERY PLAN ' }

// Same rule as the WASM: it only picks which confirmation production asks; the database enforces read-only.
function isRead(sql) {
  const s = sql.replace(/^(\s|--[^\n]*\n?|\/\*[\s\S]*?\*\/|\()*/, '')
  return /^(select|with|show|explain|describe|desc|values|table|pragma)\b/i.test(s)
}

function ask(t, read, go, what) {
  const c = conn(t.connId)
  if (!c || !c.prod) return go('')
  t.confirm = { read, go, what, typed: '' }
  render()
}

function runConsole(t, mode, values) {
  const ed = editors.get(t.key)
  if (!ed || t.busy) return
  let list = mode === 'all' ? ed.all() : ed.current()
  if (mode === 'explain') list = list.slice(0, 1).map((s) => EXPLAIN[dialect(t.connId)] + s)
  if (!list.length) return
  const names = [...new Set(list.flatMap((s) => SqlEditor.params(s, dialect(t.connId)).map((p) => p.name)))]
  if (names.length && !values) {
    t.params = { names, go: (v) => runConsole(t, mode, v) }
    return render()
  }
  if (values) list = list.map((s) => SqlEditor.bind(s, dialect(t.connId), values).text)
  const text = mode === 'all' && !values ? ed.doc : list.join(';\n')
  ask(t, list.every(isRead), (confirm) => {
    t.confirm = null
    t.busy = true
    t.again = false
    t.lastRun = { list, text }
    t.error = ''
    send('script', { id: t.connId, statements: list, transaction: !!t.tx && list.length > 1, confirm, text, tab: t.key })
    render()
  }, list.join(';\n'))
}

function templates(id) {
  const list = {
    postgresql: [
      ['sessions', 'SELECT pid, usename, application_name, client_addr, state, now() - query_start AS duree, wait_event_type, left(query, 200) AS requete\nFROM pg_stat_activity\nWHERE datname = current_database()\nORDER BY query_start;'],
      ['locks', 'SELECT l.pid, l.locktype, l.mode, l.granted, c.relname, a.state, left(a.query, 120) AS requete\nFROM pg_locks l\nLEFT JOIN pg_class c ON c.oid = l.relation\nLEFT JOIN pg_stat_activity a ON a.pid = l.pid\nWHERE l.pid <> pg_backend_pid()\nORDER BY l.granted, l.pid;'],
      ['sizes', "SELECT n.nspname AS schema, c.relname AS table_name, pg_size_pretty(pg_total_relation_size(c.oid)) AS taille, c.reltuples::bigint AS lignes_estimees\nFROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace\nWHERE c.relkind IN ('r', 'm', 'p') AND n.nspname NOT IN ('pg_catalog', 'information_schema')\nORDER BY pg_total_relation_size(c.oid) DESC\nLIMIT 50;"],
      ['unused', 'SELECT schemaname, relname AS table_name, indexrelname AS index_name, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) AS taille\nFROM pg_stat_user_indexes\nWHERE idx_scan = 0\nORDER BY pg_relation_size(indexrelid) DESC;'],
      ['settings', 'SHOW ALL;'],
      ['version', 'SELECT version();'],
      ['kill', 'SELECT pg_cancel_backend(0); -- remplacez 0 par le pid vu dans « Sessions actives »'],
    ],
    mysql: [
      ['sessions', 'SHOW FULL PROCESSLIST;'],
      ['locks', 'SELECT * FROM information_schema.INNODB_TRX;'],
      ['sizes', 'SELECT table_name, ROUND((data_length + index_length) / 1024 / 1024, 2) AS taille_mo, table_rows AS lignes_estimees\nFROM information_schema.tables\nWHERE table_schema = DATABASE()\nORDER BY data_length + index_length DESC;'],
      ['settings', 'SHOW VARIABLES;'],
      ['status', 'SHOW GLOBAL STATUS;'],
      ['version', 'SELECT VERSION();'],
      ['kill', 'KILL QUERY 0; -- remplacez 0 par l’Id vu dans « Sessions actives »'],
    ],
    sqlserver: [
      ['sessions', 'SELECT r.session_id, s.login_name, r.status, r.command, r.total_elapsed_time / 1000 AS secondes, q.text\nFROM sys.dm_exec_requests r JOIN sys.dm_exec_sessions s ON s.session_id = r.session_id\nCROSS APPLY sys.dm_exec_sql_text(r.sql_handle) q\nWHERE r.session_id <> @@SPID;'],
      ['sizes', 'SELECT s.name AS schema_name, t.name AS table_name, SUM(p.rows) AS lignes\nFROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id\nJOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1)\nGROUP BY s.name, t.name ORDER BY lignes DESC;'],
      ['version', 'SELECT @@VERSION;'],
    ],
    oracle: [
      ['sessions', "SELECT sid, serial#, username, status, program, last_call_et FROM v$session WHERE type = 'USER';"],
      ['sizes', "SELECT segment_name, ROUND(SUM(bytes) / 1048576, 1) AS mo FROM user_segments GROUP BY segment_name ORDER BY 2 DESC;"],
      ['version', 'SELECT banner_full FROM v$version;'],
    ],
    sqlite: [
      ['objects', 'SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name;'],
      ['integrity', 'PRAGMA integrity_check;'],
      ['version', 'SELECT sqlite_version();'],
    ],
  }[dialect(id)]
  return list.map(([k, sql]) => ({ label: L(k), sql }))
}

function consoleView(t) {
  const c = conn(t.connId)
  let ed = editors.get(t.key)
  if (!ed && window.SqlEditor && state.consoles[t.connId]) {
    const host = h('div', { className: 'editorHost' })
    ed = SqlEditor.create(host, {
      doc: state.consoles[t.connId].texts?.[t.n] || '',
      dialect: dialect(t.connId),
      on: {
        change: () => {
          clearTimeout(t.saveTimer)
          t.saveTimer = setTimeout(() => flushConsole(t), 800)
          clearTimeout(t.checkTimer)
          if (OPT.check === 'auto' && !tunneled(conn(t.connId))) t.checkTimer = setTimeout(() => checkConsole(t), 1500)
        },
        run: () => runConsole(t, 'current'),
        runAll: () => runConsole(t, 'all'),
      },
    })
    ed.host = host
    editors.set(t.key, ed)
    if (t.append) {
      ed.append(t.append)
      t.append = null
      if (t.runAfter) setTimeout(() => runConsole(t, 'current'), 0)
      t.runAfter = false
    }
    completion(t.connId)
    setTimeout(() => ed.focus(), 0)
  }
  const hist = state.consoles[t.connId]?.history || []
  return h('section', { className: 'view console' },
    c && c.prod && h('div', { className: 'prodBanner' }, L('prodBanner')),
    h('div', { className: 'bar' },
      h('button', { className: 'primary', disabled: t.busy, title: 'Ctrl+Entrée', onclick: () => runConsole(t, 'current') }, '▶ ' + L('run')),
      h('button', { disabled: t.busy, title: 'Ctrl+Maj+Entrée', onclick: () => runConsole(t, 'all') }, '⏵⏵ ' + L('runAll')),
      EXPLAIN[dialect(t.connId)] && h('button', { disabled: t.busy, onclick: () => runConsole(t, 'explain') }, L('explain')),
      h('button', { title: 'Maj+Alt+F', onclick: () => ed?.format() }, L('format')),
      OPT.check !== 'off' && h('button', { disabled: t.checking, title: L('checkHint'), onclick: () => checkConsole(t) }, L('check')),
      h('label', { className: 'check', title: L('transactionHint') }, h('input', { type: 'checkbox', checked: !!t.tx, onchange: (e) => { t.tx = e.target.checked } }), L('transaction')),
      h('button', { disabled: !hist.length, onclick: (e) => menuAt(e.currentTarget, hist.map((q) => ({ label: q.replace(/\s+/g, ' ').slice(0, 90), run: () => ed?.append(q) }))) }, L('history') + ' ▾'),
      h('button', { onclick: (e) => menuAt(e.currentTarget, templates(t.connId).map((x) => ({ label: x.label, run: () => ed?.append(x.sql) }))) }, L('templates') + ' ▾'),
    ),
    ed ? ed.host : h('div', { className: 'editorHost muted pad' }, L('loading')),
    h('p', { className: 'muted hint' }, L('runHint'), t.checked && h('span', { className: t.checked.errors ? 'checkBad' : 'checkOk' }, ' · ', t.checked.text)),
    paramsBar(t),
    confirmBar(t),
    t.error && h('p', { className: 'error' }, t.error),
    t.busy && !t.again ? h('p', { className: 'muted' }, L('running')) : t.results && results(t),
  )
}

function checkConsole(t) {
  const ed = editors.get(t.key)
  const list = ed ? ed.statements().map((x) => ({ ...x, bound: SqlEditor.bind(x.text, dialect(t.connId), {}) })) : []
  clearTimeout(t.checkTimer)
  if (!list.length) {
    ed?.mark([])
    t.checked = null
    return render()
  }
  t.checking = { seq: (t.checking?.seq || 0) + 1, doc: ed.doc, list }
  t.checked = { text: L('checking') }
  send('check', { id: t.connId, statements: list.map((x) => x.bound.text), seq: t.checking.seq, tab: t.key })
  render()
}

function checked(t, msg) {
  const ed = editors.get(t.key)
  const run = t.checking
  t.checking = null
  if (!ed || !run || msg.seq !== run.seq) return
  if (ed.doc !== run.doc) return checkConsole(t)
  const errors = msg.result.errors || []
  ed.mark(errors.map((e) => {
    const x = run.list[e.i]
    if (e.pos != null) e.pos = x.bound.back(e.pos)
    const from = x.from + (e.pos != null ? Math.min(e.pos, x.text.length) : 0)
    const word = e.pos != null ? (/^[\w."`$]+/.exec(x.text.slice(e.pos)) || [''])[0].length : 0
    return { from, to: e.pos != null ? from + Math.max(1, word) : x.from + x.text.length, severity: e.severity === 'warning' ? 'warning' : 'error', message: e.error }
  }))
  t.checked = { errors: errors.length, text: errors.length ? L('checkErrors', errors.length) : L('checkOk') }
  render()
}

function confirmBar(t) {
  if (!t.confirm) return null
  const c = t.confirm.conn || conn(t.connId)
  const prod = c && c.prod
  let go
  return h('div', { className: 'confirm' + (prod ? ' prodConfirm' : '') },
    h('div', { className: 'confirmText' }, !prod ? L('confirmPlain') : t.confirm.read ? L('confirmRead', c.name) : L('confirmWrite', c.name)),
    t.confirm.what && h('pre', { className: 'what' }, t.confirm.what.length > 3000 ? t.confirm.what.slice(0, 3000) + '…' : t.confirm.what),
    h('div', { className: 'bar' },
      !t.confirm.read && h('input', { value: t.confirm.typed, placeholder: c.name, oninput: (e) => { t.confirm.typed = e.target.value; go.disabled = e.target.value !== c.name }, onkeydown: (e) => e.key === 'Enter' && !go.disabled && go.click() }),
      (go = h('button', { className: prod ? 'danger' : 'primary', disabled: !t.confirm.read && t.confirm.typed !== c.name, onclick: () => { const v = t.confirm.read ? (prod ? 'yes' : '') : t.confirm.typed; const run = t.confirm.go; t.confirm = null; run(v) } }, L('go'))),
      h('button', { onclick: () => { t.confirm = null; render() } }, L('cancel'))))
}

function results(t) {
  const sets = []
  t.results.forEach((r) => (r.sets || []).forEach((s) => sets.push({ ...s, sql: r.sql, ms: r.ms })))
  const failed = t.results.some((r) => r.error)
  if (t.shown == null) t.shown = failed || !sets.length ? 'out' : sets.length - 1
  const shown = t.shown === 'out' || !sets[t.shown] ? 'out' : t.shown
  const out = h('div', { className: 'output' }, t.results.map((r) => h('div', { className: 'outLine' + (r.error ? ' bad' : '') },
    h('span', { className: 'mark' }, r.error ? '✗' : '✓'),
    h('code', { className: 'stmt', title: r.sql }, r.sql.replace(/\s+/g, ' ').slice(0, 160)),
    h('span', { className: 'muted' }, r.error ? '' : [(r.sets || []).map((s) => L('lines', s.rows.length)).join(' · '), (r.updates || []).filter((n) => n >= 0).map((n) => L('updated', n)).join(' · ')].filter(Boolean).join(' · ') || L('done')),
    r.ms != null && h('span', { className: 'muted' }, `${r.ms} ms`),
    (r.notices || []).map((n) => h('div', { className: 'notice' }, n)),
    r.error && h('div', { className: 'error' }, r.error, h('div', { className: 'muted' }, t.rolledBack ? L('rolledBack') : L('stopped'))))))
  return h('div', { className: 'results' },
    h('nav', { className: 'subTabs' },
      h('button', { className: shown === 'out' ? 'on' : '', onclick: () => { t.shown = 'out'; render() } }, L('output')),
      sets.map((s, i) => h('button', { className: shown === i ? 'on' : '', title: s.sql, onclick: () => { t.shown = i; render() } }, `${L('result')} ${i + 1}`)),
      autoConsole(t) && h('span', { className: 'grow' }), autoConsole(t) && autoSelect(t)),
    shown === 'out' ? out : resultGrid(t, sets[shown], shown))
}

function resultGrid(t, set, i) {
  const g = ((t.grids ||= {})[i] ||= { sel: new Set(), cell: null, sort: null, find: '', record: false })
  const c = conn(t.connId)
  let e = null
  if (set.source && c && !c.readonly) {
    e = ((t.sets ||= {})[i] ||= { kind: 'table', key: `${t.key}#set${i}`, connId: t.connId, schema: set.source.schema, table: set.source.table, edits: { upd: {}, ins: [], del: [] } })
    e.meta = { columns: set.source.pk.map((name) => ({ name, pk: true })) }
    e.result = { columns: set.columns.map((x, ci) => ({ ...x, name: set.source.columns[ci] || x.name })), rows: set.rows }
    e.cols = set.source.columns
    e.showValue = t.showValue
  }
  const view = { columns: e ? e.result.columns : set.columns, rows: set.rows, g, table: null, edit: e }
  const n = e ? pendingCount(e) : 0
  return h('div', { className: 'resultBox' },
    h('div', { className: 'bar' },
      h('span', { className: 'muted meta' }, L('lines', set.rows.length, set.ms) + (set.truncated ? L('limited') : '')),
      h('input', { type: 'search', className: 'find', placeholder: L('find'), value: g.find, oninput: (e) => { g.find = e.target.value; refreshGrid(t, view) } }),
      h('span', { className: 'grow' }),
      copyButton(view),
      isRead(set.sql) && h('button', { onclick: () => { t.panel = t.panel === 'export' ? null : 'export'; t.exportSql = set.sql; render() } }, L('export')),
      h('button', { className: t.showValue ? 'on' : '', onclick: () => { t.showValue = !t.showValue; render() } }, L('value')),
      h('button', { onclick: () => { g.record = !g.record; render() } }, g.record ? L('grid') : L('record'))),
    e && h('div', { className: 'bar' },
      h('span', { className: 'muted' }, L('editableFrom', set.source.table)),
      h('button', { onclick: () => { e.edits.ins.unshift({}); render() } }, L('addRow')),
      h('button', { disabled: !g.sel.size, onclick: () => markDeleted(e, view) }, L('delRows')),
      n > 0 && h('button', { className: 'primary', disabled: e.busy, onclick: () => submit(e) }, L('submit', n)),
      n > 0 && h('button', { onclick: () => { e.edits = { upd: {}, ins: [], del: [] }; e.confirm = null; render() } }, L('revert'))),
    e && confirmBar(e),
    e && e.note && h('p', { className: 'ok' }, e.note),
    e && e.error && h('p', { className: 'error' }, e.error),
    t.panel === 'export' && exportPanel(t, { sql: t.exportSql }),
    gridView(e || t, view))
}


function visibleRows(view) {
  const g = view.g
  let rows = view.rows.map((row, i) => ({ row, i }))
  if (g.find) {
    const q = g.find.toLowerCase()
    rows = rows.filter(({ row }) => row.some((v) => v != null && String(plain(v)).toLowerCase().includes(q)))
  }
  if (g.sort && !view.table) {
    const { col, desc } = g.sort
    const num = isNum(view.columns[col]?.type)
    rows.sort((a, b) => {
      const x = plain(a.row[col])
      const y = plain(b.row[col])
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1
      const r = num ? Number(x) - Number(y) : String(x).localeCompare(String(y), undefined, { numeric: true })
      return desc ? -r : r
    })
  }
  return rows
}

function serialize(fmt, columns, rows, table) {
  const names = columns.map((c) => c.name)
  const vals = rows.map((r) => r.map(plain))
  const esc = (v, sep) => (v == null ? '' : /["\n\r]/.test(v) || v.includes(sep) ? `"${v.replace(/"/g, '""')}"` : v)
  const number = (v, i) => v != null && isNum(columns[i].type) && /^-?\d+(\.\d+)?$/.test(v)
  switch (fmt) {
    case 'tsv': return [names, ...vals].map((r) => r.map((v) => (v == null ? '' : v.replace(/[\t\r\n]+/g, ' '))).join('\t')).join('\n')
    case 'csv': return [names, ...vals].map((r) => r.map((v) => esc(v, ',')).join(',')).join('\n')
    case 'json': return JSON.stringify(vals.map((r) => Object.fromEntries(r.map((v, i) => [names[i], number(v, i) ? Number(v) : v]))), null, 2)
    case 'md': return [`| ${names.join(' | ')} |`, `|${names.map(() => '---').join('|')}|`, ...vals.map((r) => `| ${r.map((v) => (v == null ? 'NULL' : v.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'))).join(' | ')} |`)].join('\n')
    case 'sql': return vals.map((r) => `INSERT INTO ${table || 'resultat'} (${names.join(', ')}) VALUES (${r.map((v, i) => (number(v, i) ? v : lit(v))).join(', ')});`).join('\n')
    case 'in': return vals.map((r) => (number(r[0], 0) ? r[0] : lit(r[0]))).join(', ')
    default: return names.join(', ')
  }
}

function copyButton(view) {
  const rowsFor = () => {
    const vis = visibleRows(view)
    const picked = vis.filter(({ i }) => view.g.sel.has(i))
    return (picked.length ? picked : vis).map(({ row }) => row)
  }
  const table = view.table ? qt(view.table.connId, view.table.schema, view.table.table) : null
  const item = (fmt, label) => ({ label, run: () => copy(serialize(fmt, view.columns, rowsFor(), table)) })
  return h('button', { title: 'Ctrl+C', onclick: (e) => menuAt(e.currentTarget, [
    { label: L('copyAs'), head: true },
    item('tsv', 'TSV (Excel, Sheets)'), item('csv', 'CSV'), item('json', 'JSON'), item('md', 'Markdown'), item('sql', 'SQL INSERT'),
    item('in', L('firstCol')), item('names', L('colNames')),
  ]) }, L('copy') + ' ▾')
}

function refreshGrid(t, view) {
  const old = document.querySelector('.gridArea')
  if (old) old.replaceWith(gridView(t, view))
}

function cellText(v) {
  if (v == null) return 'NULL'
  const s = typeof v === 'object' ? (v.image ? '🖼 ' : '') + v.cut : v
  return s.length > 300 ? s.slice(0, 300) + '…' : s
}

function valueAt(t, view, r, c) {
  const name = view.columns[c].name
  if (typeof r === 'string') return t.edits.ins[+r.slice(1)][name]
  const upd = (view.table || view.edit) && t.edits.upd[r]
  return upd && name in upd ? upd[name] : view.rows[r][c]
}

function gridView(t, view) {
  const { columns, g } = view
  const tt = view.table
  const ed = tt || view.edit
  const rows = visibleRows(view)
  const fks = tt ? fkByColumn(tt) : {}
  if (typeof g.cell?.r === 'number' && g.cell.r >= view.rows.length) g.cell = null
  const cur = g.cell
  const hidden = columns.map((c) => masked(t.connId, c.name))
  if (g.record) return h('div', { className: 'gridArea' }, recordView(t, view, rows), valuePane(t, view))
  const head = h('tr', {}, h('th', { className: 'rn' }), columns.map((c, ci) => {
    const order = tt ? (tt.order || []).findIndex((o) => o.column === c.name) : g.sort?.col === ci ? 0 : -1
    const desc = tt ? tt.order?.[order]?.desc : g.sort?.desc
    return h('th', { 'data-c': ci, title: `${c.type} · ${fr ? 'clic : trier' : 'click: sort'}${tt ? (fr ? ', Maj+clic : trier aussi' : ', Shift+click: sort too') : ''}${hidden[ci] ? ' · ' + L('maskedHint') : ''}`, onclick: (e) => sortBy(t, view, ci, e.shiftKey) },
      fks[c.name] && h('span', { className: 'fkMark' }, '↗ '), hidden[ci] && h('span', { className: 'maskMark', 'aria-label': L('maskedHint') }, '🔒 '), c.name, order >= 0 && h('span', { className: 'sort' }, desc ? ' ↓' : ' ↑'))
  }))
  const line = (i, n, cls) => h('tr', { className: cls },
    h('td', { className: 'rn' + (g.sel.has(i) ? ' sel' : ''), 'data-r': i }, n),
    columns.map((c, ci) => {
      const v = valueAt(t, view, i, ci)
      const fresh = typeof i === 'string'
      const changed = fresh ? v !== undefined : !!(ed && t.edits.upd[i] && c.name in t.edits.upd[i])
      const hide = hidden[ci] && v != null
      const shown = fresh && v === undefined ? L('defaultValue') : hide ? MASK : cellText(v)
      return h('td', {
        'data-r': i, 'data-c': ci,
        className: [hide && 'masked', v === null && 'null', v && typeof v === 'object' && 'cut', changed && 'changed', fresh && v === undefined && 'dflt', cur && cur.r === i && cur.c === ci && 'cur', g.sel.has(i) && 'selRow'].filter(Boolean).join(' '),
      }, fks[c.name] && typeof i === 'number' && v != null && typeof v !== 'object' ? [h('span', { className: 'fk', title: L('fkHint'), 'data-fk': c.name }, '↗'), ' ', shown] : shown)
    }))
  const body = [
    ...(ed ? t.edits.ins : []).map((_, k) => line(`n${k}`, '+', 'inserted')),
    ...rows.map(({ i }) => line(i, (tt ? tt.offset || 0 : 0) + i + 1, ed && t.edits.del.includes(i) ? 'deleted' : '')),
  ]
  const wrap = h('div', {
    className: 'gridWrap', tabIndex: 0,
    onclick: (e) => gridClick(t, view, e),
    ondblclick: (e) => gridDblClick(t, view, e),
    oncontextmenu: (e) => gridMenu(t, view, e),
    onkeydown: (e) => gridKey(t, view, e),
    onscroll: (e) => { t.scroll = [e.target.scrollLeft, e.target.scrollTop] },
  }, h('table', { className: 'grid' }, h('thead', {}, head), h('tbody', {}, body)))
  if (t.scroll) requestAnimationFrame(() => { wrap.scrollLeft = t.scroll[0]; wrap.scrollTop = t.scroll[1] })
  return h('div', { className: 'gridArea' }, wrap, valuePane(t, view))
}

function cellAt(e) {
  const td = e.target.closest('td')
  if (!td || td.dataset.r == null) return null
  const r = td.dataset.r.startsWith('n') ? td.dataset.r : +td.dataset.r
  return { td, r, c: td.dataset.c == null ? null : +td.dataset.c }
}

function gridClick(t, view, e) {
  const at = cellAt(e)
  if (!at) return
  const g = view.g
  if (e.target.dataset.fk && typeof at.r === 'number') return openRef(t, view, e.target.dataset.fk, at.r)
  if (at.c == null) {
    if (typeof at.r !== 'number') return
    if (e.shiftKey && g.last != null) {
      const vis = visibleRows(view).map((x) => x.i)
      const [a, b] = [vis.indexOf(g.last), vis.indexOf(at.r)].sort((x, y) => x - y)
      vis.slice(a, b + 1).forEach((i) => g.sel.add(i))
    } else if (e.ctrlKey || e.metaKey) {
      if (g.sel.has(at.r)) g.sel.delete(at.r)
      else g.sel.add(at.r)
    } else {
      g.sel = new Set(g.sel.size === 1 && g.sel.has(at.r) ? [] : [at.r])
    }
    g.last = at.r
    return render()
  }
  g.cell = { r: at.r, c: at.c }
  document.querySelectorAll('.grid td.cur').forEach((x) => x.classList.remove('cur'))
  at.td.classList.add('cur')
  document.querySelector('.valuePane')?.replaceWith(valuePane(t, view))
}

function canEdit(t) {
  const c = conn(t.connId)
  return !!(t.kind === 'table' && t.meta && pkOf(t).length && c && !c.readonly && !/VIEW/.test(t.tableType || ''))
}

function gridDblClick(t, view, e) {
  const at = cellAt(e)
  if (!at || at.c == null || !(view.table || view.edit) || !canEdit(t) || e.target.dataset.fk) return
  if (view.edit && !view.edit.cols[at.c]) return toast(L('notEditable'))
  const base = valueAt(t, view, at.r, at.c)
  if (base != null && masked(t.connId, view.columns[at.c].name)) return toast(L('maskedEdit'))
  if (base && typeof base === 'object') return toast(L('cutValue'))
  const input = h('input', { className: 'cellInput', value: base == null ? '' : base })
  let done = false
  const finish = (save) => {
    if (done) return
    done = true
    if (save && input.value !== (base ?? '')) setCell(t, view, at.r, at.c, input.value)
    else render()
  }
  input.addEventListener('keydown', (k) => {
    if (k.key === 'Enter') finish(true)
    else if (k.key === 'Escape') finish(false)
    k.stopPropagation()
  })
  input.addEventListener('blur', () => finish(true))
  at.td.replaceChildren(input)
  input.focus()
  input.select()
}

function setCell(t, view, r, c, value) {
  const name = view.columns[c].name
  if (typeof r === 'string') t.edits.ins[+r.slice(1)][name] = value
  else if (value === view.rows[r][c]) {
    if (t.edits.upd[r]) delete t.edits.upd[r][name]
  } else (t.edits.upd[r] ||= {})[name] = value
  if (typeof r === 'number' && t.edits.upd[r] && !Object.keys(t.edits.upd[r]).length) delete t.edits.upd[r]
  render()
}

function gridKey(t, view, e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'c' && !window.getSelection()?.toString()) {
    const g = view.g
    if (g.sel.size) {
      e.preventDefault()
      return copy(serialize('tsv', view.columns, visibleRows(view).filter(({ i }) => g.sel.has(i)).map(({ row }) => row)).split('\n').slice(1).join('\n'))
    }
    if (g.cell) {
      e.preventDefault()
      return copy(plain(valueAt(t, view, g.cell.r, g.cell.c)) ?? 'NULL')
    }
  }
  if (e.key === 'Delete' && (view.table || view.edit) && canEdit(t) && view.g.sel.size) markDeleted(t, view)
}

function gridMenu(t, view, e) {
  const th = e.target.closest('th[data-c]')
  const at = th ? { c: +th.dataset.c } : cellAt(e)
  if (!at || at.c == null) return
  const col = view.columns[at.c]
  const hide = masked(t.connId, col.name)
  const mask = { label: L(hide ? 'unmask' : 'mask', col.name), run: () => { (state.masks[t.connId] ||= {})[col.name] = !hide; keepUi(); render() } }
  if (th) return openMenu(e, [mask])
  const v = valueAt(t, view, at.r, at.c)
  const fk = view.table && fkByColumn(t)[col.name]
  openMenu(e, [
    { label: L('copyValue'), run: () => copy(plain(v) ?? 'NULL') },
    typeof at.r === 'number' && { label: L('copyRow'), run: () => copy(serialize('tsv', view.columns, [view.rows[at.r]]).split('\n')[1]) },
    ...(view.table && typeof at.r === 'number' && !(v && typeof v === 'object') ? filterItems(t, col, hide ? null : v) : []),
    fk && v != null && typeof at.r === 'number' && { label: L('openRef'), run: () => openRef(t, view, col.name, at.r) },
    (view.table || (view.edit && view.edit.cols[at.c])) && canEdit(t) && !(v && typeof v === 'object') && { label: L('setNull'), run: () => setCell(t, view, at.r, at.c, null) },
    '-',
    mask,
  ])
}

function filterItems(t, col, v) {
  const name = qi(t.connId, col.name)
  const short = (x) => (x.length > 30 ? x.slice(0, 30) + '…' : x)
  const num = v != null && isNum(col.type) && /^-?\d+(\.\d+)?$/.test(v)
  const value = v == null ? null : num ? v : lit(v)
  const add = (cond) => () => {
    if (pendingCount(t)) return toast(L('pendingFirst'))
    t.where = t.where ? `${/\bor\b/i.test(t.where) ? `(${t.where})` : t.where} AND ${cond}` : cond
    t.offset = 0
    t.count = null
    keepUi()
    load(t)
  }
  return [
    '-',
    { label: L('filterBy'), head: true },
    v != null && { label: `${col.name} = ${short(value)}`, run: add(`${name} = ${value}`) },
    v != null && { label: `${col.name} <> ${short(value)}`, run: add(`${name} <> ${value}`) },
    v != null && !num && v.length <= 200 && { label: `${col.name} LIKE '%${short(v)}%'`, run: add(`${name} LIKE ${lit(`%${v}%`)}`) },
    { label: `${col.name} IS NULL`, run: add(`${name} IS NULL`) },
    { label: `${col.name} IS NOT NULL`, run: add(`${name} IS NOT NULL`) },
    t.where && { label: L('clearFilters'), run: () => { t.where = ''; t.offset = 0; t.count = null; keepUi(); load(t) } },
  ]
}

function orderText(t) {
  return (t.order || []).map((o) => qi(t.connId, o.column) + (o.desc ? ' DESC' : '')).join(', ')
}

function lineEditor(t, field, text, hint, enter) {
  const key = `${t.key}#${field}`
  let ed = editors.get(key)
  if (!ed && window.SqlEditor) {
    const host = h('div', { className: 'lineHost' })
    ed = SqlEditor.line(host, { doc: text, dialect: dialect(t.connId), hint, on: { enter: () => enter(ed.doc.trim()) } })
    ed.host = host
    editors.set(key, ed)
  }
  if (!ed) return null
  if (!ed.focused && ed.doc !== text) ed.setDoc(text)
  const cols = (t.meta?.columns || []).map((x) => x.name)
  if (OPT.completion && cols.length && ed.cols !== cols.join()) {
    ed.cols = cols.join()
    ed.setColumns(t.table, cols)
  }
  return ed
}

function sortBy(t, view, ci, add) {
  if (!view.table) {
    const g = view.g
    g.sort = g.sort?.col !== ci ? { col: ci, desc: false } : g.sort.desc ? null : { col: ci, desc: true }
    return refreshGrid(t, view)
  }
  if (pendingCount(t)) return toast(L('pendingFirst'))
  const name = view.columns[ci].name
  const order = t.order || []
  const at = order.findIndex((o) => o.column === name)
  const next = at < 0 ? { column: name, desc: false } : order[at].desc ? null : { column: name, desc: true }
  t.orderBy = ''
  if (!add) t.order = next ? [next] : []
  else if (at < 0) t.order = [...order, next]
  else t.order = next ? order.map((o) => (o.column === name ? next : o)) : order.filter((o) => o.column !== name)
  t.offset = 0
  keepUi()
  load(t)
}

function valuePane(t, view) {
  const g = view.g
  const col = g.cell && view.columns[g.cell.c]
  if (!col || !t.showValue) return h('div', { className: 'valuePane hidden' })
  const r = g.cell.r
  const raw = valueAt(t, view, r, g.cell.c)
  const hide = raw != null && masked(t.connId, col.name)
  const editable = !hide && (view.table || (view.edit && view.edit.cols[g.cell.c])) && canEdit(t) && !(raw && typeof raw === 'object')
  let text = plain(raw) ?? ''
  if (!editable && /^\s*[[{]/.test(text)) {
    try {
      text = JSON.stringify(JSON.parse(text), null, 2)
    } catch {
    }
  }
  const area = hide ? h('textarea', { className: 'valueText', value: MASK, readOnly: true }) : raw && raw.image ? h('div', { className: 'valueImage' }, h('img', { src: raw.image, alt: col.name })) : h('textarea', { className: 'valueText', value: text, readOnly: !editable, spellcheck: false })
  return h('div', { className: 'valuePane' },
    h('div', { className: 'bar' },
      h('strong', {}, col.name), h('span', { className: 'muted' }, col.type), raw === null && h('span', { className: 'null' }, 'NULL'),
      raw && typeof raw === 'object' && h('span', { className: 'muted' }, raw.image ? raw.cut : L('cutNote')),
      h('span', { className: 'grow' }),
      editable && h('button', { onclick: () => setCell(t, view, r, g.cell.c, area.value) }, L('apply')),
      editable && h('button', { onclick: () => setCell(t, view, r, g.cell.c, null) }, 'NULL'),
      h('button', { onclick: () => copy(plain(raw) ?? 'NULL') }, L('copy'))),
    area)
}

function recordView(t, view, rows) {
  const g = view.g
  const at = Math.max(0, rows.findIndex(({ i }) => i === g.cell?.r))
  const cur = rows[at]
  if (!cur) return h('p', { className: 'muted' }, L('lines', 0))
  const go = (d) => {
    const next = rows[at + d]
    if (next) {
      g.cell = { r: next.i, c: g.cell?.c || 0 }
      render()
    }
  }
  return h('div', { className: 'record' },
    h('div', { className: 'bar' }, h('button', { disabled: at === 0, onclick: () => go(-1) }, '‹'), h('span', { className: 'muted' }, `${at + 1} / ${rows.length}`), h('button', { disabled: at >= rows.length - 1, onclick: () => go(1) }, '›')),
    h('div', { className: 'gridWrap' }, h('table', { className: 'grid recordGrid' }, h('tbody', {}, view.columns.map((c, ci) => {
      const v = valueAt(t, view, cur.i, ci)
      return h('tr', {}, h('th', { title: c.type }, c.name), h('td', { className: v === null ? 'null' : '', 'data-r': cur.i, 'data-c': ci, onclick: () => { g.cell = { r: cur.i, c: ci }; render() } }, v == null ? 'NULL' : masked(t.connId, c.name) ? MASK : plain(v)))
    })))))
}


function openTable(id, schema, table, opts = {}) {
  const key = `table:${id}:${schema}:${table}`
  let t = tab(key)
  if (t && opts.where != null && pendingCount(t)) {
    activate(key)
    return toast(L('pendingFirst'))
  }
  if (!t) {
    t = { key, kind: 'table', connId: id, schema, table, view: 'rows', offset: 0, where: '', order: [], edits: { upd: {}, ins: [], del: [] }, g: { sel: new Set(), cell: null, record: false, find: '' } }
  }
  const info = (state.trees[id]?.schemas || []).find((s) => s.name === schema)?.tables?.find((x) => x.name === table)
  if (info) t.tableType = info.type
  if (opts.where != null) {
    t.where = opts.where
    t.offset = 0
    t.count = null
    t.view = 'rows'
  }
  if (opts.view) t.view = opts.view
  if (opts.panel) {
    t.view = 'rows'
    t.panel = opts.panel
  }
  openTab(t)
  if (!t.busy) load(t)
  return t
}

function load(t, again = false) {
  if (t.view === 'rows' && pendingCount(t)) {
    render()
    return toast(L('pendingFirst'))
  }
  t.busy = true
  t.again = again
  t.error = ''
  if (t.view === 'rows') send('rows', { id: t.connId, schema: t.schema, table: t.table, where: t.where || '', order: t.order || [], orderBy: t.orderBy || '', limit: pageSize(t), offset: t.offset || 0, meta: !t.meta, count: !!t.wantCount, tab: t.key })
  else if (t.view === 'structure') send('columns', { id: t.connId, schema: t.schema, table: t.table, tab: t.key })
  else send('ddl', { id: t.connId, schema: t.schema, name: t.table, kind: 'table', tab: t.key })
  render()
}

const pkOf = (t) => (t.meta?.columns || []).filter((c) => c.pk).map((c) => c.name)
const pendingCount = (t) => (t.edits ? Object.keys(t.edits.upd).length + t.edits.ins.length + t.edits.del.length : 0)

function fkByColumn(t) {
  const by = {}
  const all = t.meta?.foreignKeys || []
  for (const k of all) by[k.column] = all.filter((x) => x.name === k.name && x.refTable === k.refTable)
  return by
}

function openRef(t, view, column, r) {
  const parts = fkByColumn(t)[column]
  if (!parts) return
  const where = parts.map((p) => {
    const ci = view.columns.findIndex((c) => c.name === p.column)
    const v = plain(view.rows[r][ci])
    return `${qi(t.connId, p.refColumn)} ${v == null ? 'IS NULL' : '= ' + lit(v)}`
  }).join(' AND ')
  openTable(t.connId, parts[0].refSchema || t.schema, parts[0].refTable, { where })
}

function markDeleted(t, view) {
  for (const i of view.g.sel) if (!t.edits.del.includes(i)) t.edits.del.push(i)
  view.g.sel = new Set()
  render()
}

// Deletions first, so that a freed key can be inserted again.
function changes(t) {
  const pk = pkOf(t)
  const cols = t.result.columns.map((c) => c.name)
  const key = (i) => Object.fromEntries(pk.map((name) => [name, t.result.rows[i][cols.indexOf(name)]]))
  return [
    ...t.edits.del.map((i) => ({ op: 'delete', key: key(i) })),
    ...Object.entries(t.edits.upd).filter(([i]) => !t.edits.del.includes(+i)).map(([i, values]) => ({ op: 'update', key: key(+i), values })),
    ...t.edits.ins.map((values) => ({ op: 'insert', values })),
  ]
}

function previewSql(t, list) {
  const name = qt(t.connId, t.schema, t.table)
  const where = (key) => Object.entries(key).map(([k, v]) => `${qi(t.connId, k)} ${v == null ? 'IS NULL' : '= ' + lit(v)}`).join(' AND ')
  return list.map((ch) => (ch.op === 'delete' ? `DELETE FROM ${name} WHERE ${where(ch.key)};`
    : ch.op === 'update' ? `UPDATE ${name} SET ${Object.entries(ch.values).map(([k, v]) => `${qi(t.connId, k)} = ${lit(v)}`).join(', ')} WHERE ${where(ch.key)};`
      : Object.keys(ch.values).length ? `INSERT INTO ${name} (${Object.keys(ch.values).map((k) => qi(t.connId, k)).join(', ')}) VALUES (${Object.values(ch.values).map(lit).join(', ')});`
        : `INSERT INTO ${name} DEFAULT VALUES;`)).join('\n')
}

function submit(t) {
  const list = changes(t)
  if (list.some((ch) => ch.key && Object.values(ch.key).some((v) => v && typeof v === 'object'))) return toast(L('cutKey'))
  const go = (confirm) => {
    t.busy = true
    t.error = ''
    send('edit', { id: t.connId, schema: t.schema, table: t.table, changes: list, confirm, tab: t.key })
    render()
  }
  const prod = conn(t.connId)?.prod
  t.confirm = { read: !prod, go, what: L('preview') + '\n\n' + previewSql(t, list), typed: '' }
  render()
}

function tableView(t) {
  const c = conn(t.connId)
  const sub = (view, label) => h('button', { className: t.view === view ? 'on' : '', onclick: () => { if (t.view !== view) { t.view = view; keepUi(); activate(t.key) } } }, label)
  return h('section', { className: 'view tableView' },
    h('div', { className: 'bar' },
      h('span', { className: 'path' }, `${c ? c.name : ''} › ${t.schema} › `, h('strong', {}, t.table)),
      h('nav', { className: 'subTabs inline' }, sub('rows', L('rows')), sub('structure', L('structure')), sub('ddl', L('ddl'))),
      h('span', { className: 'grow' }),
      t.view === 'rows' && autoSelect(t),
      h('button', { onclick: () => load(t), disabled: t.busy, title: 'F5' }, '⟳ ' + L('refresh'))),
    c && c.prod && h('div', { className: 'prodBanner' }, L('prodBanner')),
    t.view === 'rows' ? rowsView(t) : t.view === 'structure' ? structureView(t) : ddlView(t, t.ddl),
  )
}

function rowsView(t) {
  const r = t.result
  const c = conn(t.connId)
  const n = pendingCount(t)
  const editable = canEdit(t)
  const view = r && { columns: r.columns, rows: r.rows, g: t.g, table: t }
  const apply = () => {
    if (pendingCount(t)) return toast(L('pendingFirst'))
    t.offset = 0
    t.count = null
    keepUi()
    load(t)
  }
  const whereEd = lineEditor(t, 'where', t.where || '', L('where'), (v) => { t.where = v; apply() })
  const orderEd = lineEditor(t, 'order', t.orderBy || orderText(t), L('orderBy'), (v) => { t.orderBy = v === orderText(t) ? '' : v; if (t.orderBy) t.order = []; apply() })
  const from = (t.offset || 0) + 1
  const to = (t.offset || 0) + (r?.rows.length || 0)
  return [
    h('div', { className: 'bar' },
      h('span', { className: 'kw' }, 'WHERE'), whereEd ? whereEd.host : null,
      h('span', { className: 'kw' }, 'ORDER BY'), orderEd ? orderEd.host : null,
      (t.where || t.orderBy || (t.order || []).length > 0) && h('button', { title: L('clearFilters'), onclick: () => { t.where = ''; t.orderBy = ''; t.order = []; apply() } }, '× ' + L('clear'))),
    h('div', { className: 'bar' },
      editable && h('button', { onclick: () => { t.edits.ins.unshift({}); render() } }, L('addRow')),
      editable && h('button', { disabled: !t.g.sel.size, onclick: () => {
        const auto = new Set((t.meta?.columns || []).filter((x) => x.auto).map((x) => x.name))
        for (const i of t.g.sel) t.edits.ins.unshift(Object.fromEntries(r.columns.map((col, ci) => [col.name, r.rows[i][ci]]).filter(([name, v]) => !auto.has(name) && !(v && typeof v === 'object'))))
        render()
      } }, L('dupRow')),
      editable && h('button', { disabled: !t.g.sel.size, title: 'Suppr', onclick: () => markDeleted(t, view) }, L('delRows')),
      editable && n > 0 && h('button', { className: 'primary', disabled: t.busy, onclick: () => submit(t) }, L('submit', n)),
      editable && n > 0 && h('button', { onclick: () => { t.edits = { upd: {}, ins: [], del: [] }; t.confirm = null; render() } }, L('revert')),
      !editable && t.meta && h('span', { className: 'muted' }, c?.readonly ? L('readonlyConn') : !pkOf(t).length ? L('noPk') : ''),
      h('span', { className: 'grow' }),
      r && h('span', { className: 'muted meta' }, r.rows.length ? L('page', from, to, t.count) : L('lines', 0), r.ms != null ? ` · ${r.ms} ms` : ''),
      t.count == null && r && h('button', { disabled: t.busy, onclick: () => { t.wantCount = true; load(t) } }, L('count')),
      h('select', { className: 'pageSize', 'aria-label': L('pageSize'), title: L('pageSize'), onchange: (e) => { t.limit = Number(e.target.value); t.offset = 0; keepUi(); load(t) } },
        [...new Set([50, 100, 200, 500, 1000, pageSize(t)])].sort((a, b) => a - b).map((n) => h('option', { value: n, selected: n === pageSize(t) ? 'selected' : null }, L('perPage', n)))),
      h('button', { disabled: t.busy || !t.offset, title: L('first'), 'aria-label': L('first'), onclick: () => { t.offset = 0; load(t) } }, '«'),
      h('button', { disabled: t.busy || !t.offset, onclick: () => { t.offset = Math.max(0, (t.offset || 0) - pageSize(t)); load(t) } }, L('prev')),
      h('button', { disabled: t.busy || !r || !r.truncated, onclick: () => { t.offset = (t.offset || 0) + pageSize(t); load(t) } }, L('next')),
      t.count != null && h('button', { disabled: t.busy || !r || !r.truncated, title: L('last'), 'aria-label': L('last'), onclick: () => { t.offset = Math.max(0, Math.floor((t.count - 1) / pageSize(t)) * pageSize(t)); load(t) } }, '»')),
    h('div', { className: 'bar' },
      view && copyButton(view),
      h('button', { onclick: () => { t.panel = t.panel === 'export' ? null : 'export'; render() } }, L('export')),
      !/VIEW/.test(t.tableType || '') && !c?.readonly && h('button', { onclick: () => { t.panel = t.panel === 'import' ? null : 'import'; render() } }, L('import')),
      !/VIEW/.test(t.tableType || '') && !c?.readonly && h('button', { onclick: () => { t.panel = t.panel === 'generate' ? null : 'generate'; render() } }, L('generate2')),
      h('button', { className: t.showValue ? 'on' : '', onclick: () => { t.showValue = !t.showValue; render() } }, L('value')),
      h('button', { onclick: () => { t.g.record = !t.g.record; render() } }, t.g.record ? L('grid') : L('record'))),
    t.panel === 'export' && exportPanel(t, { table: true }),
    t.panel === 'import' && importPanel(t),
    t.panel === 'generate' && generatePanel(t),
    confirmBar(t),
    t.note && h('p', { className: 'ok' }, t.note),
    t.error && h('p', { className: 'error' }, t.error),
    t.busy && !t.again ? h('p', { className: 'muted' }, L('loading')) : view && gridView(t, view),
  ]
}

function exportPanel(t, { sql, table }) {
  const ex = (t.ex ||= { format: 'csv;', dir: '', name: table ? t.table : 'resultat' })
  const formats = [['csv;', 'CSV ; (Excel FR)'], ['csv,', 'CSV ,'], ['tsv', 'TSV'], ['json', 'JSON'], ['sql', 'SQL INSERT'], ['md', 'Markdown']]
  const go = () => {
    const [format, sep] = ex.format.startsWith('csv') ? ['csv', ex.format.slice(3)] : [ex.format, '']
    const msg = { id: t.connId, format, sep, dir: ex.dir.trim(), name: ex.name.trim(), tab: t.key }
    if (table) Object.assign(msg, { schema: t.schema, table: t.table, where: t.where || '', order: t.order || [], orderBy: t.orderBy || '' })
    else msg.sql = sql
    const run = (confirm) => {
      t.exporting = true
      t.exportNote = t.error = ''
      send('export', { ...msg, confirm })
      render()
    }
    if (table) run('')
    else ask(t, true, run, sql)
  }
  return h('div', { className: 'panelBox' },
    h('div', { className: 'muted' }, L('exportTitle')),
    h('div', { className: 'bar' },
      h('select', { onchange: (e) => { ex.format = e.target.value } }, formats.map(([v, label]) => h('option', { value: v, selected: ex.format === v ? 'selected' : null }, label))),
      h('input', { value: ex.dir, placeholder: L('folder'), oninput: (e) => { ex.dir = e.target.value } }),
      h('input', { value: ex.name, placeholder: L('fileName'), className: 'short2', oninput: (e) => { ex.name = e.target.value } }),
      h('button', { className: 'primary', disabled: t.exporting, onclick: go }, t.exporting ? L('loading') : L('doExport')),
      h('button', { title: L('close'), onclick: () => { t.panel = null; render() } }, '×')),
    t.exportNote && h('p', { className: 'ok' }, t.exportNote, ' ', h('button', { className: 'mini', onclick: () => copy(t.exportPath) }, L('copy'))))
}

function importPanel(t) {
  const im = (t.im ||= { text: '', emptyNull: true })
  const go = () => {
    if (!im.text.trim()) return
    if (im.text.length > 8_000_000) return toast(L('tooBig'))
    const run = (confirm) => {
      t.busy = true
      t.error = t.note = ''
      send('import', { id: t.connId, schema: t.schema, table: t.table, csv: im.text, emptyNull: im.emptyNull, confirm, tab: t.key })
      render()
    }
    ask(t, false, run, `${fr ? 'Import dans' : 'Import into'} ${qt(t.connId, t.schema, t.table)}`)
  }
  return h('div', { className: 'panelBox' },
    h('div', { className: 'muted' }, L('importTitle')),
    h('div', { className: 'bar' },
      h('input', { type: 'file', accept: '.csv,.tsv,.txt,text/csv', onchange: (e) => {
        const f = e.target.files[0]
        if (!f) return
        if (f.size > 8_000_000) return toast(L('tooBig'))
        f.text().then((text) => { im.text = text; render() })
      } }),
      h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: im.emptyNull, onchange: (e) => { im.emptyNull = e.target.checked } }), L('emptyNull')),
      h('button', { className: 'primary', disabled: t.busy, onclick: go }, L('doImport')),
      h('button', { title: L('close'), onclick: () => { t.panel = null; render() } }, '×')),
    h('textarea', { className: 'csvBox', value: im.text, placeholder: L('pasteCsv'), spellcheck: false, oninput: (e) => { im.text = e.target.value } }))
}

function structureView(t) {
  const r = t.structure
  if (t.error) return h('p', { className: 'error' }, t.error)
  if (t.busy || !r) return h('p', { className: 'muted' }, L('loading'))
  const link = (schema, table, label) => h('a', { href: '#', onclick: (e) => { e.preventDefault(); openTable(t.connId, schema || t.schema, table) } }, label)
  const fk = Object.fromEntries((r.foreignKeys || []).map((f) => [f.column, f]))
  return h('div', { className: 'structure' },
    h('div', { className: 'bar' }, h('button', { onclick: () => copy(r.columns.map((c) => c.name).join(', ')) }, L('copyCols'))),
    h('div', { className: 'gridWrap' }, h('table', { className: 'grid' },
      h('thead', {}, h('tr', {}, [L('column'), L('type'), L('nullable'), L('default'), L('fks'), L('comment')].map((x) => h('th', {}, x)))),
      h('tbody', {}, r.columns.map((c) => h('tr', {},
        h('td', { className: c.pk ? 'pk' : '' }, (c.pk ? '🔑 ' : '') + c.name),
        h('td', {}, c.type + (c.auto ? ` · ${L('auto')}` : '')),
        h('td', {}, c.nullable ? '✓' : ''),
        h('td', { className: c.default == null ? 'null' : '' }, c.default == null ? '' : c.default),
        h('td', {}, fk[c.name] ? link(fk[c.name].refSchema, fk[c.name].refTable, `→ ${fk[c.name].refTable}.${fk[c.name].refColumn}`) : ''),
        h('td', { className: 'muted' }, c.comment || '')))))),
    r.indexes.length > 0 && h('h4', {}, L('indexes')),
    r.indexes.map((i) => h('div', { className: 'line' }, h('code', {}, i.name), ` (${i.columns.join(', ')})`, i.unique ? ` · ${L('unique')}` : '')),
    (r.referencedBy || []).length > 0 && h('h4', {}, L('refBy')),
    (r.referencedBy || []).map((f) => h('div', { className: 'line' }, link(f.schema, f.table, `${f.table}.${f.column}`), ` → ${f.refColumn}`, h('span', { className: 'muted' }, ` (${f.name})`))))
}

function ddlView(t, text) {
  if (t.error) return h('p', { className: 'error' }, t.error)
  if (t.busy || text == null) return h('p', { className: 'muted' }, L('loading'))
  const key = `${t.key}#ddl`
  let ed = editors.get(key)
  if (ed && ed.doc !== text) ed.setDoc(text)
  if (!ed && window.SqlEditor) {
    const host = h('div', { className: 'editorHost code' })
    ed = SqlEditor.create(host, { doc: text, dialect: dialect(t.connId), readOnly: true })
    ed.host = host
    editors.set(key, ed)
  }
  return h('div', { className: 'ddl' },
    h('div', { className: 'bar' },
      h('button', { onclick: () => copy(text) }, L('copy')),
      h('button', { onclick: () => {
        const c = openConsole(t.connId)
        const e2 = editors.get(c.key)
        if (e2) e2.append(text)
        else c.append = text
        render()
      } }, L('openConsole'))),
    ed ? ed.host : h('pre', {}, text))
}

function openCode(id, schema, name, objKind, sig) {
  const key = `code:${id}:${schema}:${name}(${sig || ''})`
  const t = openTab({ key, kind: 'code', connId: id, schema, name, objKind, sig })
  if (t.ddl == null && !t.busy) {
    t.busy = true
    send('ddl', { id, schema, name, kind: objKind, sig: sig || '', tab: key })
  }
  render()
}


function openDiagram(id, schema) {
  openTab({ key: `diagram:${id}:${schema}`, kind: 'diagram', connId: id, schema, zoom: 1 })
  needSchema(id, schema)
  render()
}

function diagramLayout(info) {
  const tables = info.tables
  const names = new Set(tables.map((t) => t.name))
  const links = info.foreignKeys.filter((f) => names.has(f.table) && names.has(f.refTable))
  const parents = {}
  const linked = new Set()
  for (const f of links) {
    linked.add(f.table)
    linked.add(f.refTable)
    if (f.table !== f.refTable) (parents[f.table] ||= new Set()).add(f.refTable)
  }
  const rank = {}
  const visit = (name, path) => {
    if (rank[name] != null) return rank[name]
    if (path.has(name)) return 0
    path.add(name)
    let r = 0
    for (const p of parents[name] || []) r = Math.max(r, visit(p, path) + 1)
    path.delete(name)
    return (rank[name] = r)
  }
  tables.forEach((t) => visit(t.name, new Set()))
  const W = 230
  const GAP = 70
  const ROW = 17
  const HEAD = 26
  const MAX = 14
  const perRow = Math.max(4, Math.ceil(Math.sqrt(tables.length * 1.4)))
  const top = Math.max(0, ...tables.filter((t) => linked.has(t.name)).map((t) => rank[t.name]))
  const groups = []
  for (let r = 0; r <= top; r++) groups.push(tables.filter((t) => linked.has(t.name) && rank[t.name] === r))
  groups.push(tables.filter((t) => !linked.has(t.name)))
  const col = {}
  const boxes = {}
  let y = 20
  let widest = 1
  for (const group of groups) {
    const place = (t) => {
      const ps = [...(parents[t.name] || [])].filter((p) => col[p] != null)
      return ps.length ? ps.reduce((sum, p) => sum + col[p], 0) / ps.length : Infinity
    }
    const sorted = [...group].sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name))
    for (let start = 0; start < sorted.length; start += perRow) {
      const row = sorted.slice(start, start + perRow)
      widest = Math.max(widest, row.length)
      let tallest = 0
      row.forEach((t, k) => {
        const shown = Math.min(t.columns.length, MAX)
        const height = HEAD + shown * ROW + (t.columns.length > MAX ? ROW : 0) + 8
        boxes[t.name] = { x: 20 + k * (W + GAP), y, w: W, h: height, t, shown }
        col[t.name] = k
        tallest = Math.max(tallest, height)
      })
      y += tallest + 70
    }
  }
  return { boxes, links, width: 20 + widest * (W + GAP), height: y, ROW, HEAD }
}

function linkPath(a, b) {
  const ax = a.x + a.w / 2
  const bx = b.x + b.w / 2
  if (a === b) return `M${a.x + a.w} ${a.y + 14} h24 v${a.h / 2} h-24`
  if (a.y >= b.y + b.h) return `M${ax} ${a.y} C${ax} ${a.y - 45} ${bx} ${b.y + b.h + 45} ${bx} ${b.y + b.h}`
  if (b.y >= a.y + a.h) return `M${ax} ${a.y + a.h} C${ax} ${a.y + a.h + 45} ${bx} ${b.y - 45} ${bx} ${b.y}`
  const right = b.x > a.x
  const x1 = right ? a.x + a.w : a.x
  const x2 = right ? b.x : b.x + b.w
  return `M${x1} ${a.y + 13} C${x1 + (right ? 30 : -30)} ${a.y + 13} ${x2 + (right ? -30 : 30)} ${b.y + 13} ${x2} ${b.y + 13}`
}

function mermaid(info) {
  const id = (s) => s.replace(/[^A-Za-z0-9_]/g, '_')
  const lines = ['erDiagram']
  for (const t of info.tables) {
    lines.push(`  ${id(t.name)} {`)
    for (const c of t.columns) lines.push(`    ${id(c.type.split(/[\s(]/)[0] || 'col')} ${id(c.name)}${c.pk ? ' PK' : ''}`)
    lines.push('  }')
  }
  for (const f of info.foreignKeys) lines.push(`  ${id(f.refTable)} ||--o{ ${id(f.table)} : "${f.columns.join(', ')}"`)
  return lines.join('\n')
}

function diagramView(t) {
  const info = state.schemas[schemaKey(t.connId, t.schema)]
  const c = conn(t.connId)
  const zoom = (d) => () => { t.zoom = Math.min(2, Math.max(0.3, (t.zoom || 1) + d)); keepUi(); render() }
  const bar = h('div', { className: 'bar' },
    h('span', { className: 'path' }, `${c ? c.name : ''} › `, h('strong', {}, t.schema)),
    h('button', { onclick: zoom(-0.15) }, L('zoomOut')),
    h('span', { className: 'muted' }, `${Math.round((t.zoom || 1) * 100)} %`),
    h('button', { onclick: zoom(0.15) }, L('zoomIn')),
    h('span', { className: 'grow' }),
    info?.tables && h('button', { onclick: () => copy(mermaid(info)) }, L('mermaid')),
    h('button', { onclick: () => { delete state.schemas[schemaKey(t.connId, t.schema)]; needSchema(t.connId, t.schema); render() } }, '⟳ ' + L('refresh')))
  if (!info || info.loading) return h('section', { className: 'view' }, bar, h('p', { className: 'muted' }, L('loading')))
  if (info.error) return h('section', { className: 'view' }, bar, h('p', { className: 'error' }, info.error))
  if (!info.tables.length) return h('section', { className: 'view' }, bar, h('p', { className: 'muted' }, L('noTables')))
  const lay = diagramLayout(info)
  const z = t.zoom || 1
  const fkCols = new Set(info.foreignKeys.flatMap((f) => f.columns.map((col) => `${f.table}.${col}`)))
  const lines = lay.links.map((f) => svg('path', { d: linkPath(lay.boxes[f.table], lay.boxes[f.refTable]), class: 'link', 'marker-end': 'url(#arrow)' },
    svg('title', {}, `${f.table}(${f.columns.join(', ')}) → ${f.refTable}(${f.refColumns.join(', ')})`)))
  const boxes = Object.values(lay.boxes).map((b) => svg('g', { class: 'box', transform: `translate(${b.x} ${b.y})`, ondblclick: () => openTable(t.connId, t.schema, b.t.name) },
    svg('title', {}, `${b.t.name} · ${fr ? 'double-clic : ouvrir' : 'double-click: open'}`),
    svg('rect', { width: b.w, height: b.h, rx: 6, class: /VIEW/.test(b.t.type) ? 'frame view' : 'frame' }),
    svg('rect', { width: b.w, height: lay.HEAD, rx: 6, class: 'head' }),
    svg('text', { x: 10, y: 17, class: 'title' }, b.t.name.length > 28 ? b.t.name.slice(0, 27) + '…' : b.t.name),
    b.t.columns.slice(0, b.shown).map((col, k) => {
      const isFk = fkCols.has(`${b.t.name}.${col.name}`)
      return svg('text', { x: 10, y: lay.HEAD + 13 + k * lay.ROW, class: col.pk ? 'col pk' : isFk ? 'col fk' : 'col' },
        `${col.pk ? '🔑 ' : isFk ? '↗ ' : ''}${col.name.length > 20 ? col.name.slice(0, 19) + '…' : col.name}`,
        svg('tspan', { class: 'ctype', x: b.w - 8, 'text-anchor': 'end' }, (col.type || '').slice(0, 12)))
    }),
    b.t.columns.length > b.shown && svg('text', { x: 10, y: lay.HEAD + 13 + b.shown * lay.ROW, class: 'col more' }, L('moreCols', b.t.columns.length - b.shown))))
  const pic = svg('svg', { width: lay.width * z, height: lay.height * z, viewBox: `0 0 ${lay.width} ${lay.height}`, class: 'diagram' },
    svg('defs', {}, svg('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, svg('path', { d: 'M0 0 L10 5 L0 10 z', class: 'arrowHead' }))),
    lines, boxes)
  return h('section', { className: 'view' }, bar, h('div', { className: 'diagramWrap' }, pic))
}


function field(label, input, hint) {
  return h('label', { className: 'field' }, h('span', {}, label), input, hint && h('small', { className: 'muted' }, hint))
}

function openForm(c) {
  const key = c && c.id ? `form:${c.id}` : `form:new:${Date.now()}`
  openTab({ key, kind: 'form', draft: c ? JSON.parse(JSON.stringify(c)) : { name: '', type: 'postgresql', host: '', port: '', database: '', user: '', file: '', params: '', ssh: null, k8s: null, prod: false, readonly: false, color: '' }, password: '' })
}

function formView(t) {
  const d = t.draft
  const set = (k) => (e) => { d[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value }
  const setSsh = (k) => (e) => { d.ssh = { ...(d.ssh || { host: '', port: '', user: '', key: '' }), [k]: e.target.value } }
  const setK8s = (k) => (e) => { d.k8s = { ...(d.k8s || { context: '', namespace: '', resource: '', port: '' }), [k]: e.target.value } }
  const via = d.k8s ? 'k8s' : d.ssh ? 'ssh' : ''
  const lite = d.type === 'sqlite'
  const busy = t.busy
  const act = (type) => () => { t.busy = true; t.error = t.note = ''; send(type, { conn: d, password: t.password, tab: t.key }); render() }
  return h('section', { className: 'view form' },
    field(L('name'), h('input', { value: d.name, oninput: set('name') })),
    field(L('type'), h('select', { onchange: (e) => { d.type = e.target.value; render() } }, Object.entries(TYPES).map(([k, v]) => h('option', { value: k, selected: d.type === k ? 'selected' : null }, v)))),
    lite
      ? field(L('file'), h('input', { value: d.file, placeholder: '~/projet/base.sqlite', oninput: set('file') }))
      : [
          !d.k8s && h('div', { className: 'row' },
            field(L('host'), h('input', { value: d.host, placeholder: '127.0.0.1', oninput: set('host') })),
            field(L('port'), h('input', { value: d.port, placeholder: PORTS[d.type], oninput: set('port'), className: 'short' }))),
          h('div', { className: 'row' },
            field(L('database'), h('input', { value: d.database, oninput: set('database') })),
            field(L('user'), h('input', { value: d.user, oninput: set('user') }))),
          field(L('password'), h('input', { type: 'password', value: t.password, placeholder: d.id ? L('unchanged') : '', oninput: (e) => { t.password = e.target.value } }), L('passwordHint')),
          field(L('params'), h('input', { value: d.params, placeholder: { sqlserver: 'encrypt=true;trustServerCertificate=false', oracle: '', mysql: 'useSsl=true' }[d.type] ?? 'sslmode=require', oninput: set('params') }), L('paramsHint')),
          field(L('tunnel'), h('select', { onchange: (e) => {
            d.ssh = e.target.value === 'ssh' ? d.ssh || { host: '', port: '', user: '', key: '' } : null
            d.k8s = e.target.value === 'k8s' ? d.k8s || { context: '', namespace: '', resource: '', port: '' } : null
            render()
          } }, [['', L('noTunnel')], ['ssh', 'SSH'], ['k8s', 'Kubernetes']].map(([v, label]) => h('option', { value: v, selected: via === v ? 'selected' : null }, label)))),
          d.ssh && h('div', { className: 'sshBox' },
            h('div', { className: 'row' },
              field(L('sshHost'), h('input', { value: d.ssh.host, placeholder: 'bastion', oninput: setSsh('host') })),
              field(L('sshPort'), h('input', { value: d.ssh.port, placeholder: '22', oninput: setSsh('port'), className: 'short' }))),
            h('div', { className: 'row' },
              field(L('sshUser'), h('input', { value: d.ssh.user, oninput: setSsh('user') })),
              field(L('sshKey'), h('input', { value: d.ssh.key, placeholder: '~/.ssh/id_ed25519', oninput: setSsh('key') })))),
          d.k8s && h('div', { className: 'sshBox' },
            h('div', { className: 'row' },
              field(L('k8sContext'), h('input', { value: d.k8s.context, placeholder: L('k8sCurrent'), oninput: setK8s('context') })),
              field(L('k8sNamespace'), h('input', { value: d.k8s.namespace, placeholder: 'default', oninput: setK8s('namespace') }))),
            h('div', { className: 'row' },
              field(L('k8sResource'), h('input', { value: d.k8s.resource, placeholder: 'svc/postgres', oninput: setK8s('resource') })),
              field(L('k8sPort'), h('input', { value: d.k8s.port, placeholder: PORTS[d.type], oninput: setK8s('port'), className: 'short' }))),
            h('p', { className: 'muted hint' }, L('k8sHint'))),
        ],
    h('div', { className: 'field' }, h('span', {}, L('color')),
      h('div', { className: 'swatches', role: 'radiogroup', 'aria-label': L('color') },
        [['', L('noColor'), null], ...Object.entries(COLORS).map(([k, v]) => [k, v[fr ? 0 : 1], v[2]])].map(([k, label, hex]) => h('button', {
          className: 'swatchPick' + ((d.color || '') === k ? ' on' : '') + (hex ? '' : ' none'), role: 'radio', 'aria-checked': (d.color || '') === k ? 'true' : 'false',
          'aria-label': label, title: label, style: hex ? `--conn: ${hex}` : null, onclick: () => { d.color = k; render() },
        })))),
    h('label', { className: 'check prodCheck' }, h('input', { type: 'checkbox', checked: d.prod, onchange: (e) => { d.prod = e.target.checked; if (d.prod && !d.color) d.color = 'red'; render() } }), L('prodBox')),
    h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: !!d.readonly, onchange: set('readonly') }), L('roBox')),
    t.error && h('p', { className: 'error' }, t.error),
    t.note && h('p', { className: 'ok' }, t.note),
    h('div', { className: 'bar' },
      h('button', { disabled: busy, onclick: act('test') }, L('test')),
      h('button', { className: 'primary', disabled: busy, onclick: act('save') }, L('save')),
      d.id && h('button', { disabled: busy, onclick: () => openForm({ ...d, id: '', name: `${d.name} (2)` }) }, L('duplicate')),
      d.id && h('button', { className: t.removing ? 'danger' : '', disabled: busy, onclick: () => {
        if (!t.removing) {
          t.removing = true
          return render()
        }
        t.busy = true
        send('delete', { id: d.id, tab: t.key })
        render()
      } }, t.removing ? L('confirmRemove') : L('remove')),
      busy && h('span', { className: 'muted' }, L('loading'))))
}


function toConsole(id, text, run) {
  const t = openConsole(id)
  const ed = editors.get(t.key)
  if (ed) ed.append(text)
  else t.append = text
  t.runAfter = !!run && !ed
  render()
  if (run && ed) setTimeout(() => runConsole(t, 'current'), 0)
}

function openTool(tool, id, schema = '', table = '') {
  const key = `${tool}:${id}:${schema}:${table}`
  const t = tab(key) || { key, kind: 'tool', tool, connId: id, schema, table }
  if (!state.trees[id]) loadTree(id)
  openTab(t)
  if (tool === 'dashboard' && !t.dash) refreshDashboard(t)
  return t
}

function toolView(t) {
  const c = conn(t.connId)
  const where = [c ? c.name : '', t.schema, t.table].filter(Boolean).join(' › ')
  const body = { dump: dumpView, dashboard: dashboardView, transfer: transferView, compare: compareView, builder: builderView }[t.tool]
  return h('section', { className: 'view tool' },
    c && c.prod && h('div', { className: 'prodBanner' }, L('prodBanner')),
    h('div', { className: 'bar' }, h('span', { className: 'path' }, where, ' › ', h('strong', {}, L(t.tool)))),
    body ? body(t, c) : null,
    confirmBar(t),
    t.note && h('p', { className: 'ok' }, t.note),
    t.error && h('p', { className: 'error' }, t.error),
    t.busy && t.tool !== 'dashboard' && h('p', { className: 'muted' }, L('running')))
}

function schemaSelect(id, value, set) {
  const list = (state.trees[id]?.schemas || []).map((s) => s.name)
  if (!list.length) return h('input', { value, placeholder: defaultSchema(id), oninput: (e) => set(e.target.value) })
  return h('select', { onchange: (e) => { set(e.target.value); render() } }, list.map((s) => h('option', { value: s, selected: s === value ? 'selected' : null }, s)))
}

function connSelect(value, set) {
  return h('select', { onchange: (e) => { set(e.target.value); if (!state.trees[e.target.value]) loadTree(e.target.value); render() } },
    (state.conns || []).map((x) => h('option', { value: x.id, selected: x.id === value ? 'selected' : null }, x.name + (x.prod ? ` (${L('prod')})` : ''))))
}

function dumpView(t, c) {
  t.what ||= 'all'
  const supported = c && ['postgresql', 'mysql', 'sqlite'].includes(c.type)
  return h('div', { className: 'form' },
    h('p', { className: 'muted hint' }, supported ? (c.type === 'sqlite' ? L('dumpSqlite') : L('dumpHint')) : L('dumpNone')),
    supported && c.type !== 'sqlite' && field(L('dumpWhat'), h('select', { onchange: (e) => { t.what = e.target.value } },
      [['all', L('dumpAll')], ['schema', L('dumpSchema')], ['data', L('dumpData')]].map(([v, label]) => h('option', { value: v, selected: t.what === v ? 'selected' : null }, label)))),
    supported && field(L('folder'), h('input', { value: t.dir || '', placeholder: L('downloads'), oninput: (e) => { t.dir = e.target.value } })),
    supported && h('div', { className: 'bar' }, h('button', { className: 'primary', disabled: t.busy, onclick: () => ask(t, true, (confirm) => {
      t.confirm = null
      t.busy = true
      t.error = t.note = ''
      send('dump', { id: t.connId, schema: t.schema, table: t.table, what: t.what, dir: t.dir || '', confirm, tab: t.key })
      render()
    }) }, L('dumpGo'))))
}

const STAT = {
  connections: ['Connexions', 'Connections'], active: ['Requêtes en cours', 'Running queries'], waiting: ['En attente d’un verrou', 'Waiting for a lock'],
  longest: ['Plus longue transaction (s)', 'Longest transaction (s)'], cacheHit: ['Lectures servies par le cache (%)', 'Reads served from cache (%)'],
  size: ['Taille de la base', 'Database size'], transactions: ['Transactions par seconde', 'Transactions per second'],
  rowsRead: ['Lignes lues par seconde', 'Rows read per second'], rowsWritten: ['Lignes écrites par seconde', 'Rows written per second'],
  queries: ['Requêtes par seconde', 'Queries per second'], slow: ['Requêtes lentes par seconde', 'Slow queries per second'],
  uptime: ['Démarré depuis (s)', 'Up for (s)'], tables: ['Tables', 'Tables'], indexes: ['Index', 'Indexes'],
}
const LISTS = { sessions: ['Sessions', 'Sessions'], locks: ['Verrous attendus', 'Locks waited for'], tables: ['Plus grosses tables', 'Largest tables'], objects: ['Objets', 'Objects'] }
const L2 = (pair) => pair[fr ? 0 : 1]

function compact(n, key) {
  if (n == null || Number.isNaN(n)) return '—'
  if (key === 'size') {
    const units = fr ? ['o', 'Ko', 'Mo', 'Go', 'To'] : ['B', 'KB', 'MB', 'GB', 'TB']
    let i = 0
    while (n >= 1024 && i < 4) { n /= 1024; i++ }
    return `${n.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 })} ${units[i]}`
  }
  return n.toLocaleString(fr ? 'fr-FR' : 'en-US', { maximumFractionDigits: n < 10 ? 1 : 0, notation: n >= 100000 ? 'compact' : 'standard' })
}

function refreshDashboard(t) {
  if (t.busy) return
  t.busy = true
  send('dashboard', { id: t.connId, tab: t.key })
}

function dashboardData(t, result) {
  const d = (t.dash ||= { samples: [], every: 5 })
  const prev = d.samples[d.samples.length - 1]
  const values = {}
  for (const [k, v] of Object.entries(result.stats)) {
    const n = Number(v)
    if (!result.counters.includes(k)) values[k] = n
    else if (prev && prev.raw[k] != null && result.at > prev.at) values[k] = Math.max(0, (n - prev.raw[k]) / ((result.at - prev.at) / 1000))
  }
  d.samples.push({ at: result.at, raw: Object.fromEntries(Object.entries(result.stats).map(([k, v]) => [k, Number(v)])), values })
  if (d.samples.length > 60) d.samples.shift()
  d.lists = result.lists
}

function spark(points, label) {
  const w = 120, hgt = 28
  const vals = points.map((p) => p.v)
  const max = Math.max(...vals), min = Math.min(...vals, 0)
  const x = (i) => (i / (points.length - 1)) * (w - 6) + 3
  const y = (v) => hgt - 3 - ((v - min) / (max - min || 1)) * (hgt - 6)
  const last = points[points.length - 1]
  const slot = w / points.length
  return svg('svg', { class: 'spark', width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}`, role: 'img', 'aria-label': label },
    svg('polyline', { points: points.map((p, i) => `${x(i)},${y(p.v)}`).join(' '), fill: 'none', stroke: 'var(--text-dim)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    svg('circle', { cx: x(points.length - 1), cy: y(last.v), r: 3, fill: 'var(--text-strong)' }),
    points.map((p, i) => svg('rect', { x: i * slot, y: 0, width: slot, height: hgt, fill: 'transparent' },
      svg('title', {}, `${new Date(p.at).toLocaleTimeString(fr ? 'fr-FR' : 'en-US')} · ${compact(p.v)}`))))
}

function dashboardView(t) {
  const d = t.dash
  const last = d?.samples[d.samples.length - 1]
  const keys = last ? Object.keys(last.raw).filter((k) => k in STAT) : []
  return [
    h('div', { className: 'bar' },
      h('label', { className: 'check' }, L('refreshEvery'), ' ', h('select', { onchange: (e) => { t.dash.every = Number(e.target.value) } },
        [0, 2, 5, 10, 30].map((s) => h('option', { value: s, selected: (d?.every ?? 5) === s ? 'selected' : null }, s ? `${s} s` : L('never'))))),
      h('button', { disabled: t.busy, onclick: () => refreshDashboard(t) }, '⟳ ' + L('refresh'))),
    !last && h('p', { className: 'muted' }, L('loading')),
    last && h('div', { className: 'tiles' }, keys.map((k) => {
      const points = d.samples.filter((s) => s.values[k] != null).map((s) => ({ at: s.at, v: s.values[k] })).slice(-30)
      return h('div', { className: 'tile' },
        h('div', { className: 'tileLabel' }, L2(STAT[k])),
        h('div', { className: 'tileValue' }, points.length ? compact(points[points.length - 1].v, k) : '…'),
        points.length > 1 && k !== 'size' && spark(points, L2(STAT[k])))
    })),
    (d?.lists || []).map((l) => h('div', { className: 'dashList' },
      h('h3', {}, LISTS[l.title] ? L2(LISTS[l.title]) : l.title, ' ', h('span', { className: 'muted' }, `(${l.rows.length})`)),
      l.rows.length ? h('div', { className: 'gridWrap' }, h('table', { className: 'grid' },
        h('thead', {}, h('tr', {}, l.columns.map((c) => h('th', {}, c.name)))),
        h('tbody', {}, l.rows.map((r) => h('tr', {}, r.map((v) => h('td', { className: v == null ? 'null' : '' }, cellText(v)))))))) : h('p', { className: 'muted' }, L('none')))),
  ]
}

function autoSelect(t) {
  return h('select', { className: 'auto', 'aria-label': L('autoRefresh'), title: L('autoHint'), onchange: (e) => { t.every = Number(e.target.value); t.asked = Date.now(); render() } },
    [0, 5, 10, 30, 60].map((s) => h('option', { value: s, selected: (t.every || 0) === s ? 'selected' : null }, s ? L('autoEvery', s) : L('autoOff'))))
}

// Only reads, and never on production, which asks before each query.
const autoConsole = (t) => !!t.lastRun && t.lastRun.list.every(isRead) && !conn(t.connId)?.prod

// Never under the user's hands: typing, rows picked, edits waiting.
function quiet(t) {
  if (t.busy || t.confirm || t.params || document.activeElement?.matches('textarea, input:not([type=checkbox])')) return false
  if (t.kind === 'table') return t.view === 'rows' && !pendingCount(t) && !t.g.sel.size
  return t.kind === 'console' && autoConsole(t) && !Object.values(t.sets || {}).some(pendingCount) && !Object.values(t.grids || {}).some((g) => g.sel.size)
}

setInterval(() => {
  const t = tab(state.active)
  if (t && t.kind === 'tool' && t.tool === 'dashboard' && t.dash?.every && !t.busy && Date.now() - (t.dash.asked || 0) >= t.dash.every * 1000) {
    t.dash.asked = Date.now()
    refreshDashboard(t)
  }
  if (t && t.every && Date.now() - (t.asked || 0) >= t.every * 1000 && quiet(t)) {
    t.asked = Date.now()
    if (t.kind === 'table') return load(t, true)
    t.busy = t.again = true
    send('script', { id: t.connId, statements: t.lastRun.list, confirm: '', text: t.lastRun.text, again: true, tab: t.key })
    render()
  }
}, 1000)

function transferView(t, c) {
  t.target ||= (state.conns || []).find((x) => x.id !== t.connId)?.id || t.connId
  if (!state.trees[t.target]) loadTree(t.target)
  t.into ??= defaultSchema(t.target)
  const tables = ((state.trees[t.connId]?.schemas || []).find((s) => s.name === t.schema)?.tables || []).filter((x) => !/VIEW/.test(x.type))
  t.picked ||= new Set(t.table ? [t.table] : [])
  const target = conn(t.target)
  return h('div', { className: 'form wide' },
    h('div', { className: 'field' }, h('span', {}, L('tablesToCopy')),
      tables.length ? h('div', { className: 'checks' },
        h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: tables.every((x) => t.picked.has(x.name)), onchange: (e) => { t.picked = new Set(e.target.checked ? tables.map((x) => x.name) : []); render() } }), h('em', {}, L('all'))),
        tables.map((x) => h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: t.picked.has(x.name), onchange: (e) => { if (e.target.checked) t.picked.add(x.name); else t.picked.delete(x.name); render() } }), x.name)))
        : h('p', { className: 'muted' }, L('loading'))),
    h('div', { className: 'row' },
      field(L('targetConn'), connSelect(t.target, (v) => { t.target = v; t.into = defaultSchema(v) })),
      field(L('targetSchema'), schemaSelect(t.target, t.into, (v) => { t.into = v }))),
    h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: t.create !== false, onchange: (e) => { t.create = e.target.checked } }), L('createMissing')),
    h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: !!t.empty, onchange: (e) => { t.empty = e.target.checked } }), L('emptyFirst')),
    h('p', { className: 'muted hint' }, L('transferHint')),
    h('div', { className: 'bar' }, h('button', { className: 'primary', disabled: t.busy || !t.picked.size || (t.target === t.connId && t.into === t.schema), onclick: () => {
      const go = (confirm) => {
        t.confirm = null
        t.busy = true
        t.error = t.note = ''
        t.done = null
        send('transfer', { id: t.connId, targetId: t.target, schema: t.schema, targetSchema: t.into, tables: [...t.picked], create: t.create !== false, empty: !!t.empty, confirm, confirmSource: c?.prod ? 'yes' : '', tab: t.key })
        render()
      }
      const what = `${c.name} › ${t.schema} → ${target.name} › ${t.into}\n${[...t.picked].join(', ')}`
      if (target.prod) t.confirm = { read: false, go, what, typed: '', conn: target }
      else if (c.prod) t.confirm = { read: true, go, what, typed: '' }
      else return go('')
      render()
    } }, L('transferGo'))),
    t.done && h('table', { className: 'grid small' }, h('tbody', {}, t.done.map((x) => h('tr', {},
      h('td', {}, x.table), h('td', { className: x.error ? 'error' : '' }, x.error || L('copied', x.rows) + (x.created ? ` · ${L('created')}` : '')))))))
}

function compareView(t) {
  t.target ||= t.connId
  if (!state.trees[t.target]) loadTree(t.target)
  t.into ??= t.schema
  const a = state.schemas[schemaKey(t.connId, t.schema)]
  const b = state.schemas[schemaKey(t.target, t.into)]
  const target = conn(t.target)
  const diff = t.compared && a?.tables && b?.tables ? schemaDiff(a, b) : null
  return h('div', { className: 'form wide' },
    h('p', { className: 'muted hint' }, L('compareHint')),
    h('div', { className: 'row' },
      field(L('compareWith'), connSelect(t.target, (v) => { t.target = v; t.into = defaultSchema(v); t.compared = false })),
      field(L('targetSchema'), schemaSelect(t.target, t.into, (v) => { t.into = v; t.compared = false }))),
    h('div', { className: 'bar' }, h('button', { className: 'primary', onclick: () => {
      for (const k of [schemaKey(t.connId, t.schema), schemaKey(t.target, t.into)]) delete state.schemas[k]
      needSchema(t.connId, t.schema)
      needSchema(t.target, t.into)
      t.compared = true
      render()
    } }, L('compareGo')),
    diff && diff.lines.length > 0 && h('button', { onclick: () => toConsole(t.target, migration(t, diff)) }, L('openScript', target?.name || ''))),
    t.compared && (!a?.tables || !b?.tables) && h('p', { className: 'muted' }, a?.error || b?.error || L('loading')),
    diff && dialect(t.target) !== dialect(t.connId) && h('p', { className: 'muted hint' }, L('compareDialects')),
    diff && (diff.lines.length ? h('div', { className: 'diff' }, diff.lines.map((l) => h('div', { className: 'diffLine ' + l.kind }, h('span', { className: 'mark' }, { add: '+', drop: '−', change: '~' }[l.kind]), l.text)))
      : h('p', { className: 'ok' }, L('sameSchemas'))))
}

function schemaDiff(a, b) {
  const lines = []
  const by = (info) => new Map(info.tables.filter((x) => !/VIEW/.test(x.type)).map((x) => [x.name.toLowerCase(), x]))
  const A = by(a), B = by(b)
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '')
  for (const [k, ta] of A) {
    const tb = B.get(k)
    if (!tb) { lines.push({ kind: 'add', text: `${L('tableLabel')} ${ta.name}`, table: ta }); continue }
    const cb = new Map(tb.columns.map((x) => [x.name.toLowerCase(), x]))
    for (const ca of ta.columns) {
      const x = cb.get(ca.name.toLowerCase())
      if (!x) lines.push({ kind: 'add', text: `${ta.name}.${ca.name} ${ca.type}`, table: tb, column: ca })
      else if (norm(x.type) !== norm(ca.type) || (x.nullable ?? true) !== (ca.nullable ?? true)) lines.push({ kind: 'change', text: `${ta.name}.${ca.name} : ${x.type}${x.nullable === false ? ' NOT NULL' : ''} → ${ca.type}${ca.nullable === false ? ' NOT NULL' : ''}`, table: tb, column: ca })
    }
    const ca = new Set(ta.columns.map((x) => x.name.toLowerCase()))
    for (const x of tb.columns) if (!ca.has(x.name.toLowerCase())) lines.push({ kind: 'drop', text: `${tb.name}.${x.name} ${x.type}`, table: tb, column: x })
  }
  for (const [k, tb] of B) if (!A.has(k)) lines.push({ kind: 'drop', text: `${L('tableLabel')} ${tb.name}`, table: tb })
  return { lines }
}

// What makes the second schema like the first; removals stay commented out.
function migration(t, diff) {
  const id = t.target
  const d = dialect(id)
  const q = (x) => qi(id, x)
  const rel = (x) => qt(id, t.into, x)
  const col = (c) => `${q(c.name)} ${c.type}${c.nullable === false ? ' NOT NULL' : ''}`
  const out = [`-- ${L('migrationFor', conn(t.connId)?.name, t.schema)}`]
  for (const l of diff.lines) {
    const name = l.table.name
    if (l.kind === 'add' && !l.column) {
      const pk = l.table.columns.filter((c) => c.pk).map((c) => q(c.name))
      out.push(`CREATE TABLE ${rel(name)} (\n  ${[...l.table.columns.map(col), ...(pk.length ? [`PRIMARY KEY (${pk.join(', ')})`] : [])].join(',\n  ')}\n);`)
    } else if (l.kind === 'add') {
      out.push(`ALTER TABLE ${rel(name)} ADD ${d === 'sqlserver' || d === 'oracle' ? '' : 'COLUMN '}${col(l.column)};`)
    } else if (l.kind === 'change') {
      const c = l.column
      out.push(d === 'postgresql' ? `ALTER TABLE ${rel(name)} ALTER COLUMN ${q(c.name)} TYPE ${c.type}, ALTER COLUMN ${q(c.name)} ${c.nullable === false ? 'SET' : 'DROP'} NOT NULL;`
        : d === 'mysql' ? `ALTER TABLE ${rel(name)} MODIFY COLUMN ${col(c)};`
          : d === 'sqlserver' ? `ALTER TABLE ${rel(name)} ALTER COLUMN ${q(c.name)} ${c.type}${c.nullable === false ? ' NOT NULL' : ' NULL'};`
            : d === 'oracle' ? `ALTER TABLE ${rel(name)} MODIFY (${col(c)});`
              : `-- ${L('sqliteRebuild', name, c.name)}`)
    } else {
      out.push(l.column ? `-- ALTER TABLE ${rel(name)} DROP COLUMN ${q(l.column.name)};` : `-- DROP TABLE ${rel(name)};`)
    }
  }
  return out.join('\n\n')
}

const OPS = ['=', '<>', '<', '>', '<=', '>=', 'LIKE', 'IN', 'IS NULL', 'IS NOT NULL']
const AGGS = ['', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX']

function builderView(t) {
  const info = needSchema(t.connId, t.schema)
  const qb = (t.qb ||= { tables: [], picked: {}, where: [], order: [], limit: 100 })
  if (!info?.tables) return h('p', { className: 'muted' }, info?.error || L('loading'))
  const cols = (alias) => info.tables.find((x) => x.name === qb.tables.find((y) => y.alias === alias)?.name)?.columns || []
  const all = qb.tables.flatMap((x) => cols(x.alias).map((c) => `${x.alias}.${c.name}`))
  const pick = (list, value, set, empty) => h('select', { onchange: (e) => { set(e.target.value); render() } }, [empty != null && h('option', { value: '' }, empty), ...list.map((v) => h('option', { value: v, selected: v === value ? 'selected' : null }, v))])
  const live = () => { const pre = document.querySelector('.qbSql'); if (pre) pre.textContent = buildSql(t) }
  const add = (name) => {
    let n = 1
    while (qb.tables.some((x) => x.alias === `t${n}`)) n++
    const alias = `t${n}`
    const join = { kind: 'INNER', left: '', right: '' }
    for (const fk of info.foreignKeys || []) {
      const other = qb.tables.find((x) => (fk.table === name && x.name === fk.refTable) || (fk.refTable === name && x.name === fk.table))
      if (!other || join.left) continue
      join.left = `${other.alias}.${other.name === fk.table ? fk.columns[0] : fk.refColumns[0]}`
      join.right = `${alias}.${fk.table === name ? fk.columns[0] : fk.refColumns[0]}`
    }
    qb.tables.push({ name, alias, join: qb.tables.length ? join : null })
    render()
  }
  return h('div', { className: 'builder' },
    h('div', { className: 'bar' }, h('span', { className: 'muted' }, L('addTable')), pick(info.tables.map((x) => x.name), '', (v) => v && add(v), '…')),
    h('div', { className: 'qbTables' }, qb.tables.map((x, ti) => h('div', { className: 'qbCard' },
      h('div', { className: 'qbHead' }, h('strong', {}, x.name), h('span', { className: 'muted' }, ` ${x.alias}`), h('span', { className: 'grow' }), h('button', { className: 'mini', 'aria-label': L('takeOut'), title: L('takeOut'), onclick: () => {
        qb.tables.splice(ti, 1)
        for (const k of Object.keys(qb.picked)) if (k.startsWith(`${x.alias}.`)) delete qb.picked[k]
        if (qb.tables[0]) qb.tables[0].join = null
        render()
      } }, '×')),
      x.join && h('div', { className: 'qbJoin' }, pick(['INNER', 'LEFT'], x.join.kind, (v) => { x.join.kind = v }), ' ON ', pick(all.filter((a) => !a.startsWith(`${x.alias}.`)), x.join.left, (v) => { x.join.left = v }, '…'), ' = ', pick(cols(x.alias).map((c) => `${x.alias}.${c.name}`), x.join.right, (v) => { x.join.right = v }, '…')),
      cols(x.alias).map((c) => {
        const k = `${x.alias}.${c.name}`
        const p = qb.picked[k]
        return h('div', { className: 'qbCol' },
          h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: !!p, onchange: (e) => { if (e.target.checked) qb.picked[k] = { agg: '' }; else delete qb.picked[k]; render() } }), c.pk ? h('strong', {}, c.name) : c.name, h('span', { className: 'muted' }, ` ${c.type}`)),
          p && pick(AGGS, p.agg, (v) => { p.agg = v }))
      })))),
    qb.tables.length > 0 && h('div', { className: 'qbRows' },
      h('div', { className: 'kw' }, 'WHERE'),
      qb.where.map((w, i) => h('div', { className: 'bar' }, pick(all, w.col, (v) => { w.col = v }, '…'), pick(OPS, w.op, (v) => { w.op = v }),
        !/NULL/.test(w.op) && h('input', { value: w.value, placeholder: L('sqlValue'), oninput: (e) => { w.value = e.target.value; live() } }),
        h('button', { className: 'mini', 'aria-label': L('takeOut'), title: L('takeOut'), onclick: () => { qb.where.splice(i, 1); render() } }, '×'))),
      h('button', { onclick: () => { qb.where.push({ col: '', op: '=', value: '' }); render() } }, '+ ' + L('condition')),
      h('div', { className: 'kw' }, 'ORDER BY'),
      qb.order.map((o, i) => h('div', { className: 'bar' }, pick(all, o.col, (v) => { o.col = v }, '…'), pick(['ASC', 'DESC'], o.dir, (v) => { o.dir = v }),
        h('button', { className: 'mini', 'aria-label': L('takeOut'), title: L('takeOut'), onclick: () => { qb.order.splice(i, 1); render() } }, '×'))),
      h('button', { onclick: () => { qb.order.push({ col: '', dir: 'ASC' }); render() } }, '+ ' + L('sortBy')),
      h('div', { className: 'bar' }, h('span', { className: 'kw' }, L('maxRows')), h('input', { type: 'number', min: 1, value: qb.limit, className: 'short', oninput: (e) => { qb.limit = Number(e.target.value) || ''; live() } }))),
    qb.tables.length > 0 && h('pre', { className: 'qbSql' }, buildSql(t)),
    qb.tables.length > 0 && h('div', { className: 'bar' },
      h('button', { className: 'primary', onclick: () => toConsole(t.connId, buildSql(t), true) }, '▶ ' + L('run')),
      h('button', { onclick: () => toConsole(t.connId, buildSql(t)) }, L('toConsole')),
      h('button', { onclick: () => copy(buildSql(t)) }, L('copy'))))
}

function buildSql(t) {
  const qb = t.qb
  const id = t.connId
  const d = dialect(id)
  const ref = (k) => `${k.slice(0, k.indexOf('.'))}.${qi(id, k.slice(k.indexOf('.') + 1))}`
  const picked = Object.entries(qb.picked)
  const grouped = picked.some(([, p]) => p.agg)
  const select = picked.length ? picked.map(([k, p]) => (p.agg ? `${p.agg}(${ref(k)}) AS ${qi(id, `${p.agg.toLowerCase()}_${k.slice(k.indexOf('.') + 1)}`)}` : ref(k))).join(',\n       ') : '*'
  const lines = [`SELECT ${d === 'sqlserver' && qb.limit ? `TOP ${qb.limit} ` : ''}${select}`]
  qb.tables.forEach((x, i) => {
    const from = `${qt(id, t.schema, x.name)} ${x.alias}`
    if (!i) lines.push(`FROM ${from}`)
    else lines.push(x.join.left && x.join.right ? `${x.join.kind} JOIN ${from} ON ${ref(x.join.left)} = ${ref(x.join.right)}` : `CROSS JOIN ${from}`)
  })
  const where = qb.where.filter((w) => w.col).map((w) => `${ref(w.col)} ${w.op}${/NULL/.test(w.op) ? '' : ' ' + (w.op === 'IN' && !/^\(/.test(w.value) ? `(${w.value})` : w.value || 'NULL')}`)
  if (where.length) lines.push(`WHERE ${where.join('\n  AND ')}`)
  const keys = picked.filter(([, p]) => !p.agg).map(([k]) => ref(k))
  if (grouped && keys.length) lines.push(`GROUP BY ${keys.join(', ')}`)
  const order = qb.order.filter((o) => o.col).map((o) => `${ref(o.col)} ${o.dir}`)
  if (order.length) lines.push(`ORDER BY ${order.join(', ')}`)
  if (qb.limit && d === 'oracle') lines.push(`FETCH FIRST ${qb.limit} ROWS ONLY`)
  else if (qb.limit && d !== 'sqlserver') lines.push(`LIMIT ${qb.limit}`)
  return lines.join('\n') + ';'
}

function generatePanel(t) {
  const c = conn(t.connId)
  t.genCount ??= 100
  const go = (preview) => {
    const run = (confirm) => {
      t.confirm = null
      t.busy = true
      t.error = t.note = ''
      send('generate', { id: t.connId, schema: t.schema, table: t.table, count: t.genCount, preview, confirm, tab: t.key })
      render()
    }
    if (preview) return run('')
    ask(t, false, run, L('generateWhat', t.genCount, t.table))
  }
  return h('div', { className: 'panelBox' },
    h('p', { className: 'muted hint' }, L('generateHint')),
    h('div', { className: 'bar' },
      h('label', {}, L('rowsCount'), ' ', h('input', { type: 'number', min: 1, max: 10000, value: t.genCount, className: 'short', oninput: (e) => { t.genCount = Math.max(1, Math.min(10000, Number(e.target.value) || 1)) } })),
      h('button', { disabled: t.busy, onclick: () => go(true) }, L('previewBtn')),
      h('button', { className: 'primary', disabled: t.busy || c?.readonly, onclick: () => go(false) }, L('generateGo'))),
    t.genPreview && h('div', { className: 'gridWrap' }, h('table', { className: 'grid' },
      h('thead', {}, h('tr', {}, t.genPreview.columns.map((x) => h('th', {}, x.name)))),
      h('tbody', {}, t.genPreview.rows.map((r) => h('tr', {}, r.map((v) => h('td', { className: v == null ? 'null' : '' }, cellText(v)))))))))
}

function paramsBar(t) {
  if (!t.params) return null
  const values = ((state.paramValues ||= {})[t.connId] ||= {})
  const go = () => {
    const p = t.params
    t.params = null
    p.go(Object.fromEntries(p.names.map((n) => [n, values[n] == null || values[n] === '' ? 'NULL' : values[n]])))
  }
  return h('div', { className: 'confirm' },
    h('div', { className: 'confirmText' }, L('paramsAsk')),
    t.params.names.map((n) => h('label', { className: 'param' }, h('code', {}, `:${n}`), h('input', { value: values[n] ?? '', placeholder: "42, 'texte', NULL", oninput: (e) => { values[n] = e.target.value }, onkeydown: (e) => e.key === 'Enter' && go() }))),
    h('div', { className: 'bar' }, h('button', { className: 'primary', onclick: go }, L('run')), h('button', { onclick: () => { t.params = null; render() } }, L('cancel'))))
}

function resultTarget(key) {
  const t = tab(key)
  if (t || !key || !key.includes('#set')) return t
  const [base, i] = key.split('#set')
  return tab(base)?.sets?.[i] || null
}

function tabTitle(t) {
  const c = conn(t.connId)
  if (t.kind === 'console') return `${c ? c.name : '?'} · SQL${t.n > 1 ? ' ' + t.n : ''}`
  if (t.kind === 'table') return t.table
  if (t.kind === 'code') return `${t.name}()`
  if (t.kind === 'diagram') return `◇ ${t.schema}`
  if (t.kind === 'tool') return `${L(t.tool)} · ${t.table || t.schema || (c ? c.name : '')}`
  return t.draft.id ? t.draft.name : L('add')
}

function welcome() {
  return h('div', { className: 'welcome' },
    h('p', { className: 'muted' }, state.conns.length ? L('welcome') : L('empty')),
    h('div', { className: 'bar' },
      state.conns.map((c) => h('button', { onclick: () => openConsole(c.id) }, `${L('console')} · ${c.name}`)),
      h('button', { className: state.conns.length ? '' : 'primary', onclick: () => openForm(null) }, '+ ' + L('add'))))
}

function main() {
  const t = tab(state.active)
  const view = !t ? welcome()
    : t.kind === 'console' ? consoleView(t)
      : t.kind === 'table' ? tableView(t)
        : t.kind === 'code' ? h('section', { className: 'view' }, h('div', { className: 'bar' }, h('span', { className: 'path' }, `${conn(t.connId)?.name || ''} › ${t.schema} › `, h('strong', {}, `${t.name}(${t.sig || ''})`))), ddlView(t, t.ddl))
          : t.kind === 'diagram' ? diagramView(t)
            : t.kind === 'tool' ? toolView(t)
            : formView(t)
  const color = t && tone(conn(t.connId))
  if (color) {
    view.classList.add('toned')
    view.style.setProperty('--conn', color)
  }
  return h('main', { className: 'mainArea' },
    state.tabs.length > 0 && h('nav', { className: 'tabs', role: 'tablist' }, state.tabs.map((x) => {
      const c = conn(x.connId)
      const on = x.key === state.active
      return h('div', { className: 'tab' + (on ? ' on' : '') + (c && c.prod ? ' prodTab' : '') + (tone(c) ? ' toned' : ''), style: tone(c) ? `--conn: ${tone(c)}` : null, role: 'tab', 'aria-selected': on ? 'true' : 'false', title: tabTitle(x), onclick: () => activate(x.key), onauxclick: (e) => e.button === 1 && closeTab(x.key) },
        tone(c) && h('span', { className: 'swatch' }),
        h('span', { className: 'tabName' }, tabTitle(x)), x.busy && h('span', { className: 'spin' }, '◌'), h('button', { className: 'close', title: L('close'), 'aria-label': L('close'), onclick: (e) => { e.stopPropagation(); closeTab(x.key) } }, '×'))
    })),
    view)
}

function renderSide() {
  const old = document.querySelector('.side')
  if (!old) return
  const focused = document.activeElement === old.querySelector('input[type=search]')
  const fresh = sidebar()
  old.replaceWith(fresh)
  if (focused) {
    const s = fresh.querySelector('input[type=search]')
    s.focus()
    s.setSelectionRange(s.value.length, s.value.length)
  }
}

function render() {
  const app = document.getElementById('app')
  if (state.conns === null) return app.replaceChildren(h('p', { className: 'muted pad' }, L('loading')))
  const scroll = document.querySelector('.tree')?.scrollTop
  const focus = document.activeElement
  const keep = focus && focus.closest && focus.closest('.cm-editor') ? focus : null
  app.replaceChildren(sidebar(), main())
  if (scroll) document.querySelector('.tree').scrollTop = scroll
  if (keep && document.contains(keep)) keep.focus()
}

addEventListener('keydown', (e) => {
  const t = tab(state.active)
  if (e.key === 'F5' && t && t.kind === 'table') {
    e.preventDefault()
    load(t)
  }
})
addEventListener('pagehide', () => state.tabs.filter((t) => t.kind === 'console').forEach(flushConsole))


squadron.on((msg) => {
  if (msg && msg.type === 'options') {
    Object.assign(OPT, msg.options || {})
    for (const id of new Set(state.tabs.map((x) => x.connId).filter(Boolean))) completion(id)
    for (const [key, ed] of editors) if (key.endsWith('#where') || key.endsWith('#order')) ed.cols = null
    return render()
  }
  if (!msg || msg.to !== me) return
  const t = msg.tab ? resultTarget(msg.tab) : null
  switch (msg.type) {
    case 'init': {
      state.conns = msg.connections
      const ui = msg.ui || {}
      state.open = ui.open || {}
      state.masks = ui.masks || {}
      // 0.1.0 had one console per connection, keyed `console:<id>`.
      state.tabs = (ui.tabs || []).filter((x) => conn(x.connId)).map((x) => ({ ...x, n: x.n || 1, key: x.kind === 'console' ? `console:${x.connId}:${x.n || 1}` : x.key, edits: { upd: {}, ins: [], del: [] }, g: { sel: new Set(), cell: null, record: false, find: '' } }))
      const keys = state.tabs.map((x) => x.key)
      state.tabs = state.tabs.filter((x, i) => keys.indexOf(x.key) === i)
      const active = ui.active && ui.active.startsWith('console:') && ui.active.split(':').length === 2 ? `${ui.active}:1` : ui.active
      state.active = state.tabs.some((x) => x.key === active) ? active : state.tabs.length ? state.tabs[0].key : null
      for (const k of Object.keys(state.open)) {
        const id = k.slice(2)
        if (k.startsWith('c:') && state.open[k] && conn(id)) loadTree(id)
      }
      for (const id of new Set(state.tabs.filter((x) => x.kind === 'console').map((x) => x.connId))) {
        send('console', { id })
        needSchema(id, defaultSchema(id))
      }
      for (const x of state.tabs) {
        if (x.kind === 'diagram') needSchema(x.connId, x.schema)
        if (x.kind === 'code') {
          x.busy = true
          send('ddl', { id: x.connId, schema: x.schema, name: x.name, kind: x.objKind, sig: x.sig || '', tab: x.key })
        }
      }
      const cur = tab(state.active)
      if (cur && cur.kind === 'table') return load(cur)
      return render()
    }
    case 'tree':
      state.trees[msg.id] = { schemas: msg.schemas }
      for (const x of state.tabs) {
        const info = msg.schemas.find((s) => s.name === x.schema)?.tables?.find((y) => y.name === x.table)
        if (x.kind === 'table' && x.connId === msg.id && info) x.tableType = info.type
      }
      completion(msg.id)
      return render()
    case 'tables': {
      const s = (state.trees[msg.id]?.schemas || []).find((x) => x.name === msg.schema)
      if (s) {
        s.tables = msg.tables
        s.routines = msg.routines
        s.loading = false
      }
      return render()
    }
    case 'dumped':
      if (t) {
        t.busy = false
        t.note = L('dumped', msg.result.file, compact(msg.result.bytes, 'size'), msg.result.tool)
      }
      return render()
    case 'dashboard':
      if (t) {
        t.busy = false
        t.error = ''
        dashboardData(t, msg.result)
      }
      return render()
    case 'transferred':
      if (t) {
        t.busy = false
        t.done = msg.result.tables
        if (msg.result.partial) t.error = L('partialTransfer')
        loadTree(t.target)
      }
      return render()
    case 'generated':
      if (t) {
        t.busy = false
        if (msg.preview) t.genPreview = msg.result
        else {
          t.genPreview = null
          t.note = L('generated', msg.result.inserted)
          t.count = null
          load(t)
        }
      }
      return render()
    case 'checked':
      if (t) checked(t, msg)
      return
    case 'rows':
      if (t) {
        t.busy = false
        t.result = msg.result
        if (msg.result.meta) t.meta = msg.result.meta
        if (msg.result.count != null) t.count = msg.result.count
        t.wantCount = false
        t.g.sel = new Set()
        if (!t.again) {
          t.g.cell = null
          t.scroll = null
        }
        t.again = false
      }
      return render()
    case 'columns':
      if (t) {
        t.busy = false
        t.structure = msg.result
      }
      return render()
    case 'ddl':
      if (t) {
        t.busy = false
        t.ddl = msg.result.ddl
      }
      return render()
    case 'schema':
      state.schemas[schemaKey(msg.id, msg.schema)] = msg.result
      completion(msg.id)
      state.pending = state.pending.filter((p) => (p.key === schemaKey(msg.id, msg.schema) ? (p.run(), false) : true))
      return render()
    case 'console':
      state.consoles[msg.id] = { texts: msg.sql || {}, history: msg.history || [] }
      return render()
    case 'script':
      if (t) {
        t.busy = false
        t.results = msg.result.results
        t.rolledBack = msg.result.rolledBack
        if (!t.again) {
          t.shown = null
          t.grids = {}
          t.sets = {}
          t.panel = null
          t.scroll = null
        } else if (t.results.some((r) => r.error)) t.every = 0
        t.again = false
        ;(state.consoles[t.connId] ||= { texts: {}, history: [] }).history = msg.history || []
        if (t.results.some((r) => !r.error && /^\s*(create|alter|drop|rename)\b/i.test(r.sql))) {
          loadTree(t.connId)
          for (const k of Object.keys(state.schemas)) if (k.startsWith(`${t.connId}:`)) delete state.schemas[k]
          needSchema(t.connId, defaultSchema(t.connId))
        }
      }
      return render()
    case 'edited':
      if (t && !tab(t.key)) {
        const cols = t.result.columns.map((x) => x.name)
        for (const [i, values] of Object.entries(t.edits.upd)) for (const [k, v] of Object.entries(values)) t.result.rows[+i][cols.indexOf(k)] = v
        for (const i of [...t.edits.del].sort((a, b) => b - a)) t.result.rows.splice(i, 1)
        for (const values of t.edits.ins) t.result.rows.push(cols.map((k) => values[k] ?? null))
        t.edits = { upd: {}, ins: [], del: [] }
        t.busy = false
        t.note = L('saved', msg.result.changed)
        render()
        setTimeout(() => { t.note = ''; render() }, 4000)
        return
      }
      if (t) {
        t.note = L('saved', msg.result.changed)
        t.edits = { upd: {}, ins: [], del: [] }
        t.busy = false
        load(t)
        setTimeout(() => { t.note = ''; render() }, 4000)
      }
      return
    case 'imported':
      if (t) {
        t.busy = false
        t.note = L('imported', msg.result.inserted)
        t.panel = null
        t.im = null
        t.count = null
        load(t)
      }
      return
    case 'exported':
      if (t) {
        t.exporting = false
        t.exportPath = msg.result.path
        t.exportNote = L('exported', msg.result.path, msg.result.rows, msg.result.partial)
      }
      return render()
    case 'tested':
      if (t) {
        t.busy = false
        t.note = L('connected', msg.server)
      }
      return render()
    case 'saved': {
      const fresh = !conn(msg.id)
      state.conns = msg.connections
      delete state.trees[msg.id]
      state.open[`c:${msg.id}`] = false
      if (t) closeTab(t.key)
      toggleConn(msg.id)
      if (fresh) openConsole(msg.id)
      return
    }
    case 'deleted':
      state.conns = msg.connections
      state.tabs = state.tabs.filter((x) => x.connId !== msg.id && x.key !== msg.tab)
      if (!tab(state.active)) state.active = state.tabs.length ? state.tabs[0].key : null
      keepUi()
      return render()
    case 'error':
      if (msg.for === 'schema') {
        for (const k of Object.keys(state.schemas)) if (k.startsWith(`${msg.id}:`) && state.schemas[k].loading) state.schemas[k] = { error: msg.message }
        state.pending = state.pending.filter((p) => (p.key.startsWith(`${msg.id}:`) ? (p.run(), false) : true))
        return render()
      }
      if (msg.for === 'sql') return toast(msg.message)
      if (msg.for === 'check') {
        if (t) {
          t.checking = null
          t.checked = { errors: 1, text: L('checkFailed', msg.message.split('\n')[0]) }
        }
        return render()
      }
      if (t) {
        t.busy = false
        t.exporting = false
        t.error = msg.message
        t.removing = false
      } else if ((msg.for === 'tree' || msg.for === 'tables') && msg.id) state.trees[msg.id] = { error: msg.message }
      return render()
  }
})

render()
send('ready')
