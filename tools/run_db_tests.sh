#!/usr/bin/env bash
# Sobe um Postgres temporário, aplica as migrations e roda os testes do banco.
# Uso: tools/run_db_tests.sh   (precisa de Postgres 14+ instalado; roda como o usuário "postgres" se for root)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
DIR="$(mktemp -d /var/tmp/mmdb.XXXXXX)"; PORT="${PGPORT:-54329}"
RUN=""; if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; RUN="runuser -u postgres --"; fi
cleanup(){ $RUN "$PGBIN/pg_ctl" -D "$DIR/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
$RUN "$PGBIN/initdb" -D "$DIR/data" -A trust -U postgres >/dev/null
$RUN "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" -w start >/dev/null
P="psql -h $DIR -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$P -d postgres -c "create database t" >/dev/null
for f in "$ROOT/supabase/tests/00_shim.sql" "$ROOT"/supabase/migrations/*.sql; do $P -d t -f "$f" >/dev/null; done
for f in "$ROOT"/supabase/tests/[1-9]*.sql; do echo "== $(basename "$f")"; $P -d t -f "$f"; done
echo "TODOS OS TESTES DO BANCO PASSARAM"
