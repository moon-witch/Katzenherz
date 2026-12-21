#!/bin/sh
set -eu
pg() { docker compose exec -T postgres "$@"; }
target="restore_$(date +%s)_$$"
dump=$(mktemp)
trap 'unlink "$dump"' EXIT
pg pg_dump -U kh -Fc kh > "$dump"
pg createdb -U kh "$target"
pg pg_restore -U kh --exit-on-error -d "$target" < "$dump"
counts() { pg psql -U kh -d "$1" -Atc 'select count(*) from profiles'; }
test "$(counts kh)" = "$(counts "$target")"
echo "Verified $(counts "$target") profiles in isolated $target"
pg dropdb -U kh "$target"
