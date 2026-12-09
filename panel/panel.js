const me = Math.random().toString(36).slice(2)
const PAGE = document.body.dataset.page === 'connections'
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
  password: ['Mot de passe', 'Password'], unchanged: ['inchangé', 'unchanged'], params: ['Paramètres de connexion', 'Connection parameters'],
  dropped: [(n) => `Les connexions ${n} ne sont plus prises en charge depuis la version 0.5.0 de l’extension\u00a0: seuls PostgreSQL et MySQL/MariaDB le sont. Supprimez cette connexion.`, (n) => `${n} connections are no longer supported since version 0.5.0 of the extension: only PostgreSQL and MySQL/MariaDB are. Delete this connection.`],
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
  addRow: ['Ligne', 'Row'], dupRow: ['Dupliquer', 'Duplicate'], delRows: ['Supprimer', 'Delete'], submit: [(n) => `Valider (${n})`, (n) => `Submit (${n})`],
  revert: ['Annuler les modifications', 'Revert'], noPk: ['Sans clé primaire, cette table se modifie depuis la console.', 'Without a primary key, change this table from the console.'],
  readonlyConn: ['Connexion en lecture seule.', 'Read-only connection.'], pendingFirst: ['Validez ou annulez d’abord vos modifications.', 'Submit or revert your changes first.'],
  preview: ['Requêtes qui seront lancées, dans une transaction :', 'Queries that will run, in one transaction:'], saved: [(n) => `${n} modification${n > 1 ? 's' : ''} enregistrée${n > 1 ? 's' : ''}.`, (n) => `${n} change${n > 1 ? 's' : ''} saved.`],
  copy: ['Copier', 'Copy'], copied: ['Copié', 'Copied'], copyAs: ['Copier comme', 'Copy as'], export: ['Exporter…', 'Export…'], import: ['Importer un CSV…', 'Import a CSV…'],
  record: ['Vue fiche', 'Record view'], grid: ['Vue grille', 'Grid view'], value: ['Valeur', 'Value'], find: ['Chercher dans le résultat', 'Find in result'],
  setNull: ['Mettre à NULL', 'Set NULL'], apply: ['Appliquer', 'Apply'], copyValue: ['Copier la valeur', 'Copy the value'], copyRow: ['Copier la ligne', 'Copy the row'],
  filterBy: ['Filtrer', 'Filter'], openRef: ['Ouvrir la ligne référencée', 'Open the referenced row'],
  copyManual: ['Le panneau n’a pas accès au presse-papiers : le texte est sélectionné, Ctrl+C pour le copier.', 'The panel cannot reach the clipboard: the text is selected, press Ctrl+C.'],
  exportTitle: ['Exporter tout le résultat', 'Export the whole result'], fmtLabel: ['Format', 'Format'], folderLabel: ['Dossier', 'Folder'],
  folder: ['Dossier (vide : Téléchargements)', 'Folder (empty: Downloads)'], fileName: ['Nom du fichier', 'File name'], doExport: ['Exporter', 'Export'],
  keptDir: ['· le dernier utilisé dans ce projet', '· last one used in this project'], change: ['Changer…', 'Change…'], toDownloads: ['Revenir à Téléchargements', 'Back to Downloads'],
  exportTo: ['Exporter vers…', 'Export to…'], homeFolder: ['Dossier personnel', 'Home folder'], exportHere: ['Exporter ici', 'Export here'], noFolder: ['Aucun dossier', 'No folder'],
  exporting: ['Export en cours…', 'Exporting…'], copyPath: ['Copier le chemin', 'Copy path'], exportAgain: ['Exporter à nouveau', 'Export again'], backTo: ['Retour', 'Back'],
  exported: [(n, part) => `${n} ligne${n > 1 ? 's' : ''} écrite${n > 1 ? 's' : ''}${part ? ' (arrêté à 105 s : fichier partiel)' : ''}`, (n, part) => `${n} row${n === 1 ? '' : 's'} written${part ? ' (stopped at 105 s: partial file)' : ''}`],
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
  status: ['Statut du serveur', 'Server status'],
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
  moveUp: ['Monter', 'Move up'], moveDown: ['Descendre', 'Move down'], manage: ['Gérer toutes les connexions', 'Manage all connections'],
  home: ['Accueil', 'Home'], panelTitle: ['Bases de données', 'Databases'],
  homeHint: [(n) => `${n} connexion${n > 1 ? 's' : ''} dans ce projet. Glissez-les pour changer leur ordre.`, (n) => `${n} connection${n > 1 ? 's' : ''} in this project. Drag them to change their order.`],
  tables: ['Tables', 'Tables'], addHint: ['PostgreSQL ou MySQL/MariaDB, en direct, par SSH ou Kubernetes', 'PostgreSQL or MySQL/MariaDB, direct, over SSH or Kubernetes'],
  secEngine: ['Moteur', 'Engine'], secIdentity: ['Identité', 'Identity'], secServer: ['Serveur', 'Server'], secNetwork: ['Accès réseau', 'Network access'], secSecurity: ['Chiffrement et délais', 'Encryption and timeouts'],
  defaultPort: [(p) => `port ${p} par défaut`, (p) => `port ${p} by default`],
  nameHint: ['Dans l’arbre, les onglets et les confirmations', 'In the tree, the tabs and the confirmations'],
  prodLabel: ['Base de production', 'Production database'], prodHelp: ['Pastille PROD rouge. Chaque requête demande confirmation, une écriture demande de taper le nom de la connexion', 'Red PROD badge. Every query asks first, a write asks for the connection’s name'],
  roLabel: ['Lecture seule', 'Read-only'], roHelp: ['Tout passe par une connexion qui refuse les écritures, même depuis la console', 'Everything goes through a connection that refuses writes, even from the console'],
  colorHelp: ['Onglets, arbre et consoles de cette connexion', 'Tabs, tree and consoles of this connection'],
  hostHint: ['Vue depuis l’autre bout du tunnel', 'As seen from the other end of the tunnel'], dbHint: ['Liste lue sur le serveur', 'List read from the server'],
  via: ['Passer par', 'Go through'], direct: ['Connexion directe', 'Direct connection'], sshTunnel: ['Tunnel SSH', 'SSH tunnel'],
  sshHostHint: ['Lu dans ~/.ssh/config', 'Read from ~/.ssh/config'], sshKeyHint: ['Sinon votre configuration et votre agent SSH', 'Otherwise your SSH configuration and agent'],
  k8sContextHint: ['Lu dans ~/.kube/config', 'Read from ~/.kube/config'], k8sResourceHint: ['Le service ou le pod de la base', 'The database’s service or pod'],
  ssl: ['Chiffrement', 'Encryption'], sslOff: ['Désactivé', 'Off'], sslPrefer: ['Si possible', 'If possible'], sslRequire: ['Obligatoire', 'Required'], sslVerify: ['Certificat vérifié', 'Verified certificate'],
  sslHelp: [{ disable: 'Les échanges passent en clair.', prefer: 'Chiffré si le serveur le propose, sans vérifier son certificat.', require: 'Refuse une connexion non chiffrée. Le certificat n’est pas vérifié.', verify: 'Chiffré, et le certificat doit être signé par une autorité reconnue.' }, { disable: 'Traffic goes in clear.', prefer: 'Encrypted when the server offers it, without checking its certificate.', require: 'Refuses an unencrypted connection. The certificate is not checked.', verify: 'Encrypted, and the certificate must be signed by a known authority.' }],
  sslName: ['Vérifier aussi le nom du serveur', 'Also check the server name'], sslNameHint: ['Le certificat doit être émis pour cette adresse', 'The certificate must be issued for this address'],
  timeout: ['Délai de connexion', 'Connection timeout'], timeoutHint: ['Au-delà, la connexion est abandonnée', 'Beyond it, the connection gives up'],
  schemaDefault: ['Schéma ouvert par défaut', 'Schema opened by default'], choose: ['Choisir…', 'Choose…'], listFailed: [(m) => `Liste indisponible : ${m}`, (m) => `List unavailable: ${m}`],
  current: ['actuel', 'current'], paramsLeft: ['Gardés de l’ancienne version, envoyés tels quels au serveur', 'Kept from the previous version, sent as they are to the server'], addFilter: ['Filtre', 'Filter'], filterOn: [(c) => `Filtrer sur ${c}`, (c) => `Filter on ${c}`], valuesSeen: ['Valeurs de la colonne', 'Values of the column'],
  pendingN: [(n) => `${n} modification${n > 1 ? 's' : ''} en attente`, (n) => `${n} pending change${n > 1 ? 's' : ''}`], viewSql: ['Voir le SQL', 'See the SQL'],
  associate: ['Associer une connexion', 'Add an existing connection'], associateHint: ['Une connexion déjà réglée, d’un autre projet', 'A connection already set up, from another project'],
  noOther: ['Toutes les connexions sont déjà dans ce projet.', 'Every connection is already in this project.'],
  newInPage: ['Nouvelle connexion…', 'New connection…'], newInPageHint: ['S’ouvre dans Extensions › Bases de données', 'Opens in Extensions › Databases'],
  editInPage: ['Modifier dans Extensions', 'Edit in Extensions'], dissociate: ['Retirer de ce projet', 'Remove from this project'],
  dissociated: [(n) => `${n} retirée de ce projet. Elle reste dans Extensions › Bases de données.`, (n) => `${n} removed from this project. It stays in Extensions › Databases.`],
  pageHint: ['Les connexions de tous les projets. Chaque projet n’ouvre que celles qui lui sont associées.', 'The connections of every project. Each project opens only those tied to it.'],
  emptyTitle: ['Connectez votre première base', 'Connect your first database'], emptyHint: ['PostgreSQL, MySQL ou MariaDB, en direct ou via SSH ou Kubernetes.', 'PostgreSQL, MySQL or MariaDB, direct or through SSH or Kubernetes.'],
  searchConn: ['Chercher une connexion', 'Search a connection'], allProjects: ['Tous les projets', 'All projects'], noProject: ['Aucun projet', 'No project'],
  back: ['Toutes les connexions', 'All connections'], openedFrom: [(p) => `Ouverte depuis ${p}`, (p) => `Opened from ${p}`],
  secProjects: ['Projets', 'Projects'], projectsHint: ['Seuls ces projets voient et ouvrent la connexion', 'Only these projects see and open the connection'],
  addProject: ['Ajouter un projet ou un groupe…', 'Add a project or a group…'], addAll: [(n) => `Tout ajouter (${n})`, (n) => `Add all ${n}`], removeProject: [(n) => `Retirer ${n}`, (n) => `Remove ${n}`],
  noProjectYet: ['Aucun projet\u00a0: personne ne voit cette connexion.', 'No project yet: nobody sees this connection.'], noMatch: ['Aucun projet ne correspond.', 'No project matches.'], goneProject: ['dossier introuvable', 'folder not found'], archived: ['projet archivé', 'archived project'],
  removeAll: [(n) => `Elle disparaît de tous les projets${n ? ` (${n})` : ''} et son mot de passe est effacé.`, (n) => `It leaves every project${n ? ` (${n})` : ''} and its password is erased.`],
  savedConn: [(n) => `« ${n} » enregistrée.`, (n) => `“${n}” saved.`], noConn: ['Aucune connexion ne correspond.', 'No connection matches.'],
  autoHint: ['Actualisation automatique, en lecture seule. Elle attend pendant une saisie, une sélection de lignes ou des modifications en attente.', 'Automatic refresh, read-only. It waits while you type, while rows are selected or while changes are pending.'],
}
const L = (k, ...a) => {
  const v = S[k][fr ? 0 : 1]
  return typeof v === 'function' ? v(...a) : v
}

const TYPES = { postgresql: 'PostgreSQL', mysql: 'MySQL / MariaDB', sqlite: 'SQLite', sqlserver: 'SQL Server', oracle: 'Oracle' }
const KEPT = ['postgresql', 'mysql']
const PORTS = { postgresql: '5432', mysql: '3306' }
const COLORS = {
  red: ['Rouge', 'Red', '#F87171'], orange: ['Orange', 'Orange', '#FB923C'], yellow: ['Jaune', 'Yellow', '#E3B341'], green: ['Vert', 'Green', '#7CC47C'],
  teal: ['Turquoise', 'Teal', '#3CC39A'], blue: ['Bleu', 'Blue', '#4FA3E0'], violet: ['Violet', 'Violet', '#A78BFA'], grey: ['Gris', 'Grey', '#A8A29E'],
}
const OPT = { colors: true, completion: true, check: 'auto', 'page-size': 200, ...(window.squadron?.options || {}) }
const tone = (c) => (OPT.colors && c && COLORS[c.color] ? COLORS[c.color][2] : null)
const pageSize = (t) => t?.limit || Math.max(10, Math.min(1000, Number(OPT['page-size']) || 200))
const tunneled = (c) => !!(c && ((c.ssh && c.ssh.host) || (c.k8s && c.k8s.resource)))

const send = (type, extra = {}) => squadron.send({ ...extra, type, to: me, lang: fr ? 'fr' : 'en' })

const state = { order: [], drag: null, conns: null, trees: {}, open: {}, tabs: [], active: null, filter: '', selected: '', consoles: {}, schemas: {}, menu: null, pending: [], masks: {}, dirs: {}, home: '', downloads: '', exportDir: '' }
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

const PATHS = {
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
  view: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  fn: '<path d="M10 20c2 0 2-2 2.5-8S14 4 16 4M8 10h8"/>',
  schema: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', term: '<path d="M4 6l6 6-6 6M12 18h8"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  gauge: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 13l4-5"/>', tunnel: '<path d="M3 20V11a9 9 0 0 1 18 0v9"/><path d="M8 20v-6a4 4 0 0 1 8 0v6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>', dl: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>', ul: '<path d="M12 20V8M6 14l6-6 6 6M4 4h16"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', check: '<path d="M5 12l5 5L20 7"/>',
  diagram: '<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><path d="M10 6h4v12"/>',
  wand: '<path d="M4 20L16 8M14 4v3M19 9h-3M18 4l-2 2"/>', sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
}
function ic(name, cls = '') {
  const el = svg('svg', { class: `ic ${cls}`, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })
  el.innerHTML = PATHS[name] || ''
  return el
}
const LOGOS = {
  postgresql: 'M23.5594 14.7228a.5269.5269 0 0 0-.0563-.1191c-.139-.2632-.4768-.3418-1.0074-.2321-1.6533.3411-2.2935.1312-2.5256-.0191 1.342-2.0482 2.445-4.522 3.0411-6.8297.2714-1.0507.7982-3.5237.1222-4.7316a1.5641 1.5641 0 0 0-.1509-.235C21.6931.9086 19.8007.0248 17.5099.0005c-1.4947-.0158-2.7705.3461-3.1161.4794a9.449 9.449 0 0 0-.5159-.0816 8.044 8.044 0 0 0-1.3114-.1278c-1.1822-.0184-2.2038.2642-3.0498.8406-.8573-.3211-4.7888-1.645-7.2219.0788C.9359 2.1526.3086 3.8733.4302 6.3043c.0409.818.5069 3.334 1.2423 5.7436.4598 1.5065.9387 2.7019 1.4334 3.582.553.9942 1.1259 1.5933 1.7143 1.7895.4474.1491 1.1327.1441 1.8581-.7279.8012-.9635 1.5903-1.8258 1.9446-2.2069.4351.2355.9064.3625 1.39.3772a.0569.0569 0 0 0 .0004.0041 11.0312 11.0312 0 0 0-.2472.3054c-.3389.4302-.4094.5197-1.5002.7443-.3102.064-1.1344.2339-1.1464.8115-.0025.1224.0329.2309.0919.3268.2269.4231.9216.6097 1.015.6331 1.3345.3335 2.5044.092 3.3714-.6787-.017 2.231.0775 4.4174.3454 5.0874.2212.5529.7618 1.9045 2.4692 1.9043.2505 0 .5263-.0291.8296-.0941 1.7819-.3821 2.5557-1.1696 2.855-2.9059.1503-.8707.4016-2.8753.5388-4.1012.0169-.0703.0357-.1207.057-.1362.0007-.0005.0697-.0471.4272.0307a.3673.3673 0 0 0 .0443.0068l.2539.0223.0149.001c.8468.0384 1.9114-.1426 2.5312-.4308.6438-.2988 1.8057-1.0323 1.5951-1.6698zM2.371 11.8765c-.7435-2.4358-1.1779-4.8851-1.2123-5.5719-.1086-2.1714.4171-3.6829 1.5623-4.4927 1.8367-1.2986 4.8398-.5408 6.108-.13-.0032.0032-.0066.0061-.0098.0094-2.0238 2.044-1.9758 5.536-1.9708 5.7495-.0002.0823.0066.1989.0162.3593.0348.5873.0996 1.6804-.0735 2.9184-.1609 1.1504.1937 2.2764.9728 3.0892.0806.0841.1648.1631.2518.2374-.3468.3714-1.1004 1.1926-1.9025 2.1576-.5677.6825-.9597.5517-1.0886.5087-.3919-.1307-.813-.5871-1.2381-1.3223-.4796-.839-.9635-2.0317-1.4155-3.5126zm6.0072 5.0871c-.1711-.0428-.3271-.1132-.4322-.1772.0889-.0394.2374-.0902.4833-.1409 1.2833-.2641 1.4815-.4506 1.9143-1.0002.0992-.126.2116-.2687.3673-.4426a.3549.3549 0 0 0 .0737-.1298c.1708-.1513.2724-.1099.4369-.0417.156.0646.3078.26.3695.4752.0291.1016.0619.2945-.0452.4444-.9043 1.2658-2.2216 1.2494-3.1676 1.0128zm2.094-3.988-.0525.141c-.133.3566-.2567.6881-.3334 1.003-.6674-.0021-1.3168-.2872-1.8105-.8024-.6279-.6551-.9131-1.5664-.7825-2.5004.1828-1.3079.1153-2.4468.079-3.0586-.005-.0857-.0095-.1607-.0122-.2199.2957-.2621 1.6659-.9962 2.6429-.7724.4459.1022.7176.4057.8305.928.5846 2.7038.0774 3.8307-.3302 4.7363-.084.1866-.1633.3629-.2311.5454zm7.3637 4.5725c-.0169.1768-.0358.376-.0618.5959l-.146.4383a.3547.3547 0 0 0-.0182.1077c-.0059.4747-.054.6489-.115.8693-.0634.2292-.1353.4891-.1794 1.0575-.11 1.4143-.8782 2.2267-2.4172 2.5565-1.5155.3251-1.7843-.4968-2.0212-1.2217a6.5824 6.5824 0 0 0-.0769-.2266c-.2154-.5858-.1911-1.4119-.1574-2.5551.0165-.5612-.0249-1.9013-.3302-2.6462.0044-.2932.0106-.5909.019-.8918a.3529.3529 0 0 0-.0153-.1126 1.4927 1.4927 0 0 0-.0439-.208c-.1226-.4283-.4213-.7866-.7797-.9351-.1424-.059-.4038-.1672-.7178-.0869.067-.276.1831-.5875.309-.9249l.0529-.142c.0595-.16.134-.3257.213-.5012.4265-.9476 1.0106-2.2453.3766-5.1772-.2374-1.0981-1.0304-1.6343-2.2324-1.5098-.7207.0746-1.3799.3654-1.7088.5321a5.6716 5.6716 0 0 0-.1958.1041c.0918-1.1064.4386-3.1741 1.7357-4.4823a4.0306 4.0306 0 0 1 .3033-.276.3532.3532 0 0 0 .1447-.0644c.7524-.5706 1.6945-.8506 2.802-.8325.4091.0067.8017.0339 1.1742.081 1.939.3544 3.2439 1.4468 4.0359 2.3827.8143.9623 1.2552 1.9315 1.4312 2.4543-1.3232-.1346-2.2234.1268-2.6797.779-.9926 1.4189.543 4.1729 1.2811 5.4964.1353.2426.2522.4522.2889.5413.2403.5825.5515.9713.7787 1.2552.0696.087.1372.1714.1885.245-.4008.1155-1.1208.3825-1.0552 1.717-.0123.1563-.0423.4469-.0834.8148-.0461.2077-.0702.4603-.0994.7662zm.8905-1.6211c-.0405-.8316.2691-.9185.5967-1.0105a2.8566 2.8566 0 0 0 .135-.0406 1.202 1.202 0 0 0 .1342.103c.5703.3765 1.5823.4213 3.0068.1344-.2016.1769-.5189.3994-.9533.6011-.4098.1903-1.0957.333-1.7473.3636-.7197.0336-1.0859-.0807-1.1721-.151zm.5695-9.2712c-.0059.3508-.0542.6692-.1054 1.0017-.055.3576-.112.7274-.1264 1.1762-.0142.4368.0404.8909.0932 1.3301.1066.887.216 1.8003-.2075 2.7014a3.5272 3.5272 0 0 1-.1876-.3856c-.0527-.1276-.1669-.3326-.3251-.6162-.6156-1.1041-2.0574-3.6896-1.3193-4.7446.3795-.5427 1.3408-.5661 2.1781-.463zm.2284 7.0137a12.3762 12.3762 0 0 0-.0853-.1074l-.0355-.0444c.7262-1.1995.5842-2.3862.4578-3.4385-.0519-.4318-.1009-.8396-.0885-1.2226.0129-.4061.0666-.7543.1185-1.0911.0639-.415.1288-.8443.1109-1.3505.0134-.0531.0188-.1158.0118-.1902-.0457-.4855-.5999-1.938-1.7294-3.253-.6076-.7073-1.4896-1.4972-2.6889-2.0395.5251-.1066 1.2328-.2035 2.0244-.1859 2.0515.0456 3.6746.8135 4.8242 2.2824a.908.908 0 0 1 .0667.1002c.7231 1.3556-.2762 6.2751-2.9867 10.5405zm-8.8166-6.1162c-.025.1794-.3089.4225-.6211.4225a.5821.5821 0 0 1-.0809-.0056c-.1873-.026-.3765-.144-.5059-.3156-.0458-.0605-.1203-.178-.1055-.2844.0055-.0401.0261-.0985.0925-.1488.1182-.0894.3518-.1226.6096-.0867.3163.0441.6426.1938.6113.4186zm7.9305-.4114c.0111.0792-.049.201-.1531.3102-.0683.0717-.212.1961-.4079.2232a.5456.5456 0 0 1-.075.0052c-.2935 0-.5414-.2344-.5607-.3717-.024-.1765.2641-.3106.5611-.352.297-.0414.6111.0088.6356.1851z',
  mysql: 'M16.405 5.501c-.115 0-.193.014-.274.033v.013h.014c.054.104.146.18.214.273.054.107.1.214.154.32l.014-.015c.094-.066.14-.172.14-.333-.04-.047-.046-.094-.08-.14-.04-.067-.126-.1-.18-.153zM5.77 18.695h-.927a50.854 50.854 0 00-.27-4.41h-.008l-1.41 4.41H2.45l-1.4-4.41h-.01a72.892 72.892 0 00-.195 4.41H0c.055-1.966.192-3.81.41-5.53h1.15l1.335 4.064h.008l1.347-4.064h1.095c.242 2.015.384 3.86.428 5.53zm4.017-4.08c-.378 2.045-.876 3.533-1.492 4.46-.482.716-1.01 1.073-1.583 1.073-.153 0-.34-.046-.566-.138v-.494c.11.017.24.026.386.026.268 0 .483-.075.647-.222.197-.18.295-.382.295-.605 0-.155-.077-.47-.23-.944L6.23 14.615h.91l.727 2.36c.164.536.233.91.205 1.123.4-1.064.678-2.227.835-3.483zm12.325 4.08h-2.63v-5.53h.885v4.85h1.745zm-3.32.135l-1.016-.5c.09-.076.177-.158.255-.25.433-.506.648-1.258.648-2.253 0-1.83-.718-2.746-2.155-2.746-.704 0-1.254.232-1.65.697-.43.508-.646 1.256-.646 2.245 0 .972.19 1.686.574 2.14.35.41.877.615 1.583.615.264 0 .506-.033.725-.098l1.325.772.36-.622zM15.5 17.588c-.225-.36-.337-.94-.337-1.736 0-1.393.424-2.09 1.27-2.09.443 0 .77.167.977.5.224.362.336.936.336 1.723 0 1.404-.424 2.108-1.27 2.108-.445 0-.77-.167-.978-.5zm-1.658-.425c0 .47-.172.856-.516 1.156-.344.3-.803.45-1.384.45-.543 0-1.064-.172-1.573-.515l.237-.476c.438.22.833.328 1.19.328.332 0 .593-.073.783-.22a.754.754 0 00.3-.615c0-.33-.23-.61-.648-.845-.388-.213-1.163-.657-1.163-.657-.422-.307-.632-.636-.632-1.177 0-.45.157-.81.47-1.085.315-.278.72-.415 1.22-.415.512 0 .98.136 1.4.41l-.213.476a2.726 2.726 0 00-1.064-.23c-.283 0-.502.068-.654.206a.685.685 0 00-.248.524c0 .328.234.61.666.85.393.215 1.187.67 1.187.67.433.305.648.63.648 1.168zm9.382-5.852c-.535-.014-.95.04-1.297.188-.1.04-.26.04-.274.167.055.053.063.14.11.214.08.134.218.313.346.407.14.11.28.216.427.31.26.16.555.255.81.416.145.094.293.213.44.313.073.05.12.14.214.172v-.02c-.046-.06-.06-.147-.105-.214-.067-.067-.134-.127-.2-.193a3.223 3.223 0 00-.695-.675c-.214-.146-.682-.35-.77-.595l-.013-.014c.146-.013.32-.066.46-.106.227-.06.435-.047.67-.106.106-.027.213-.06.32-.094v-.06c-.12-.12-.21-.283-.334-.395a8.867 8.867 0 00-1.104-.823c-.21-.134-.476-.22-.697-.334-.08-.04-.214-.06-.26-.127-.12-.146-.19-.34-.275-.514a17.69 17.69 0 01-.547-1.163c-.12-.262-.193-.523-.34-.763-.69-1.137-1.437-1.826-2.586-2.5-.247-.14-.543-.2-.856-.274-.167-.008-.334-.02-.5-.027-.11-.047-.216-.174-.31-.235-.38-.24-1.364-.76-1.644-.072-.18.434.267.862.422 1.082.115.153.26.328.34.5.047.116.06.235.107.356.106.294.207.622.347.897.073.14.153.287.247.413.054.073.146.107.167.227-.094.136-.1.334-.154.5-.24.757-.146 1.693.194 2.25.107.166.362.534.703.393.3-.12.234-.5.32-.835.02-.08.007-.133.048-.187v.015c.094.188.188.367.274.555.206.328.566.668.867.895.16.12.287.328.487.402v-.02h-.015c-.043-.058-.1-.086-.154-.133a3.445 3.445 0 01-.35-.4 8.76 8.76 0 01-.747-1.218c-.11-.21-.202-.436-.29-.643-.04-.08-.04-.2-.107-.24-.1.146-.247.273-.32.453-.127.288-.14.642-.188 1.01-.027.007-.014 0-.027.014-.214-.052-.287-.274-.367-.46-.2-.475-.233-1.238-.06-1.785.047-.14.247-.582.167-.716-.042-.127-.174-.2-.247-.303a2.478 2.478 0 01-.24-.427c-.16-.374-.24-.788-.414-1.162-.08-.173-.22-.354-.334-.513-.127-.18-.267-.307-.368-.52-.033-.073-.08-.194-.027-.274.014-.054.042-.075.094-.09.088-.072.335.022.422.062.247.1.455.194.662.334.094.066.195.193.315.226h.14c.214.047.455.014.655.073.355.114.675.28.962.46a5.953 5.953 0 012.085 2.286c.08.154.115.295.188.455.14.33.313.663.455.982.14.315.275.636.476.897.1.14.502.213.682.286.133.06.34.115.46.188.23.14.454.3.67.454.11.076.443.243.463.378z',
  mariadb: 'M23.157 4.412c-.676.284-.79.31-1.673.372-.65.045-.757.057-1.212.209-.75.246-1.395.75-2.02 1.59-.296.398-1.249 1.913-1.249 1.988 0 .057-.65.998-.915 1.32-.574.713-1.08 1.079-2.14 1.59-.77.36-1.224.524-4.102 1.477-1.073.353-2.133.738-2.367.864-.852.449-1.515 1.036-2.203 1.938-1.003 1.32-.972 1.313-3.042.947a12.264 12.264 0 00-.675-.063c-.644-.05-1.023.044-1.332.334L0 17.193l.177.088c.094.05.353.234.561.398.215.17.461.347.55.391.088.044.17.088.183.101.012.013-.089.17-.228.353-.435.581-.593.871-.574 1.048.019.164.032.17.43.17.517-.006.826-.056 1.261-.208.65-.233 2.058-.94 2.784-1.4.776-.5 1.717-.998 1.956-1.042.082-.02.354-.07.594-.114.58-.107 1.464-.095 2.587.05.108.013.373.045.6.064.227.025.43.057.454.076.026.012.474.037.998.056.934.026 1.104.007 1.3-.189.126-.133.385-.631.498-.985.209-.643.417-.921.366-.492-.113.966-.322 1.692-.713 2.411-.259.499-.663 1.092-.934 1.395-.322.347-.315.36.088.315.619-.063 1.471-.397 2.096-.82.827-.562 1.647-1.691 2.19-3.03.107-.27.22-.22.183.083-.013.094-.038.315-.057.498l-.031.328.353-.202c.833-.48 1.414-1.262 2.127-2.884.227-.518.877-2.922 1.073-3.976a9.64 9.64 0 01.271-1.042c.127-.429.196-.555.48-.858.183-.19.625-.555.978-.808.72-.505.953-.75 1.187-1.205.208-.417.284-1.13.132-1.357-.132-.202-.284-.196-.763.006Z',
}

const LOGO_COLORS = { postgresql: '#7d9fe8', mysql: '#e8a24a', mariadb: '#c99a7d' }
const brand = (n, size) => svg('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: LOGO_COLORS[n], 'aria-hidden': 'true' }, svg('path', { d: LOGOS[n] }))
const logo = (type, lg) => h('span', { className: `logo${lg ? ' lg' : ''}${type === 'mysql' ? ' duo' : ''}` }, type === 'mysql' ? [brand('mysql', lg ? 26 : 13), brand('mariadb', lg ? 26 : 13)] : type === 'postgresql' ? brand('postgresql', lg ? 26 : 17) : ic('db'))
const marks = (c) => [c.readonly && h('span', { className: 'lock', title: L('roLabel') }, ic('lock')), c.prod && h('span', { className: 'badge prod' }, L('prod'))]

const conn = (id) => (state.conns || []).find((c) => c.id === id)
const ordered = () => [...(state.conns || [])].sort((a, b) => {
  const at = (c) => { const i = state.order.indexOf(c.id); return i < 0 ? 1e6 + state.conns.indexOf(c) : i }
  return at(a) - at(b)
})
function moveConn(id, to) {
  const ids = ordered().map((c) => c.id).filter((x) => x !== id)
  ids.splice(Math.max(0, Math.min(ids.length, to)), 0, id)
  state.order = ids
  keepUi()
  render()
}
const dragProps = (c) => ({
  draggable: 'true',
  ondragstart: (e) => { state.drag = c.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.id) },
  ondragover: (e) => { if (!state.drag) return; e.preventDefault(); e.currentTarget.classList.add('dropAt') },
  ondragleave: (e) => e.currentTarget.classList.remove('dropAt'),
  ondrop: (e) => { e.preventDefault(); const from = state.drag; state.drag = null; if (from && from !== c.id) moveConn(from, ordered().findIndex((x) => x.id === c.id)) },
  ondragend: () => { state.drag = null; document.querySelectorAll('.dropAt').forEach((x) => x.classList.remove('dropAt')) },
})
const tab = (key) => state.tabs.find((t) => t.key === key)
const dialect = (id) => conn(id)?.type || 'postgresql'

function qi(id, name) {
  return dialect(id) === 'mysql' ? '`' + name.replace(/`/g, '``') + '`' : '"' + name.replace(/"/g, '""') + '"'
}
function qt(id, schema, table) {
  return !schema ? qi(id, table) : qi(id, schema) + '.' + qi(id, table)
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
addEventListener('click', (e) => {
  const t = tab(state.active)
  if (t && t.panel === 'export' && !t.confirm && !e.target.closest('.popHost')) {
    t.panel = null
    render()
  }
})
addEventListener('keydown', (e) => {
  const t = tab(state.active)
  if (e.key !== 'Escape' || state.menu || !t || t.panel !== 'export') return
  if (t.ex && t.ex.browse) t.ex.browse = null
  else t.panel = null
  render()
})


function keepUi() {
  clearTimeout(uiTimer)
  uiTimer = setTimeout(() => {
    const tabs = state.tabs.filter((t) => t.kind !== 'form').map(({ key, kind, connId, n, schema, table, view, where, order, orderBy, limit, name, objKind, sig, zoom, tool }) => ({ key, kind, connId, n, schema, table, view, where, order, orderBy, limit, name, objKind, sig, zoom, tool }))
    send('ui', { ui: { tabs, active: state.active, open: state.open, masks: state.masks, order: state.order, exportDir: state.exportDir } })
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
  const list = ordered()
  const i = list.findIndex((x) => x.id === c.id)
  openMenu(e, [
    { label: L('console'), run: () => openConsole(c.id) },
    { label: L('newConsole'), run: () => openConsole(c.id, true) },
    '-',
    { label: L('dashboard'), run: () => openTool('dashboard', c.id) },
    { label: L('dump') + '…', run: () => openTool('dump', c.id) },
    '-',
    { label: L('moveUp'), disabled: i <= 0, run: () => moveConn(c.id, i - 1) },
    { label: L('moveDown'), disabled: i >= list.length - 1, run: () => moveConn(c.id, i + 1) },
    { label: L('refresh'), run: () => { state.open[`c:${c.id}`] = true; loadTree(c.id); render() } },
    { label: L('editInPage'), run: () => openForm(c) },
    { label: L('duplicate'), run: () => openForm({ ...c, id: '', name: `${c.name} (2)` }) },
    { label: L('dissociate'), run: () => { send('dissociate', { id: c.id }); toast(L('dissociated', c.name)) } },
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
    !view && { label: L('truncate'), danger: true, run: gen(() => `TRUNCATE TABLE ${name};`) },
    { label: L('drop'), danger: true, run: gen(() => `DROP ${mat ? 'MATERIALIZED VIEW' : view ? 'VIEW' : 'TABLE'} ${name};`) },
  ])
}

function addMenu(button) {
  const others = state.others || []
  menuAt(button, [
    { head: true, label: L('associate') },
    ...(others.length ? others.map((x) => ({ label: `${x.name}${x.prod ? ' · PROD' : ''}${x.readonly ? ' · ' + L('roLabel') : ''}`, run: () => send('associate', { id: x.id }) })) : [{ label: L('noOther'), disabled: true, run: () => {} }]),
    '-',
    { label: L('newInPage'), run: () => openForm(null) },
  ])
}

function sidebar() {
  const q = state.filter.toLowerCase()
  const hit = (name) => !q || name.toLowerCase().includes(q)
  const node = (key, props, ...children) => h('div', { ...props, className: `node ${props.className || ''}${state.selected === key ? ' selected' : ''}`, onmousedown: () => { state.selected = key } }, ...children)
  const items = ordered().map((c) => h('div', { className: 'connGroup' + (tone(c) ? ' toned' : '') + (state.open[`c:${c.id}`] ? ' openConn' : ''), style: tone(c) ? `--conn: ${tone(c)}` : null }, connNodes(c)))
  return h('aside', { className: 'side' },
    h('div', { className: 'sideHead' },
      h('strong', {}, L('connections')),
      h('button', { className: 'iconBtn', title: L('add'), 'aria-label': L('add'), onclick: (e) => addMenu(e.currentTarget) }, ic('plus'))),
    h('input', { type: 'search', placeholder: L('filter'), 'aria-label': L('filter'), value: state.filter, oninput: (e) => { state.filter = e.target.value; renderSide() } }),
    h('div', { className: 'tree' }, state.conns && state.conns.length === 0 ? h('div', { className: 'pad' }, h('p', { className: 'muted' }, L('empty')), h('button', { className: 'primary', onclick: () => openForm(null) }, L('add'))) : items),
  )

  function connNodes(c) {
    const open = state.open[`c:${c.id}`]
    const tree = state.trees[c.id]
    const row = node(`c:${c.id}`, { ...dragProps(c), className: 'conn', onclick: () => toggleConn(c.id), oncontextmenu: (e) => connMenu(e, c), title: TYPES[c.type] },
      h('span', { className: 'grip' }, ic('grip')),
      h('span', { className: 'caret' }, ic(open ? 'down' : 'chev', 'tiny')),
      tone(c) && h('span', { className: 'swatch' }),
      h('span', { className: 'label' }, c.name),
      marks(c),
      h('span', { className: 'hov' },
        h('button', { className: 'mini', title: L('console'), 'aria-label': L('console'), onclick: (e) => { e.stopPropagation(); openConsole(c.id) } }, ic('term')),
        h('button', { className: 'mini', title: '…', 'aria-label': '…', onclick: (e) => { e.stopPropagation(); connMenu(e, c) } }, ic('more'))))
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
          h('span', { className: 'caret' }, ic(sOpen ? 'down' : 'chev', 'tiny')), h('span', { className: 'icon' }, ic('schema')), h('span', { className: 'label' }, s.name), s.tables && h('span', { className: 'count muted' }, String(s.tables.length))),
        sOpen && (s.tables == null
          ? h('div', { className: 'node muted l2' }, L('loading'))
          : [
              tables.length === 0 && !fns.length ? h('div', { className: 'node muted l2' }, L('noTable')) : null,
              tables.map((t) => node(`t:${c.id}:${s.name}:${t.name}`, {
                className: 'table l2' + (state.active === `t:${c.id}:${s.name}:${t.name}` || tab(state.active)?.table === t.name && tab(state.active)?.connId === c.id && tab(state.active)?.schema === s.name ? ' on' : ''), title: `${t.type} · ${fr ? 'double-clic : données · clic droit : actions' : 'double-click: data · right-click: actions'}`,
                onclick: () => render(),
                ondblclick: () => openTable(c.id, s.name, t.name),
                oncontextmenu: (e) => tableMenu(e, c, s, t),
              }, h('span', { className: 'icon' }, ic(/VIEW/.test(t.type) ? 'view' : 'table')), h('span', { className: 'label' }, t.name))),
              fns.length > 0 && [
                node(rKey, { className: 'folder l2', onclick: () => toggle(rKey) }, h('span', { className: 'caret' }, ic(state.open[rKey] ? 'down' : 'chev', 'tiny')), h('span', { className: 'label' }, L('routines')), h('span', { className: 'count muted' }, String(fns.length))),
                state.open[rKey] && fns.map((f) => node(`f:${c.id}:${s.name}:${f.name}(${f.sig})`, { className: 'routine l3', title: `${f.kind} ${f.name}(${f.sig || ''})`, ondblclick: () => openCode(c.id, s.name, f.name, f.kind, f.sig), onclick: () => render() },
                  h('span', { className: 'icon' }, ic('fn')), h('span', { className: 'label' }, f.name), f.sig && h('span', { className: 'muted sig' }, `(${f.sig})`))),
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
  if (c.type === 'mysql') return c.database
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

const EXPLAIN = { postgresql: 'EXPLAIN ', mysql: 'EXPLAIN ' }

// Same rule as the WASM: it only picks which confirmation production asks; the database enforces read-only.
function isRead(sql) {
  const s = sql.replace(/^(\s|--[^\n]*\n?|\/\*[\s\S]*?\*\/|\()*/, '')
  return /^(select|with|show|explain|describe|desc|values|table)\b/i.test(s)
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
  }[dialect(id)] || []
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
      isRead(set.sql) && exportButton(t, { sql: t.exportSql, before: () => { t.exportSql = set.sql } }),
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

const BONES = [120, 90, 46, 140, 70, 110, 96, 52, 132, 64]
function skeletonGrid(names) {
  const cols = names.length ? names : [0, 1, 2, 3, 4]
  return h('div', { className: 'gridWrap skeleton', role: 'status', 'aria-label': L('loading') },
    h('table', { className: 'grid' },
      h('thead', {}, h('tr', {}, h('th', { className: 'rn' }), cols.map((c, ci) => h('th', {}, names.length ? c : h('span', { className: 'bone', style: `width:${40 + (ci * 17) % 50}px` }))))),
      h('tbody', {}, [0, 1, 2, 3, 4, 5, 6].map((r) => h('tr', {}, h('td', { className: 'rn' }), cols.map((_, ci) => h('td', {}, h('span', { className: 'bone', style: `width:${BONES[(r * 3 + ci) % BONES.length]}px` }))))))))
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
  const writable = c && !c.readonly && !/VIEW/.test(t.tableType || '')
  const toggle = (p) => () => { t.panel = t.panel === p ? null : p; render() }
  return h('section', { className: 'view tableView' },
    c && c.prod && h('div', { className: 'prodBanner' }, ic('shield'), L('prodBanner')),
    h('div', { className: 'vhead' },
      h('span', { className: 'path' }, `${c ? c.name : ''} › ${t.schema} ›`, h('strong', {}, t.table), t.count != null && h('span', { className: 'meta' }, L('lines', t.count))),
      h('nav', { className: 'subTabs' }, sub('rows', L('rows')), sub('structure', L('structure')), sub('ddl', L('ddl'))),
      h('span', { className: 'grow' }),
      t.view === 'rows' && autoSelect(t),
      h('button', { onclick: () => load(t), disabled: t.busy, title: 'F5' }, ic('refresh'), L('refresh')),
      t.view === 'rows' && exportButton(t, { table: true }),
      t.view === 'rows' && writable && h('button', { className: t.panel === 'import' ? 'on' : '', onclick: toggle('import') }, ic('ul'), L('import')),
      t.view === 'rows' && writable && h('button', { className: t.panel === 'generate' ? 'on' : '', onclick: toggle('generate') }, ic('sparkle'), L('generate2'))),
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
  const seg = (on, label, run) => h('button', { className: on ? 'on' : '', onclick: run }, label)
  return [
    h('div', { className: 'bar' },
      h('span', { className: 'kw' }, 'WHERE'), whereEd ? whereEd.host : null,
      h('span', { className: 'kw' }, 'ORDER BY'), orderEd ? orderEd.host : null,
      r && h('button', { onclick: (e) => filterMenu(e.currentTarget, t, r) }, ic('plus'), L('addFilter')),
      (t.where || t.orderBy || (t.order || []).length > 0) && h('button', { title: L('clearFilters'), onclick: () => { t.where = ''; t.orderBy = ''; t.order = []; apply() } }, L('clear'))),
    t.panel === 'import' && importPanel(t),
    t.panel === 'generate' && generatePanel(t),
    confirmBar(t),
    t.note && h('p', { className: 'ok' }, t.note),
    t.error && h('p', { className: 'error' }, t.error),
    t.busy && !t.again ? skeletonGrid((r?.columns || t.meta?.columns || []).map((x) => x.name)) : view && gridView(t, view),
    editable && n > 0 && h('div', { className: 'pending' }, h('span', { className: 'dot' }), h('b', {}, L('pendingN', n)), h('span', { className: 'grow' }),
      h('button', { className: 'small', onclick: () => previewSql(t, changes(t)) }, L('viewSql')),
      h('button', { className: 'small', onclick: () => { t.edits = { upd: {}, ins: [], del: [] }; t.confirm = null; render() } }, L('revert')),
      h('button', { className: 'primary small', disabled: t.busy, onclick: () => submit(t) }, L('submit', n))),
    h('div', { className: 'foot' },
      editable && h('button', { className: 'small', onclick: () => { t.edits.ins.unshift({}); render() } }, ic('plus'), L('addRow')),
      editable && h('button', { className: 'small', disabled: !t.g.sel.size, onclick: () => {
        const auto = new Set((t.meta?.columns || []).filter((x) => x.auto).map((x) => x.name))
        for (const i of t.g.sel) t.edits.ins.unshift(Object.fromEntries(r.columns.map((col, ci) => [col.name, r.rows[i][ci]]).filter(([name, v]) => !auto.has(name) && !(v && typeof v === 'object'))))
        render()
      } }, L('dupRow')),
      editable && h('button', { className: 'small', disabled: !t.g.sel.size, title: 'Suppr', onclick: () => markDeleted(t, view) }, L('delRows')),
      !editable && t.meta && h('span', { className: 'meta' }, c?.readonly ? [ic('lock', 'tiny'), ' ', L('readonlyConn')] : !pkOf(t).length ? L('noPk') : ''),
      view && copyButton(view),
      h('span', { className: 'grow' }),
      h('div', { className: 'seg' },
        seg(!t.showValue && !t.g.record, L('grid'), () => { t.showValue = false; t.g.record = false; render() }),
        seg(t.showValue, L('value'), () => { t.showValue = !t.showValue; render() }),
        seg(t.g.record, L('record'), () => { t.g.record = !t.g.record; render() })),
      r && h('span', { className: 'meta' }, r.rows.length ? L('page', from, to, t.count) : L('lines', 0), r.ms != null ? ` · ${r.ms} ms` : ''),
      t.count == null && r && h('button', { className: 'small', disabled: t.busy, onclick: () => { t.wantCount = true; load(t) } }, L('count')),
      h('button', { className: 'mini', disabled: t.busy || !t.offset, title: L('first'), 'aria-label': L('first'), onclick: () => { t.offset = 0; load(t) } }, '«'),
      h('button', { className: 'mini', disabled: t.busy || !t.offset, onclick: () => { t.offset = Math.max(0, (t.offset || 0) - pageSize(t)); load(t) } }, L('prev')),
      h('button', { className: 'mini', disabled: t.busy || !r || !r.truncated, onclick: () => { t.offset = (t.offset || 0) + pageSize(t); load(t) } }, L('next')),
      t.count != null && h('button', { className: 'mini', disabled: t.busy || !r || !r.truncated, title: L('last'), 'aria-label': L('last'), onclick: () => { t.offset = Math.max(0, Math.floor((t.count - 1) / pageSize(t)) * pageSize(t)); load(t) } }, '»'),
      h('select', { className: 'pageSize', 'aria-label': L('pageSize'), title: L('pageSize'), onchange: (e) => { t.limit = Number(e.target.value); t.offset = 0; keepUi(); load(t) } },
        [...new Set([50, 100, 200, 500, 1000, pageSize(t)])].sort((a, b) => a - b).map((n) => h('option', { value: n, selected: n === pageSize(t) ? 'selected' : null }, L('perPage', n))))),
  ]
}

function filterMenu(button, t, r) {
  menuAt(button, [{ head: true, label: L('addFilter') }, ...r.columns.map((col, ci) => ({ label: col.name, run: () => {
    t.valuesFor = { col: col.name, ci, button }
    send('values', { id: t.connId, schema: t.schema, table: t.table, column: col.name, tab: t.key })
  } }))])
}

function valuesMenu(t, items) {
  const p = t.valuesFor
  t.valuesFor = null
  if (!p || !document.contains(p.button)) return
  const seen = items || [...new Set((t.result?.rows || []).map((row) => plain(row[p.ci])).filter((v) => v != null))].slice(0, 20)
  const add = (cond) => { t.where = t.where ? `(${t.where}) AND ${cond}` : cond; t.offset = 0; t.count = null; keepUi(); load(t) }
  const name = qi(t.connId, p.col)
  menuAt(p.button, [
    { head: true, label: L('filterOn', p.col) },
    { label: `${p.col} IS NULL`, run: () => add(`${name} IS NULL`) },
    { label: `${p.col} IS NOT NULL`, run: () => add(`${name} IS NOT NULL`) },
    seen.length && '-',
    seen.length && { head: true, label: L('valuesSeen') },
    ...seen.map((v) => ({ label: `= ${String(v).slice(0, 60)}`, run: () => add(`${name} = ${lit(v)}`) })),
  ])
}

const FORMATS = [['csv;', 'CSV ;', ['Excel en français', 'Excel (FR)']], ['csv,', 'CSV ,', ['Excel en anglais', 'Excel (EN)']], ['tsv', 'TSV', ['Tabulations', 'Tabs']], ['json', 'JSON', ['Tableau d’objets', 'Array of objects']], ['sql', 'SQL', ['INSERT INTO', 'INSERT INTO']], ['md', 'Markdown', ['Tableau', 'Table']]]
const extOf = (f) => (f.startsWith('csv') ? 'csv' : f)
const tilde = (p) => (state.home && p.startsWith(state.home) ? '~' + p.slice(state.home.length) : p)

function askDirs(paths, reveal = '') {
  send('dirs', { paths, reveal })
}

function exportButton(t, opts) {
  const open = t.panel === 'export'
  return h('span', { className: 'popHost' },
    h('button', { className: open ? 'on' : '', onclick: () => { opts.before?.(); t.panel = open ? null : 'export'; if (t.ex) t.ex.browse = null; render() } }, ic('dl'), L('export')),
    open && exportPop(t, opts))
}

function exportPop(t, { sql, table }) {
  const ex = (t.ex ||= { format: 'csv;', name: table ? t.table : 'resultat', browse: null, openDirs: new Set() })
  if (!state.home && !state.dirsAsked) {
    state.dirsAsked = true
    askDirs([])
  }
  const run = (dir) => {
    const [format, sep] = ex.format.startsWith('csv') ? ['csv', ex.format.slice(3)] : [ex.format, '']
    const msg = { id: t.connId, format, sep, dir, name: ex.name.trim(), tab: t.key }
    if (table) Object.assign(msg, { schema: t.schema, table: t.table, where: t.where || '', order: t.order || [], orderBy: t.orderBy || '' })
    else msg.sql = sql
    const go = (confirm) => {
      t.exporting = true
      t.exported = null
      t.error = ''
      send('export', { ...msg, confirm })
      render()
    }
    if (table) go('')
    else ask(t, true, go, sql)
  }
  const close = h('button', { className: 'iconBtn', title: L('close'), onclick: () => { t.panel = null; render() } }, ic('x'))
  if (ex.browse) return h('div', { className: 'exportPop' },
    h('div', { className: 'popHead' }, h('button', { className: 'iconBtn', title: L('backTo'), onclick: () => { ex.browse = null; render() } }, ic('back')), h('strong', {}, L('exportTo')), h('span', { className: 'grow' }), close),
    h('div', {}, h('div', { className: 'popLabel' }, L('homeFolder')), folderTree(ex)),
    h('div', { className: 'popPick' }, ic('schema'), h('code', { title: ex.browse }, h('span', { dir: 'ltr' }, tilde(ex.browse))),
      h('button', { className: 'primary', disabled: t.exporting, onclick: () => {
        state.exportDir = ex.browse === state.downloads ? '' : ex.browse
        keepUi()
        run(ex.browse)
        ex.browse = null
      } }, ic('dl'), L('exportHere'))))
  const dir = state.exportDir || state.downloads || ''
  const file = t.exported && t.exported.path
  return h('div', { className: 'exportPop' },
    h('div', { className: 'popHead' }, h('strong', {}, L('exportTitle')), h('span', { className: 'grow' }), close),
    h('div', {}, h('div', { className: 'popLabel' }, L('fmtLabel')),
      h('div', { className: 'fmtTiles' }, FORMATS.map(([k, label, hint]) => h('button', { className: ex.format === k ? 'on' : '', title: L2(hint), onclick: () => { ex.format = k; t.exported = null; render() } }, label)))),
    h('div', {}, h('div', { className: 'popLabel' }, L('folderLabel'), state.exportDir && h('small', {}, L('keptDir'))),
      h('div', { className: 'dirField' }, ic('schema'), h('code', { title: dir }, h('span', { dir: 'ltr' }, tilde(dir))),
        state.exportDir && h('button', { className: 'iconBtn', title: L('toDownloads'), onclick: () => { state.exportDir = ''; keepUi(); render() } }, ic('refresh')),
        h('button', { className: 'small', onclick: () => {
          ex.browse = state.exportDir || state.downloads || state.home
          state.revealPick = true
          askDirs([...ex.openDirs], ex.browse)
          render()
        } }, L('change')))),
    h('div', {}, h('div', { className: 'popLabel' }, L('fileName')),
      h('span', { className: 'suffixed' }, h('input', { value: ex.name, spellcheck: false, oninput: (e) => { ex.name = e.target.value } }), h('span', {}, '.' + extOf(ex.format)))),
    file
      ? h('div', { className: 'exportDone' },
          h('div', { className: 'doneRow' }, ic('check'), L('exported', t.exported.rows, t.exported.partial)),
          h('code', {}, tilde(file)),
          h('div', { className: 'doneRow' }, h('button', { className: 'small', onclick: () => copy(file) }, L('copyPath')), h('span', { className: 'grow' }), h('button', { className: 'small', onclick: () => { t.exported = null; render() } }, L('exportAgain'))))
      : h('button', { className: 'primary', disabled: t.exporting, onclick: () => run(state.exportDir) }, ic('dl'), t.exporting ? L('exporting') : L('doExport')))
}

function folderTree(ex) {
  const rows = []
  const walk = (dir, depth) => {
    for (const d of state.dirs[dir] || []) {
      const open = ex.openDirs.has(d.path)
      const fold = (e) => {
        e.stopPropagation()
        if (open) ex.openDirs.delete(d.path)
        else {
          ex.openDirs.add(d.path)
          if (!state.dirs[d.path]) askDirs([d.path])
        }
        render()
      }
      rows.push(h('div', { className: 'node' + (ex.browse === d.path ? ' picked' : ''), style: `padding-left:${6 + depth * 16}px`, onclick: () => { ex.browse = d.path; render() }, ondblclick: d.kids ? fold : null },
        h('span', { className: 'caret', onclick: d.kids ? fold : null }, d.kids ? ic(open ? 'down' : 'chev', 'tiny') : null),
        h('span', { className: 'icon' }, ic('schema')), h('span', { className: 'label' }, d.name)))
      if (open) walk(d.path, depth + 1)
    }
  }
  if (state.home) walk(state.home, 0)
  return h('div', { className: 'folderTree' }, rows.length ? rows : h('div', { className: 'hint pad' }, state.home ? L('noFolder') : L('loading')))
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

const blankConn = () => ({ name: '', type: 'postgresql', host: 'localhost', port: '', database: '', user: '', params: '', ssl: 'prefer', timeout: 10, schema: '', ssh: null, k8s: null, prod: false, readonly: false, color: '', projects: [] })

function openForm(c) {
  if (PAGE) return pageEdit(c)
  send('open-page', { intent: !c ? { new: true } : c.id ? { edit: c.id } : { copy: c } })
}


const PICKS = ['databases', 'schemas', 'ssh-hosts', 'ssh-keys', 'kube']

function pick(t, kind, value, set, extra = {}, mono = true) {
  const ask = (e) => {
    t.picking = { kind, set, anchor: `${kind}:${extra.level || ''}` }
    send(kind, { ...extra, conn: t.draft, password: t.password, tab: t.key })
    e.currentTarget.classList.add('on')
  }
  return h('div', { className: 'hostport' },
    h('input', { value: value ?? '', placeholder: L('choose'), style: mono ? 'font-family: var(--mono)' : null, oninput: (e) => set(e.target.value) }),
    h('button', { className: 'iconBtn', 'data-pick': `${kind}:${extra.level || ''}`, title: L('dbHint'), 'aria-label': L('dbHint'), onclick: ask }, ic('down')))
}

function picked(t, msg) {
  const p = t.picking
  if (!p || p.kind !== msg.type) return
  t.picking = null
  const anchor = document.querySelector(`[data-pick="${p.anchor}"]`)
  const items = (msg.items || []).map((x) => (typeof x === 'object' ? x : { name: String(x) })).map((x) => ({ ...x, current: x.current || (msg.current && x.name === msg.current) }))
  if (!anchor) return
  anchor.classList.remove('on')
  menuAt(anchor, items.length ? items.map((x) => ({ label: x.current ? `${x.name} · ${L('current')}` : x.name, run: () => { p.set(x.name); render() } })) : [{ head: true, label: L('none') }])
}

function formView(t) {
  const d = t.draft
  const gone = !KEPT.includes(d.type)
  const busy = t.busy
  const act = (type) => () => { t.busy = true; t.error = t.note = ''; send(type, { conn: d, password: t.password, tab: t.key }); render() }
  const sec = (title, ...rows) => [h('h4', { className: 'cap' }, title), h('div', { className: 'oblock' }, rows)]
  const row = (label, help, ctrl, cls = '') => h('div', { className: `orow ${cls}` }, h('div', { className: 'ol' }, h('b', {}, label), help && h('small', {}, help)), h('div', { className: 'oc' }, ctrl))
  const seg = (opts, cur, set) => h('div', { className: 'seg' }, opts.map(([v, label]) => h('button', { className: v === cur ? 'on' : '', onclick: () => { set(v); render() } }, label)))
  const stepper = (value, set, step, min, max, unit = '', label = '') => h('div', { className: 'stepper' },
    h('button', { onclick: () => { set(Math.max(min, (Number(value) || 0) - step)); render() } }, '−'), h('input', { value, inputmode: 'numeric', 'aria-label': label, onchange: (e) => { const n = parseInt(e.target.value, 10); set(Number.isNaN(n) ? value : Math.min(max, Math.max(min, n))); render() } }), unit && h('span', {}, unit.trim()),
    h('button', { onclick: () => { set(Math.min(max, (Number(value) || 0) + step)); render() } }, '+'))
  const via = d.k8s ? 'k8s' : d.ssh ? 'ssh' : 'direct'
  const ssl = (d.ssl || 'prefer').startsWith('verify') ? 'verify' : d.ssl || 'prefer'
  const port = d.port || PORTS[d.type]
  const remove = d.id && h('button', { className: 'danger' + (t.removing ? ' armed' : ''), disabled: busy, onclick: () => {
    if (!t.removing) { t.removing = true; return render() }
    t.busy = true
    send('delete', { id: d.id, tab: t.key })
    render()
  } }, ic('trash'), t.removing ? L('confirmRemove') : L('remove'))
  if (gone) return h('section', { className: 'view form' },
    h('div', { className: 'etitle' }, h('h2', {}, d.name)),
    h('div', { className: 'testbar err' }, L('dropped', TYPES[d.type] || d.type)),
    h('div', { className: 'efoot' }, remove))
  return h('section', { className: 'view form' },
    h('div', { className: 'etitle' }, tone(d) && h('span', { className: 'swatch', style: `--conn: ${tone(d)}` }), h('h2', {}, d.name || L('add')), marks(d)),
    h('h4', { className: 'cap' }, L('secEngine')),
    h('div', { className: 'engines' }, KEPT.map((k) => h('button', { className: 'engine' + (d.type === k ? ' on' : ''), onclick: () => { if (d.type !== k) { d.type = k; d.port = ''; d.database = '' } render() } },
      logo(k, true), h('span', {}, h('b', {}, TYPES[k]), h('small', {}, L('defaultPort', PORTS[k])))))),
    sec(L('secIdentity'),
      row(L('name'), L('nameHint'), h('input', { value: d.name, oninput: (e) => { d.name = e.target.value } })),
      row(L('prodLabel'), L('prodHelp'), h('input', { type: 'checkbox', role: 'switch', checked: d.prod, onchange: (e) => { d.prod = e.target.checked; if (d.prod && !d.color) d.color = 'red'; render() } })),
      row(L('color'), L('colorHelp'), h('div', { className: 'swatches', role: 'radiogroup', 'aria-label': L('color') },
        [...Object.entries(COLORS).map(([k, v]) => [k, v[fr ? 0 : 1], v[2]]), ['', L('noColor'), null]].map(([k, label, hex]) => h('button', {
          className: 'swatchPick' + ((d.color || '') === k ? ' on' : '') + (hex ? '' : ' none'), role: 'radio', 'aria-checked': (d.color || '') === k ? 'true' : 'false',
          'aria-label': label, title: label, style: hex ? `--conn: ${hex}` : null, onclick: () => { d.color = k; render() },
        }, hex ? null : ic('x', 'tiny')))))),
    sec(L('secServer'),
      !d.k8s && row(L('host'), d.ssh ? L('hostHint') : '', h('div', { className: 'hostport' },
        h('input', { value: d.host, placeholder: '127.0.0.1', style: 'font-family: var(--mono)', oninput: (e) => { d.host = e.target.value } }),
        stepper(port, (v) => { d.port = String(v) }, 1, 1, 65535, '', L('port')))),
      row(L('user'), '', h('input', { value: d.user, oninput: (e) => { d.user = e.target.value } })),
      row(L('password'), L('passwordHint'), h('input', { type: 'password', value: t.password, placeholder: d.id ? L('unchanged') : '', oninput: (e) => { t.password = e.target.value } })),
      row(L('database'), L('dbHint'), pick(t, 'databases', d.database, (v) => { d.database = v })),
      row([ic('lock'), L('roLabel')], L('roHelp'), h('input', { type: 'checkbox', role: 'switch', checked: !!d.readonly, onchange: (e) => { d.readonly = e.target.checked; render() } }))),
    sec(L('secNetwork'),
      row(L('via'), '', seg([['direct', L('direct')], ['ssh', L('sshTunnel')], ['k8s', 'Kubernetes']], via, (v) => {
        d.ssh = v === 'ssh' ? d.ssh || { host: '', port: '', user: '', key: '' } : null
        d.k8s = v === 'k8s' ? d.k8s || { context: '', namespace: '', resource: '', port: '' } : null
      })),
      d.ssh && [
        row(L('sshHost'), L('sshHostHint'), pick(t, 'ssh-hosts', d.ssh.host, (v) => { d.ssh.host = v }), 'sub'),
        row(L('sshUser'), '', h('input', { value: d.ssh.user, oninput: (e) => { d.ssh.user = e.target.value } }), 'sub'),
        row(L('sshPort'), '', stepper(d.ssh.port || 22, (v) => { d.ssh.port = String(v) }, 1, 1, 65535, '', L('sshPort')), 'sub'),
        row(L('sshKey'), L('sshKeyHint'), pick(t, 'ssh-keys', d.ssh.key, (v) => { d.ssh.key = v }), 'sub'),
      ],
      d.k8s && [
        row(L('k8sContext'), L('k8sContextHint'), pick(t, 'kube', d.k8s.context, (v) => { d.k8s.context = v }, { level: 'contexts' }), 'sub'),
        row(L('k8sNamespace'), '', pick(t, 'kube', d.k8s.namespace, (v) => { d.k8s.namespace = v }, { level: 'namespaces', context: d.k8s.context }), 'sub'),
        row(L('k8sResource'), L('k8sResourceHint'), pick(t, 'kube', d.k8s.resource, (v) => { d.k8s.resource = v }, { level: 'resources', context: d.k8s.context, namespace: d.k8s.namespace }), 'sub'),
        row(L('k8sPort'), '', pick(t, 'kube', d.k8s.port, (v) => { d.k8s.port = v }, { level: 'ports', context: d.k8s.context, namespace: d.k8s.namespace, resource: d.k8s.resource }), 'sub'),
        h('div', { className: 'onote' }, L('k8sHint')),
      ]),
    sec(L('secSecurity'),
      row(L('ssl'), L('sslHelp')[ssl], seg([['disable', L('sslOff')], ['prefer', L('sslPrefer')], ['require', L('sslRequire')], ['verify', L('sslVerify')]], ssl, (v) => { d.ssl = v === 'verify' ? 'verify-full' : v })),
      ssl === 'verify' && row(L('sslName'), L('sslNameHint'), h('input', { type: 'checkbox', role: 'switch', checked: d.ssl === 'verify-full', onchange: (e) => { d.ssl = e.target.checked ? 'verify-full' : 'verify-ca'; render() } }), 'sub'),
      row(L('timeout'), L('timeoutHint'), stepper(d.timeout || 10, (v) => { d.timeout = v }, 5, 5, 60, ' s', L('timeout'))),
      d.type === 'postgresql' && row(L('schemaDefault'), L('dbHint'), pick(t, 'schemas', d.schema, (v) => { d.schema = v })),
      d.params && row(L('params'), L('paramsLeft'), [h('code', {}, d.params), h('button', { className: 'iconBtn', title: L('remove'), 'aria-label': L('remove'), onclick: () => { d.params = ''; render() } }, ic('x'))])),
    PAGE && projectsSection(t),
    t.error && h('div', { className: 'testbar err' }, t.error),
    t.removing && h('div', { className: 'testbar err' }, ic('trash'), L('removeAll', (d.projects || []).map((dir) => projectOf(dir).name).join(', '))),
    h('div', { className: 'efoot' },
      remove,
      d.id && h('button', { disabled: busy, onclick: () => openForm({ ...d, id: '', name: `${d.name} (2)` }) }, L('duplicate')),
      h('span', { className: 'grow' }),
      t.note && h('span', { className: 'efnote' }, ic('check'), h('span', {}, t.note)),
      busy && h('span', { className: 'meta' }, L('loading')),
      h('button', { disabled: busy, onclick: act('test') }, ic('plug'), L('test')),
      h('button', { className: 'primary', disabled: busy, onclick: act('save') }, L('save'))))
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
  const supported = c && KEPT.includes(c.type)
  return h('div', { className: 'form' },
    h('p', { className: 'muted hint' }, supported ? L('dumpHint') : L('dropped', TYPES[c?.type] || '')),
    supported && field(L('dumpWhat'), h('select', { onchange: (e) => { t.what = e.target.value } },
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
  uptime: ['Démarré depuis (s)', 'Up for (s)'],
}
const LISTS = { sessions: ['Sessions', 'Sessions'], locks: ['Verrous attendus', 'Locks waited for'], tables: ['Plus grosses tables', 'Largest tables'] }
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
  const d = (t.dash ||= { samples: [], every: 0 })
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
        [0, 2, 5, 10, 30].map((s) => h('option', { value: s, selected: (d?.every ?? 0) === s ? 'selected' : null }, s ? `${s} s` : L('never'))))),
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
      out.push(`ALTER TABLE ${rel(name)} ADD COLUMN ${col(l.column)};`)
    } else if (l.kind === 'change') {
      const c = l.column
      out.push(d === 'postgresql' ? `ALTER TABLE ${rel(name)} ALTER COLUMN ${q(c.name)} TYPE ${c.type}, ALTER COLUMN ${q(c.name)} ${c.nullable === false ? 'SET' : 'DROP'} NOT NULL;`
        : `ALTER TABLE ${rel(name)} MODIFY COLUMN ${col(c)};`)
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
  const ref = (k) => `${k.slice(0, k.indexOf('.'))}.${qi(id, k.slice(k.indexOf('.') + 1))}`
  const picked = Object.entries(qb.picked)
  const grouped = picked.some(([, p]) => p.agg)
  const select = picked.length ? picked.map(([k, p]) => (p.agg ? `${p.agg}(${ref(k)}) AS ${qi(id, `${p.agg.toLowerCase()}_${k.slice(k.indexOf('.') + 1)}`)}` : ref(k))).join(',\n       ') : '*'
  const lines = [`SELECT ${select}`]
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
  if (qb.limit) lines.push(`LIMIT ${qb.limit}`)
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
  if (PAGE) return key === 'page' ? pg.form : null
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
  const via = (c) => c.k8s && c.k8s.resource ? [ic('tunnel', 'tiny'), 'Kubernetes ', h('code', {}, [c.k8s.context, c.k8s.resource].filter(Boolean).join(' › '))]
    : c.ssh && c.ssh.host ? [ic('tunnel', 'tiny'), 'SSH ', h('code', {}, c.ssh.host)]
      : [h('code', {}, `${c.host || 'localhost'}${c.port ? ':' + c.port : ''}`)]
  return h('div', { className: 'welcome' },
    h('h1', {}, L('panelTitle')),
    h('p', {}, state.conns.length ? L('homeHint', state.conns.length) : L('empty')),
    h('div', { className: 'cards' },
      ordered().map((c) => h('div', { ...dragProps(c), className: 'ccard', style: tone(c) ? `--conn: ${tone(c)}` : null },
        h('div', { className: 'cctop' }, logo(c.type),
          h('div', { className: 'ccname' }, h('b', {}, c.name), marks(c), h('small', {}, `${TYPES[c.type] || c.type}${c.database ? ' · ' + c.database : ''}`)),
          h('button', { className: 'iconBtn', title: '…', 'aria-label': '…', onclick: (e) => connMenu(e, c) }, ic('more'))),
        KEPT.includes(c.type) && h('div', { className: 'ccvia' }, via(c)),
        KEPT.includes(c.type) && h('div', { className: 'ccact' },
          h('button', { className: 'small', onclick: () => { state.open[`c:${c.id}`] = true; if (!state.trees[c.id]) loadTree(c.id); keepUi(); render() } }, ic('table'), L('tables')),
          h('button', { className: 'small', onclick: () => openConsole(c.id) }, ic('term'), L('console')),
          h('button', { className: 'small', onclick: () => openTool('dashboard', c.id) }, ic('gauge'), L('dashboard'))))),
      h('button', { className: 'ccard add', onclick: (e) => addMenu(e.currentTarget) }, ic('db', 'big'), h('b', {}, L('associate')), h('small', {}, L('associateHint'))),
      h('button', { className: 'ccard add', onclick: () => openForm(null) }, ic('plus', 'big'), h('b', {}, L('add')), h('small', {}, L('newInPageHint')))))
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
  return h('main', { className: 'mainArea' },
    h('nav', { className: 'tabs', role: 'tablist' }, h('div', { className: 'tab home' + (t ? '' : ' on'), title: L('home'), role: 'tab', onclick: () => { state.active = null; keepUi(); render() } }, ic('grid')), state.tabs.map((x) => {
      const c = conn(x.connId)
      const on = x.key === state.active
      return h('div', { className: 'tab' + (on ? ' on' : '') + (c && c.prod ? ' prodTab' : ''), style: tone(c) ? `--conn: ${tone(c)}` : null, role: 'tab', 'aria-selected': on ? 'true' : 'false', title: tabTitle(x), onclick: () => activate(x.key), onauxclick: (e) => e.button === 1 && closeTab(x.key) },
        ic(x.kind === 'console' ? 'term' : x.kind === 'table' ? 'table' : x.kind === 'diagram' ? 'diagram' : x.kind === 'code' ? 'fn' : x.kind === 'tool' ? ({ dashboard: 'gauge', builder: 'wand' }[x.tool] || 'db') : 'gear'),
        h('span', { className: 'tabName' }, tabTitle(x)), x.busy && h('span', { className: 'spin' }, '◌'), h('button', { className: 'close', title: L('close'), 'aria-label': L('close'), onclick: (e) => { e.stopPropagation(); closeTab(x.key) } }, ic('x', 'tiny')))
    })),
    view)
}

const pg = { conns: null, projects: [], q: '', pf: '', pq: '', hi: 0, popen: false, swapping: false, form: null, from: null }
const projectOf = (dir) => pg.projects.find((p) => p.id === dir) || { id: dir, name: dir.split(/[\\/]/).pop(), gone: true }

function pageEdit(c, project) {
  const draft = c ? JSON.parse(JSON.stringify(c)) : { ...blankConn(), projects: project ? [project] : [] }
  draft.projects ||= []
  if (project && !draft.projects.includes(project)) draft.projects.push(project)
  pg.form = { key: 'page', kind: 'form', draft, password: '' }
  pg.pq = ''
  pg.hi = 0
  pg.popen = false
  render()
  document.querySelector('.pageBody')?.scrollTo(0, 0)
}

let formSent = ''
function keepForm() {
  if (pg.conns === null) return
  const form = pg.form ? { draft: pg.form.draft, from: pg.from } : null
  const json = JSON.stringify(form)
  if (json !== formSent) send('form', { form })
  formSent = json
}
addEventListener('input', () => PAGE && keepForm())

function applyIntent(intent) {
  if (!intent) return
  send('intent-done')
  pg.from = intent.project ? projectOf(intent.project).name : null
  const c = intent.edit && pg.conns?.find((x) => x.id === intent.edit)
  if (c) return pageEdit(c, null)
  if (intent.copy) return pageEdit({ ...intent.copy, id: '' }, intent.project)
  if (intent.new && pg.form && !pg.form.draft.id) return pageEdit(pg.form.draft, intent.project)
  if (intent.new) return pageEdit(null, intent.project)
}

const homeDir = (dir) => dir.replace(/^(\/home|\/Users)\/[^/]+(?=\/|$)/, '~')
const parentDir = (dir) => dir.replace(/[\\/][^\\/]*$/, '')
const baseName = (dir) => dir.split(/[\\/]/).pop()

function projectsSection(t) {
  const d = t.draft
  const q = pg.pq.toLowerCase()
  const known = [...pg.projects.filter((p) => !p.archived || d.projects.includes(p.id)), ...d.projects.filter((dir) => !pg.projects.some((p) => p.id === dir)).map(projectOf)]
  const dirs = [...new Set(known.map((p) => parentDir(p.id)))]
  const isRoot = (g) => dirs.some((x) => x !== g && x.startsWith(g) && /[\\/]/.test(x[g.length]))
  const left = known.filter((p) => !d.projects.includes(p.id) && (!q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)))
  const groups = [...new Set(left.map((p) => parentDir(p.id)))].sort((a, b) => isRoot(a) - isRoot(b) || baseName(a).localeCompare(baseName(b)))
  const opts = []
  const swap = (focus) => {
    const old = document.querySelector('.projPick')
    if (!old) return
    const top = old.querySelector('.pdrop')?.scrollTop || 0
    const fresh = projectsSection(t)
    pg.swapping = true
    old.replaceWith(fresh)
    pg.swapping = false
    const drop = fresh.querySelector('.pdrop')
    if (drop) drop.scrollTop = top
    if (focus) {
      const i = fresh.querySelector('.combo input')
      i.focus()
      i.setSelectionRange(i.value.length, i.value.length)
    }
  }
  const add = (ids) => { d.projects = [...d.projects, ...ids]; pg.pq = ''; pg.hi = 0; swap(true) }
  const mark = (i) => {
    pg.hi = i
    document.querySelectorAll('.pdrop .opt').forEach((x, k) => x.classList.toggle('hi', k === i))
    document.querySelector('.pdrop .opt.hi')?.scrollIntoView({ block: 'nearest' })
  }
  const option = (p) => {
    const i = opts.push(p) - 1
    return h('button', { className: 'opt' + (i === pg.hi ? ' hi' : ''), onmousedown: (e) => { e.preventDefault(); add([p.id]) }, onmouseenter: () => mark(i) },
      h('span', { className: 'pdot', style: p.color ? `--p: ${p.color}` : null }), h('span', { className: 'oname' }, p.name), h('code', {}, baseName(p.id)))
  }
  const drop = pg.popen && h('div', { className: 'pdrop', onmousedown: (e) => e.preventDefault() }, groups.length ? groups.map((g) => {
    const items = left.filter((p) => parentDir(p.id) === g).sort((a, b) => a.name.localeCompare(b.name))
    return [
      h('div', { className: 'ghd' }, h('b', {}, baseName(g)), h('code', {}, homeDir(g)),
        items.length > 1 && !isRoot(g) && h('button', { className: 'small', onmousedown: (e) => { e.preventDefault(); add(items.map((p) => p.id)) } }, ic('plus', 'tiny'), L('addAll', items.length))),
      items.map(option),
    ]
  }) : h('p', { className: 'meta' }, L('noMatch')))
  pg.hi = Math.min(pg.hi, Math.max(0, opts.length - 1))
  const n = d.projects.length
  return h('div', { className: 'projPick' },
    h('h4', { className: 'cap' }, L('secProjects'), h('small', {}, `${n ? `${n} · ` : ''}${L('projectsHint')}`)),
    h('div', { className: 'oblock picker' },
      n ? h('div', { className: 'chips' }, d.projects.map(projectOf).map((p) => h('span', { className: 'chip' + (p.gone || p.archived ? ' off' : ''), title: p.id },
        h('span', { className: 'pdot', style: p.color ? `--p: ${p.color}` : null }), p.name,
        (p.gone || p.archived) && h('small', {}, p.gone ? L('goneProject') : L('archived')),
        h('button', { className: 'iconBtn', title: L('removeProject', p.name), 'aria-label': L('removeProject', p.name), onclick: () => { d.projects = d.projects.filter((x) => x !== p.id); swap(false) } }, ic('x', 'tiny')))))
        : h('p', { className: 'meta' }, L('noProjectYet')),
      h('div', { className: 'combo' },
        h('input', { type: 'search', className: 'wide', placeholder: L('addProject'), value: pg.pq,
          onfocus: () => { if (!pg.popen) { pg.popen = true; swap(true); document.querySelector('.pdrop')?.scrollIntoView({ block: 'nearest' }) } },
          onblur: () => { if (!pg.swapping) { pg.popen = false; document.querySelector('.pdrop')?.remove() } },
          oninput: (e) => { pg.pq = e.target.value; pg.hi = 0; pg.popen = true; swap(true) },
          onkeydown: (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, Math.min(opts.length - 1, pg.hi + (e.key === 'ArrowDown' ? 1 : -1)))) }
            else if (e.key === 'Enter' && opts[pg.hi]) { e.preventDefault(); add([opts[pg.hi].id]) }
            else if (e.key === 'Escape' && pg.popen) { e.preventDefault(); pg.popen = false; document.querySelector('.pdrop')?.remove() }
            else if (e.key === 'Backspace' && !e.target.value && n) { d.projects = d.projects.slice(0, -1); swap(true) }
          } }),
        drop)))
}

function pageList() {
  const q = pg.q.toLowerCase()
  const list = (pg.conns || []).filter((c) => (!q || `${c.name} ${c.host} ${c.database}`.toLowerCase().includes(q)) && (!pg.pf || (c.projects || []).includes(pg.pf)))
  const via = (c) => c.k8s && c.k8s.resource ? ` · Kubernetes ${c.k8s.context || ''}` : c.ssh && c.ssh.host ? ` · SSH ${c.ssh.host}` : ''
  if (pg.conns && !pg.conns.length) return h('div', { className: 'pageInner' },
    h('div', { className: 'empty' },
      h('div', { className: 'logos' }, ['postgresql', 'mysql', 'mariadb'].map((n) => h('span', { className: 'logo xl' }, brand(n, 28)))),
      h('b', {}, L('emptyTitle')),
      h('span', { className: 'meta' }, L('emptyHint')),
      h('button', { className: 'primary', onclick: () => pageEdit(null) }, ic('plus'), L('add'))))
  return h('div', { className: 'pageInner' },
    h('p', { className: 'meta' }, L('pageHint')),
    h('div', { className: 'bar' },
      h('input', { type: 'search', className: 'wide', placeholder: L('searchConn'), value: pg.q, oninput: (e) => { pg.q = e.target.value; render(); const i = document.querySelector('.pageInner input[type=search]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length) } }),
      h('select', { className: 'auto', onchange: (e) => { pg.pf = e.target.value; render() } },
        h('option', { value: '' }, L('allProjects')), pg.projects.filter((p) => !p.archived).map((p) => h('option', { value: p.id, selected: pg.pf === p.id ? 'selected' : null }, p.name))),
      h('span', { className: 'grow' }),
      h('button', { className: 'primary', onclick: () => pageEdit(null) }, ic('plus'), L('add'))),
    h('div', { className: 'clist' },
      pg.conns && !list.length && h('p', { className: 'meta' }, L('noConn')),
      list.map((c) => h('button', { className: 'crow', style: tone(c) ? `--conn: ${tone(c)}` : null, onclick: () => { pg.from = null; pageEdit(c) } },
        logo(c.type),
        h('span', { className: 'cmain' },
          h('span', { className: 'cname' }, tone(c) && h('span', { className: 'swatch' }), c.name, marks(c)),
          h('span', { className: 'cline' }, KEPT.includes(c.type) ? h('code', {}, `${c.host || 'localhost'}${c.port ? ':' + c.port : ''}/${c.database || ''}`) : L('dropped', TYPES[c.type] || c.type).split('.')[0], via(c))),
        h('span', { className: 'cprojs' }, (c.projects || []).length ? c.projects.map((dir) => { const p = projectOf(dir); return h('span', { className: 'pchip' }, h('span', { className: 'pdot', style: p.color ? `--p: ${p.color}` : null }), p.name) }) : h('span', { className: 'meta' }, L('noProject'))),
        ic('chev', 'dim')))))
}

function renderPage() {
  keepForm()
  const app = document.getElementById('app')
  document.body.classList.add('pageMode')
  if (pg.conns === null) return app.replaceChildren(h('p', { className: 'muted pad' }, L('loading')))
  const f = pg.form
  const top = pg.view === !!f ? document.querySelector('.pageBody')?.scrollTop || 0 : 0
  pg.view = !!f
  app.replaceChildren(h('div', { className: 'pageBody' }, f
    ? h('div', { className: 'pageInner' },
        h('div', { className: 'bar' },
          h('button', { onclick: () => { pg.form = null; pg.from = null; render() } }, ic('back'), L('back')),
          h('span', { className: 'grow' }),
          pg.from && h('span', { className: 'meta' }, L('openedFrom', pg.from))),
        formView(f))
    : pageList()))
  document.querySelector('.pageBody').scrollTop = top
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

const stick = () => document.querySelectorAll('.efoot').forEach((f) => {
  const s = f.closest('.pageBody') || f.closest('.view')
  f.classList.toggle('stuck', s.scrollTop + s.clientHeight < s.scrollHeight - 2)
})
addEventListener('scroll', stick, true)
addEventListener('resize', stick)

function render() {
  if (PAGE) {
    renderPage()
    return stick()
  }
  const app = document.getElementById('app')
  if (state.conns === null) return app.replaceChildren(h('p', { className: 'muted pad' }, L('loading')))
  const scroll = document.querySelector('.tree')?.scrollTop
  const folders = document.querySelector('.folderTree')?.scrollTop
  const focus = document.activeElement
  const keep = focus && focus.closest && focus.closest('.cm-editor') ? focus : null
  app.replaceChildren(sidebar(), main())
  if (scroll) document.querySelector('.tree').scrollTop = scroll
  const tree = document.querySelector('.folderTree')
  if (tree && folders) tree.scrollTop = folders
  const picked = tree?.querySelector('.picked')
  if (picked && state.revealPick) {
    picked.scrollIntoView({ block: 'center' })
    state.revealPick = false
  }
  if (keep && document.contains(keep)) keep.focus()
  stick()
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
  if (msg && msg.type === 'changed' && !PAGE) return send('list')
  if (!msg || (!PAGE && msg.to !== me)) return
  const t = msg.tab ? resultTarget(msg.tab) : null
  switch (msg.type) {
    case 'page':
      pg.conns = msg.connections
      pg.projects = msg.projects || []
      if (msg.form?.draft && (!msg.form.draft.id || pg.conns.some((x) => x.id === msg.form.draft.id))) {
        pageEdit(msg.form.draft, null)
        pg.from = msg.form.from
      }
      if (msg.intent) applyIntent(msg.intent)
      return render()
    case 'intent':
      applyIntent(msg.intent)
      return render()
    case 'list':
      state.conns = msg.connections
      state.others = msg.others || []
      state.tabs = state.tabs.filter((x) => !x.connId || conn(x.connId))
      if (!tab(state.active)) state.active = state.tabs.length ? state.tabs[0].key : null
      keepUi()
      return render()
    case 'opened':
      return
    case 'init': {
      state.others = msg.others || []
      state.conns = msg.connections
      const ui = msg.ui || {}
      state.open = ui.open || {}
      state.masks = ui.masks || {}
      state.order = ui.order || []
      state.exportDir = ui.exportDir || ''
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
    case 'dirs':
      state.home = msg.home
      state.downloads = msg.downloads
      Object.assign(state.dirs, msg.dirs)
      for (const x of state.tabs) if (x.ex && x.ex.browse) for (const p of msg.open || []) x.ex.openDirs.add(p)
      return render()
    case 'exported':
      if (t) {
        t.exporting = false
        t.exported = msg.result
        if (t.panel !== 'export') toast(L('exported', msg.result.rows, msg.result.partial))
      }
      return render()
    case 'values':
      if (t) valuesMenu(t, msg.items)
      return
    case 'databases':
    case 'schemas':
    case 'ssh-hosts':
    case 'ssh-keys':
    case 'kube':
      if (t) picked(t, msg)
      return
    case 'tested':
      if (t) {
        t.busy = false
        t.note = L('connected', msg.server)
      }
      return render()
    case 'saved': {
      if (PAGE) {
        pg.conns = msg.connections
        const c = pg.conns.find((x) => x.id === msg.id)
        pg.form = null
        pg.from = null
        toast(L('savedConn', c ? c.name : ''))
        return render()
      }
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
      if (PAGE) {
        pg.conns = msg.connections
        pg.form = null
        return render()
      }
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
      if (PAGE && msg.for === 'ready') {
        pg.conns = []
        return toast(msg.message)
      }
      if (['sql', 'open-page', 'associate', 'dissociate', 'list'].includes(msg.for)) return toast(msg.message)
      if (msg.for === 'values') {
        if (t) valuesMenu(t, null)
        return
      }
      if (PICKS.includes(msg.for)) {
        if (t) t.picking = null
        document.querySelectorAll('[data-pick].on').forEach((x) => x.classList.remove('on'))
        return toast(L('listFailed', msg.message.split('\n')[0]))
      }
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
