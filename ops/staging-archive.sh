#!/bin/sh
set -eu
# Keep the release context aligned with ops/Dockerfile. Never bundle the worktree.
set -f
files=$(node ops/pack-catalogue.mjs --files)
git archive --format=tar.gz HEAD 'ops/backup/*.mjs' ops/checks/migration-history.ts ops/regional.json ops/catalogue.json ops/pack-catalogue.mjs $files src static worker ops/fixtures.ts ops/stage.ts ops/production/migrate.ts \
  docs/design/design-tokens.css package.json pnpm-lock.yaml tsconfig.json \
  '*.config.*' 'migrations/*.sql' migrations/meta/_journal.json
