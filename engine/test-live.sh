#!/bin/sh
# Runs the engine's tests against PostgreSQL, MariaDB and MySQL in Docker, TLS on.
set -e
cd "$(dirname "$0")"
pg=$(docker run -d --rm -e POSTGRES_PASSWORD=pw -p 127.0.0.1::5432 postgres:17 \
  -c ssl=on -c ssl_cert_file=/etc/ssl/certs/ssl-cert-snakeoil.pem -c ssl_key_file=/etc/ssl/private/ssl-cert-snakeoil.key)
maria=$(docker run -d --rm -e MARIADB_ROOT_PASSWORD=pw -e MARIADB_DATABASE=shop -p 127.0.0.1::3306 mariadb:11.4)
my=$(docker run -d --rm -e MYSQL_ROOT_PASSWORD=pw -e MYSQL_DATABASE=shop -p 127.0.0.1::3306 mysql:8.4)
trap 'docker rm -f "$pg" "$maria" "$my" >/dev/null' EXIT
SQ_TEST_PG=$(docker port "$pg" 5432 | head -1)
SQ_TEST_MARIADB=$(docker port "$maria" 3306 | head -1)
SQ_TEST_MYSQL=$(docker port "$my" 3306 | head -1)
export SQ_TEST_PG SQ_TEST_MARIADB SQ_TEST_MYSQL
cargo test --locked -- --nocapture "$@"
