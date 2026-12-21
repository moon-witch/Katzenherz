#!/bin/sh
set -eu
docker compose up -d --wait
garage() { docker compose exec -T -e RUST_LOG=error garage /garage "$@"; }
status=$(garage status)
if echo "$status" | grep -q 'NO ROLE ASSIGNED'; then
 garage layout assign -z dev -c 1G "$(echo "$status" | awk '/NO ROLE ASSIGNED/{print $1}')"
 garage layout apply --version 1
fi
key=GK000000000000000000000000
garage key info "$key" >/dev/null 2>&1 || garage key import --yes -n local "$key" bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
for bucket in kh-staged kh-private kh-public; do
 garage bucket info "$bucket" >/dev/null 2>&1 || garage bucket create "$bucket"
 garage bucket allow --read --write --key "$key" "$bucket"
done
