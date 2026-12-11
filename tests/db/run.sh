#!/usr/bin/env bash
# Tests db/*.sql on a THROWAWAY local Postgres (never the real one). Usage:
#   createdb giddit_test && tests/db/run.sh "postgresql://localhost/giddit_test"
# Loads a Neon stand-in (Neon Auth tables, Data API roles), runs every db file twice, runs the checks, and confirms
# that Neon's own schemas (neon_auth, auth) were not changed.
set -euo pipefail
db="$1"
here="$(cd "$(dirname "$0")" && pwd)"
q() { psql "$db" -X -q -v ON_ERROR_STOP=1 "$@"; }
q -f "$here/neon-stub.sql"
q -At -f "$here/snapshot.sql" > /tmp/giddit-before.txt
for f in "$here"/../../db/[0-9]*.sql; do PGOPTIONS="-c client_min_messages=warning" q -f "$f"; PGOPTIONS="-c client_min_messages=warning" q -f "$f"; done   # every file is safe to run twice
q -At -o /dev/null -f "$here/giddit.test.sql" 2>&1 | sed -n -e "s/.*NOTICE:  //p" -e "/ERROR/p"
q -At -f "$here/snapshot.sql" > /tmp/giddit-after.txt
if diff -u /tmp/giddit-before.txt /tmp/giddit-after.txt; then echo "Neon Auth's tables were not changed."; else echo "FAIL: Neon's own schemas changed"; exit 1; fi
