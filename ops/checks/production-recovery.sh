#!/bin/sh
set -eu
# Isolated Compose project. Never attach production volumes.
project=kh-recovery-$(node -p 'crypto.randomUUID()')
export KH_DB_PASSWORD=$(node -p 'crypto.randomUUID()')
stack() { docker compose -p "$project" -f ops/production/database.yaml --profile live "$@"; }
trap 'stack down -v' EXIT
stack up -d
pg() { stack exec -T postgres psql -v ON_ERROR_STOP=1 -At -U kh -d kh "$@"; }
for attempt in $(seq 1 60); do
  if stack logs base-backup | grep -q 'Verified base'; then break; fi
  sleep 1
done
stack logs base-backup | grep 'Verified base'
pg -c 'create table recovery_probe(value int); insert into recovery_probe values (42);'
segment=$(pg -c 'select pg_walfile_name(pg_current_wal_lsn())')
pg -c 'select pg_switch_wal()'
for attempt in $(seq 1 30); do
  if stack exec -T postgres test -s "/vault/wal/$segment"; then break; fi
  sleep 1
done
stack exec -T postgres test -s "/vault/wal/$segment"
docker run --rm --network none -v "${project}_database-history:/vault:ro" --user postgres postgres:17-alpine sh -ec '
  mkdir -m700 /tmp/replay
  cp -a /vault/base/*Z/. /tmp/replay/
  pg_verifybackup /tmp/replay
  echo "restore_command = '\''cp /vault/wal/%f %p'\''" >> /tmp/replay/postgresql.auto.conf
  touch /tmp/replay/recovery.signal
  pg_ctl -D /tmp/replay -o "-k /tmp -c archive_mode=off" -w start
  test "$(psql -h /tmp -U kh -d kh -Atc "select value from recovery_probe")" = 42
  pg_ctl -D /tmp/replay -m fast stop
  echo "Recovered post-backup commit from archived WAL"
'
