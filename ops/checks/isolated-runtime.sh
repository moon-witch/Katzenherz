#!/bin/sh
# No published ports, external network, persistent data or inherited application environment.
set -eu
image=${1:?local test image}
prior=${3:-}
prefix=kh-drill-$(node -p "crypto.randomUUID()")
owner=$(node -p "crypto.randomBytes(32).toString('hex')")
runtime=$(node -p "crypto.randomBytes(32).toString('hex')")
rev=$(node -p "crypto.randomBytes(20).toString('hex')")
cleanup() {
 docker rm -fv "$prefix-web" "$prefix-worker" "$prefix-db" >/dev/null 2>&1 || true
 docker image rm "$prefix:check" >/dev/null 2>&1 || true
 docker network rm "$prefix" >/dev/null 2>&1 || true
}
trap cleanup EXIT
docker network create --internal "$prefix" >/dev/null
docker run -d --name "$prefix-db" --network "$prefix" --network-alias postgres -e POSTGRES_USER=kh -e POSTGRES_DB=kh -e POSTGRES_PASSWORD="$owner" postgres:17-alpine >/dev/null
for i in $(seq 1 40); do
 if docker exec "$prefix-db" pg_isready -h 127.0.0.1 -U kh -d kh >/dev/null; then break; fi
 sleep 1
done
query(){ docker exec "$prefix-db" psql -U kh -d kh -Atqc "$1"; }
digest=sha256:$(node -p "crypto.randomBytes(32).toString('hex')")
docker build -q -t "$prefix:check" - <<EOF >/dev/null
FROM $image
LABEL org.opencontainers.image.revision="$rev" art.moonwitch.source="$digest"
ENV KH_IMAGE_REVISION=$rev
EOF
candidate=$(docker image inspect "$prefix:check" --format '{{.Id}}')
if [ "${2:-}" = upgrade ];then
 docker run --rm --network "$prefix" -e "DATABASE_URL=postgres://kh:$owner@postgres/kh" "$image" node --input-type=module -e "
 import {drizzle} from 'drizzle-orm/postgres-js'
 import {migrate} from 'drizzle-orm/postgres-js/migrator'
 import fs from 'node:fs'
 fs.cpSync('migrations','/tmp/migrations',{recursive:true})
 const file='/tmp/migrations/meta/_journal.json',journal=JSON.parse(fs.readFileSync(file))
 journal.entries.pop()
 fs.writeFileSync(file,JSON.stringify(journal))
 const db=drizzle(process.env.DATABASE_URL)
 await migrate(db,{migrationsFolder:'/tmp/migrations'})
 await db.\$client.end()"
fi
job(){
 OWNER="$owner" RUNTIME="$runtime" node --input-type=module - "$candidate" "$rev" "$digest" "$prefix" <<'JS'
import {migrateOnce} from './ops/production/migrate.mjs'
import {readFileSync} from 'node:fs'
const [image,revision,digest,network]=process.argv.slice(2)
const count=JSON.parse(readFileSync('migrations/meta/_journal.json')).entries.length
console.log(migrateOnce({image,revision,digest,network,owner:process.env.OWNER,runtime:process.env.RUNTIME,count}))
JS
}
job
job
test "$(query "select has_table_privilege('kh_runtime','payment_bindings','INSERT,UPDATE,DELETE')")" = f
query 'alter role kh_runtime createdb'
if job >/dev/null 2>&1;then echo 'Unsafe role accepted';exit 1;fi
query 'alter role kh_runtime nocreatedb'
if test -n "${3:-}";then
 # An older image predating production rehearsal mode may only run in a sealed synthetic staging network.
 for entry in build/worker.mjs build/index.js;do
   set -- --rm --network "$prefix" -e KH_STAGE=staging -e KH_EXPECTED_REVISION="$rev" -e KH_IMAGE_REVISION="$rev" -e "DATABASE_URL=postgres://kh_runtime:$runtime@postgres/kh" -e ORIGIN=https://qa.example.test -e BETTER_AUTH_SECRET="$runtime" -e SMTP_HOST=mailpit -e SMTP_PORT=1025 -e S3_ENDPOINT=http://garage:3900 -e S3_PUBLIC_KEY=test -e S3_PUBLIC_SECRET="$runtime" -e S3_PRIVATE_KEY=test -e S3_PRIVATE_SECRET="$runtime" -e S3_STAGED_KEY=test -e S3_STAGED_SECRET="$runtime"
   if test "$entry" = build/worker.mjs;then
    docker run "$@" "$prior" node "$entry" --once
   else
    docker run -d --name "$prefix-web" "$@" "$prior" node "$entry" >/dev/null
    sleep 3
    docker exec "$prefix-web" node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1))"
    docker rm -f "$prefix-web" >/dev/null
   fi
 done
 echo 'Prior web and worker accepted the upgraded schema'
fi
query "insert into jobs(operation,kind) values ('notice:drill','notice'),('invite:drill','invite'),('statement:drill','statement')"
for role in worker web; do
 entry=build/index.js
 if test "$role" = worker;then entry=build/worker.mjs;fi
 docker run -d --name "$prefix-$role" --network "$prefix" --tmpfs /media/objects:uid=1000,gid=1000,mode=0700 \
 -e KH_STAGE=production -e KH_MAIL_APPROVED=rehearsal -e KH_PAUSED_CHECKOUTS=all -e KH_IMAGE_REVISION="$rev" -e KH_EXPECTED_REVISION="$rev" \
 -e "DATABASE_URL=postgres://kh_runtime:$runtime@postgres/kh" -e ORIGIN=https://www.katzenherz.ch -e BETTER_AUTH_SECRET="$runtime" \
 -e S3_ENDPOINT=https://example.invalid -e S3_PUBLIC_KEY=test -e S3_PUBLIC_SECRET="$runtime" -e S3_PRIVATE_KEY=test -e S3_PRIVATE_SECRET="$runtime" -e S3_STAGED_KEY=test -e S3_STAGED_SECRET="$runtime" "$image" node "$entry" >/dev/null
done
for i in $(seq 1 30);do
 if docker exec "$prefix-worker" test -s /tmp/kh-heartbeat;then break;fi
 sleep 1
done
docker exec "$prefix-worker" test -s /tmp/kh-heartbeat
docker exec "$prefix-web" node --input-type=module -e "
for(const [path,status] of [['/healthz',200],['/api/auth/sign-in/email-otp',503],['/de/admin/uebernahme',503],['/de/kontakt',503],['/de/spenden',503]]){
const r=await fetch('http://127.0.0.1:3000'+path,{method:status===200?'GET':'POST',headers:{origin:'https://www.katzenherz.ch'}})
if(r.status!==status)throw Error(path+' '+r.status)
}"
docker stop -t 10 "$prefix-worker" >/dev/null
test "$(docker inspect -f '{{.State.ExitCode}}' "$prefix-worker")" = 0
test "$(query "select count(*) from jobs where operation like '%:drill' and done is null and attempts=0 and lease is null")" = 3
echo 'Health, blocked requests, untouched mail queue and worker shutdown passed'
