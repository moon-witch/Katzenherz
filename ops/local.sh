#!/bin/sh
set -eu
docker compose up -d --wait
garage() { docker compose exec -T -e RUST_LOG=error garage /garage "$@"; }
status=$(garage status)
if echo "$status" | grep -q 'NO ROLE ASSIGNED'; then
 garage layout assign -z dev -c 1G "$(echo "$status" | awk '/NO ROLE ASSIGNED/{print $1}')"
 garage layout apply --version 1
fi
for bucket in kh-staged kh-private kh-public; do
 garage bucket info "$bucket" >/dev/null 2>&1 || garage bucket create "$bucket"
done

# Limit each application client to its own bucket.
for scope in staged private public; do
 case "$scope" in
 staged) digit=1 ;;
 private) digit=2 ;;
 public) digit=3 ;;
 esac
 id=$(printf "GK%024d" "$digit")
 secret=$(printf "%064d" "$digit")
 garage key info "$id" >/dev/null 2>&1 || garage key import --yes -n "kh-$scope" "$id" "$secret"
 garage bucket allow --read --write --key "$id" "kh-$scope"
done

pnpm exec tsx ops/local/upload-cors.ts
