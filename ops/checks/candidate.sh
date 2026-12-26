#!/bin/sh
# Run in a checkout with local disposable services configured.
set -eu
umask 077
revision=$(git rev-parse HEAD)
guard() {
  test "$(git rev-parse HEAD)" = "$revision"
  git diff --quiet "$revision" -- . ':!docs/design'
  git diff --quiet "$revision" -- docs/design/design-tokens.css docs/design/assets/website
  test -z "$(git ls-files --others --exclude-standard -- src tests ops static worker migrations)"
}
guard
folder=".local/candidate/$revision/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$folder"
echo "$folder"
step() {
  name=$1
  shift
  echo "Running $name"
  "$@" >"$folder/$name.log" 2>&1 || { echo "Failed $name"; exit 1; }
  echo "$name" >>"$folder/passed"
}
sh ops/staging-archive.sh >"$folder/source.tar.gz"
shasum -a 256 "$folder/source.tar.gz" >"$folder/archive.sha256"
shasum -a 256 -c "$folder/archive.sha256"
test "$(gzip -dc "$folder/source.tar.gz" | git get-tar-commit-id)" = "$revision"
step runtime node ops/checks/runtime.mjs
step types pnpm check
step lint pnpm lint
step unit pnpm test
step integrations pnpm integration
step recovery pnpm exec tsx ops/checks/recovery.ts
step build pnpm build
step browsers env KH_RESPONSIVE=1 pnpm e2e
guard
echo "$revision" >"$folder/completed"
echo "Local checks passed. Review LAYOUT diagnostics and confirm matching hosted CI before sign-off."
