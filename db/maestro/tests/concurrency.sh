#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for kind in agent environment work; do
 case "$kind" in
 agent) a="'a','x','dev'"; b="'b','x','rec'";;
 environment) a="'a','x','dev'"; b="'b','y','dev'";;
 work) a="'a','x','dev'"; b="'a','y','rec'";;
 esac
 psql -X -v ON_ERROR_STOP=1 -c 'TRUNCATE maestro.resource_lease,maestro.execution_state'
 psql -X -At -v ON_ERROR_STOP=1 -c "SELECT maestro.acquire_registered_lease($a,10000)" >"$tmp/a" &
 pa=$!
 psql -X -At -v ON_ERROR_STOP=1 -c "SELECT maestro.acquire_registered_lease($b,10000)" >"$tmp/b" &
 pb=$!
 wait "$pa"; wait "$pb"
 test "$(cat "$tmp/a" "$tmp/b" | grep -c '^[0-9][0-9]*$')" = 1
 test "$(psql -X -At -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM maestro.resource_lease')" = 1
 test "$(psql -X -At -v ON_ERROR_STOP=1 -c \"SELECT count(*) FROM maestro.execution_state e JOIN maestro.resource_lease l USING(token,work_id) WHERE e.state='RESERVED' AND e.revision=0\")" = 1
 test "$(psql -X -At -v ON_ERROR_STOP=1 -c 'SELECT count(*) FROM maestro.execution_state')" = 1
done
psql -X -v ON_ERROR_STOP=1 -c 'TRUNCATE maestro.resource_lease,maestro.execution_state'
