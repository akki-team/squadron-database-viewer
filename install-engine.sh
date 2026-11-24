#!/bin/sh
# Dev only: a published extension carries engine/sq-db.jar.
set -e
cd "$(dirname "$0")"
java engine/Build.java
java -jar engine/sq-db.jar --self-test >/dev/null
data="${XDG_CONFIG_HOME:-$HOME/.config}/dev.squadron.desktop/extensions-data/db"
mkdir -p "$data/engine"
cp engine/sq-db.jar "$data/engine/sq-db.jar"
echo "Moteur installé : $data/engine/sq-db.jar"
