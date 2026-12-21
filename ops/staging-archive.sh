#!/bin/sh
set -eu
# Keep the release context aligned with ops/Dockerfile. Never bundle the worktree.
git archive --format=tar.gz HEAD src static worker ops/fixtures.ts ops/stage.ts \
  docs/design/design-tokens.css package.json pnpm-lock.yaml tsconfig.json \
  '*.config.*' 'migrations/*.sql' migrations/meta/_journal.json
