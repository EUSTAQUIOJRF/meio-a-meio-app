#!/usr/bin/env bash
# Junta as migrations em supabase/apply_all.sql (para colar no SQL Editor).
cd "$(dirname "$0")/.." && (echo "-- Tudo em um arquivo, para colar no SQL Editor do Supabase (projeto de desenvolvimento)."; echo "-- Gerado por tools/build_apply_all.sh a partir de supabase/migrations/. Não edite à mão."; for f in supabase/migrations/*.sql; do echo; echo "-- ===== $(basename "$f") ====="; cat "$f"; done) > supabase/apply_all.sql
