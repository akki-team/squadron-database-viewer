## 0.12.1 · 2026-12-10

- Un nouveau logo : une pile de disques sarcelle, plus facile à distinguer des logos bleus de Jira, Azure et Bitbucket.

## 0.12.0 · 2026-12-09

- Exporter… ouvre une carte sous son bouton : choisissez le format, puis le dossier dans l’arborescence de votre dossier personnel, sans taper de chemin. La carte montre ensuite le fichier écrit, avec un bouton pour copier son chemin.
- Le dossier d’export choisi revient à chaque export dans le projet, jusqu’au retour à Téléchargements.

## 0.11.0 · 2026-12-08

- Le bouton Bases de données n’apparaît que dans les projets qui ont une connexion, nouveaux projets compris, sans rien masquer à la main : liez une connexion à un projet dans Extensions › Bases de données pour y faire apparaître le bouton.

## 0.10.0 · 2026-12-07

- Les tables et les requêtes répondent aussitôt après la première : sous Linux et macOS, chaque connexion garde sa session et son tunnel SSH ou Kubernetes ouverts 5 minutes, toujours en lecture seule quand elle doit l’être, et se reconnecte d’elle-même si elle a été coupée.

## 0.9.1 · 2026-12-07

- Dans le formulaire de connexion, Supprimer, Dupliquer, Tester la connexion et Enregistrer restent en bas de la page pendant le défilement, avec le résultat du test à côté.

## 0.9.0 · 2026-12-07

- Pendant le chargement d’une table, sa grille affiche des lignes fantômes au lieu du texte Chargement…, avec les noms des colonnes quand ils sont déjà connus.

## 0.8.2 · 2026-12-07

- Dans le formulaire de connexion, le port, le port SSH et le délai se saisissent au clavier, en plus de − et +.

## 0.8.1 · 2026-12-07

- Une connexion en cours de saisie dans Extensions › Bases de données est gardée : fermer la page et revenir, ou Nouvelle connexion depuis un projet, rend le formulaire tel que vous l’avez laissé, sans le mot de passe.

## 0.8.0 · 2026-12-07

- Dans le formulaire de connexion, Projets passe en bas : les projets choisis en étiquettes, un champ qui trouve un projet à la frappe, la liste groupée par dossier avec un bouton Tout ajouter par groupe.
- Sans aucune connexion, Extensions › Bases de données affiche les logos PostgreSQL, MySQL et MariaDB et un seul bouton Nouvelle connexion, sans la recherche ni le filtre par projet.

## 0.7.0 · 2026-12-07

- Les connexions appartiennent à Squadron et non plus à un projet : Extensions › Bases de données, dans l’en-tête, les liste toutes, avec les projets de chacune, et contient le formulaire de connexion.
- Dans un projet, + y associe une connexion existante ou ouvre cette page sur une nouvelle, déjà associée au projet ; ⋯ la modifie là-bas ou la retire du projet.
- Les connexions enregistrées dans chaque projet passent d’elles-mêmes sur cette page, associées aux mêmes projets.
- Demande Squadron 0.81.0.

## 0.6.0 · 2026-12-04

- Nouvelle apparence, dans le style de Squadron : un arbre avec les logos PostgreSQL et MySQL/MariaDB, un cadenas pour les connexions en lecture seule et une pastille PROD, un accueil avec une carte par connexion, des onglets teintés par leur connexion.
- Les connexions se réordonnent en les glissant dans l’arbre ou sur l’accueil, ou avec Monter / Descendre.
- Le formulaire de connexion est rangé en sections (moteur, identité, serveur, accès réseau, chiffrement et délais), avec des interrupteurs à la place des cases à cocher.
- Les bases, les schémas, les hôtes et clés SSH, et les contextes, namespaces, ressources et ports Kubernetes se choisissent dans des listes lues sur le serveur ou sur ce poste. Le chiffrement et le délai ne se tapent plus.
- Dans une table, « Filtre » ajoute une condition à partir d’une colonne et de l’une de ses valeurs ; les lignes WHERE et ORDER BY restent comme avant. Le pied de la table passe de la grille à la valeur ou à la vue fiche.
- Les connexions enregistrées marchent comme avant : leurs paramètres deviennent les nouveaux champs (chiffrement, délai, schéma).
- Celles en MySQL/MariaDB sans chiffrement restent sans chiffrement et le délai reste de 15 s ; un paramètre sans champ s’affiche dans le formulaire et peut être retiré.
- Le tableau de bord ne s’actualise plus tout seul tant que vous ne choisissez pas d’intervalle.

## 0.5.0 · 2026-12-04

- Java n’est plus nécessaire : un moteur natif, compilé par le registre pour Linux, macOS et Windows, parle aux bases. Les mots de passe enregistrés restent valables.
- SQLite, SQL Server et Oracle ne sont plus pris en charge : une connexion de ces types le signale et ne peut plus qu’être supprimée.
- Paramètres de connexion : `sslmode`, `connectTimeout`, `currentSchema` et `ApplicationName` pour PostgreSQL, `sslMode`, `useSsl`, `trustServerCertificate` et `connectTimeout` pour MySQL/MariaDB ; tout autre est refusé avec la liste.
- Demande Squadron 0.80.0.

## 0.4.0 · 2026-11-24

- SQL Server et Oracle, avec leur pilote JDBC téléchargé à la première utilisation ; leurs lectures tournent dans une transaction toujours annulée.
- Des paramètres `:nom` dans les requêtes : leurs valeurs sont demandées avant l’exécution et gardées par connexion.
- Un tableau de bord du serveur par connexion : sessions, requêtes en cours, verrous, cache, taille et débits par seconde, actualisés toutes les quelques secondes.
- Des dumps complets avec pg_dump ou mysqldump, celui du poste ou l’image Docker officielle de la version du serveur ; SQLite est copié avec VACUUM INTO.
- La comparaison de schémas, avec le script qui rend l’autre schéma identique (les suppressions restent en commentaire).
- Le transfert de tables entre deux bases, même de moteurs différents, en créant les tables absentes.
- Un générateur de données : des lignes vraisemblables selon le nom et le type des colonnes, les clés étrangères prises parmi les lignes existantes.
- Un éditeur visuel de requêtes : tables jointes par leurs clés étrangères, colonnes, agrégats, conditions et tri.
- Les images stockées en binaire s’affichent dans le panneau Valeur, et un résultat de console tiré d’une seule table se modifie sur place.
- Les colonnes sensibles sont masquées : mots de passe, jetons, secrets, clés, IBAN et numéros de carte d’après leur nom, et n’importe quelle colonne depuis son menu clic droit, retenu par connexion.
- L’actualisation automatique d’une table ou d’un résultat de console, de 5 à 60 secondes, toujours en lecture seule ; elle attend pendant une saisie, une sélection de lignes ou des modifications en attente, et ne relance jamais une requête sur la production.

## 0.3.0 · 2026-11-24

- Connexion par Kubernetes : l’extension lance `kubectl port-forward` vers un service ou un pod à chaque requête, avec votre propre configuration.
- Une barre de filtres sur les tables : WHERE et ORDER BY avec complétion des colonnes, lignes par page, première et dernière page, et Filtrer sur une cellule (=, <>, LIKE, IS NULL) ajouté au filtre en cours.
- La base vérifie les requêtes de la console sans les exécuter : erreurs de syntaxe et noms inconnus soulignés, pendant la frappe ou avec Vérifier.
- Les vues matérialisées se rafraîchissent depuis l’arbre, l’export marche sur les vues, et le DDL des tables partitionnées, des partitions et des vues matérialisées est complet.
- Des réglages dans Squadron : couleurs des connexions, complétion, vérification des requêtes et lignes par page.
- Les erreurs du moteur et de la base suivent la langue du système, anglais ou français.

## 0.2.0 · 2026-11-24

- Un véritable éditeur SQL : couleurs, complétion des tables et des colonnes, recherche, Maj+Alt+F pour formater, plusieurs consoles par connexion.
- Exécutez la requête sous le curseur (Ctrl+Entrée) ou tout le script (Ctrl+Maj+Entrée), dans une transaction si vous le souhaitez, avec un onglet Sortie et un onglet par résultat.
- Le plan d’une requête, et des requêtes toutes prêtes : sessions actives, verrous, tailles des tables, index inutilisés, paramètres du serveur.
- Tables : triez d’un clic sur une colonne, filtrez par un WHERE, comptez les lignes, suivez une clé étrangère jusqu’à la ligne visée.
- Modifiez les lignes sur place : une cellule, NULL, ajout, duplication ou suppression, puis validez le tout dans une transaction après avoir vu le SQL.
- Copiez des lignes en TSV, CSV, JSON, Markdown ou SQL INSERT ; exportez un résultat ou une table entière dans un fichier, sans la limite de 1 000 lignes.
- Importez un CSV dans une table, tout ou rien.
- Un volet Valeur (JSON mis en forme) et une vue fiche, une ligne à la fois.
- La structure avec les clés étrangères dans les deux sens, et le DDL des tables, vues, fonctions et procédures.
- Un diagramme de chaque schéma, qui se copie en Mermaid.
- Une couleur par connexion, sur ses onglets, dans l’arbre et derrière ses consoles ; la production prend le rouge quand vous la cochez.
- Une option Lecture seule par connexion.
- Clic droit sur une table pour générer SELECT, INSERT, UPDATE, DELETE, ALTER ou DROP dans la console.

## 0.1.0 · 2026-11-20

- Première version : les bases de données de chaque projet dans un panneau à côté de vos agents, PostgreSQL, MySQL, MariaDB et SQLite.
- Connexions par tunnel SSH, avec votre `ssh`, sa configuration, vos clés et votre agent.
- Un double-clic sur une table montre son contenu, page par page, et sa structure : colonnes, clés, index et clés étrangères.
- Une console SQL par connexion : la requête sous le curseur avec Ctrl+Entrée, et son historique.
- Une connexion de production demande avant chaque requête, lit en lecture seule, et veut son nom tapé avant une écriture.
- Les mots de passe restent dans un fichier lisible par vous seul, au format `.pgpass`.
