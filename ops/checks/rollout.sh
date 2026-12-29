#!/bin/sh
# Local drill. Disposable network, empty PGDATA and fixture credentials only.
set -eu
prior=${1:?previous revision}
candidate=${2:?candidate revision}
test "$prior" != "$candidate"
id=$(node -p "require('crypto').randomBytes(12).toString('hex')")
network=$(node -p "require('crypto').randomBytes(12).toString('hex')")
folder=$(mktemp -d)
cleanup() {
  docker rm -fv "$id-migrate" "$id-db" "$id-web" "$id-worker" >/dev/null 2>&1 || true
  docker network rm "$network" >/dev/null 2>&1 || true
  docker image rm "$id:$prior" "$id:$candidate" "$id:latest" >/dev/null 2>&1 || true
  rm -rf "$folder"
}
trap cleanup EXIT
for rev in "$prior" "$candidate"; do
  digest=$(node ops/checks/images.mjs digest "$rev")
  mkdir "$folder/$rev"
  git archive "$rev" ops src static worker docs/design/design-tokens.css package.json pnpm-lock.yaml tsconfig.json '*.config.*' migrations > "$folder/context.tar"
  tar -xf "$folder/context.tar" -C "$folder/$rev"
  printf '\nENV KH_IMAGE_REVISION=%s\n' "$rev" >> "$folder/$rev/ops/Dockerfile"
  docker build -q --label "org.opencontainers.image.revision=$rev" --label "art.moonwitch.source=$digest" -f "$folder/$rev/ops/Dockerfile" -t "$id:latest" "$folder/$rev"
  node ops/checks/images.mjs pin "$rev" "$digest" "$id"
done
docker network create --internal "$network"
password=$(node -p "require('crypto').randomBytes(32).toString('hex')")
docker run -d --name "$id-db" --network "$network" --network-alias postgres -e POSTGRES_USER=kh -e POSTGRES_PASSWORD="$password" -e POSTGRES_DB=kh postgres:17-alpine
for i in $(seq 1 40); do
  if docker exec "$id-db" pg_isready -h 127.0.0.1 -U kh -d kh >/dev/null; then break; fi
  sleep 1
done
runtime=$(node -p "require('crypto').randomBytes(32).toString('hex')")
for rev in "$prior" "$candidate" "$candidate"; do
  docker run --name "$id-migrate" --network "$network" -e KH_EXPECTED_REVISION="$rev" -e KH_STAGE=staging -e "DATABASE_URL=postgres://kh:$password@postgres/kh" -e KH_RUNTIME_PASSWORD="$runtime" "$id:$rev" node build/stage.mjs
  if [ "$rev" = "$candidate" ]; then
    KH_MIGRATION_CONTAINER="$id-migrate" node ops/staging-runtime.mjs run "$id" "$network" "$rev" > "$folder/runtime.yaml"
  fi
  docker rm "$id-migrate"
done
# Refuse to start a prior worker under the new revision guard.
if docker run --rm --network none -e KH_EXPECTED_REVISION="$candidate" "$id:$prior" node build/worker.mjs --once >"$folder/mismatch" 2>&1; then exit 1; fi
grep -q 'Image revision does not match' "$folder/mismatch"
for rev in "$candidate" "$prior"; do
  digest=$(node ops/checks/images.mjs digest "$rev")
  for role in web worker; do
    entry=build/index.js
    if test "$role" = worker; then entry=build/worker.mjs; fi
    docker run -d --name "$id-$role" --network "$network" -e KH_EXPECTED_REVISION="$rev" -e KH_STAGE=staging -e "DATABASE_URL=postgres://kh_runtime:$runtime@postgres/kh" -e ORIGIN=https://qa.example.test -e BETTER_AUTH_SECRET="$runtime" -e SMTP_HOST=mailpit -e SMTP_PORT=1025 -e S3_ENDPOINT=http://garage:3900 -e S3_PUBLIC_KEY=test -e S3_PUBLIC_SECRET="$runtime" -e S3_PRIVATE_KEY=test -e S3_PRIVATE_SECRET="$runtime" -e S3_STAGED_KEY=test -e S3_STAGED_SECRET="$runtime" "$id:$rev" node "$entry"
  done
  for i in $(seq 1 30); do
    if docker exec "$id-worker" test -s /tmp/kh-heartbeat; then break; fi
    sleep 1
  done
  docker exec "$id-worker" test -s /tmp/kh-heartbeat
  docker exec "$id-web" node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1))"
  node ops/checks/images.mjs check "$rev" "$digest" "$id" "$id-web" "$id-worker"
  docker stop -t 45 "$id-worker" "$id-web"
  test "$(docker inspect -f '{{.State.ExitCode}}' "$id-worker")" = 0
  docker rm "$id-worker" "$id-web"
done
echo 'Migration, repeat, web, heartbeat, worker shutdown and compatible rollback passed'
