FROM node:26.15.1-bookworm-slim AS base
WORKDIR /app
RUN npm install -g pnpm@10.34.10
# begin inputs
FROM base AS build
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY *.config.* tsconfig.json ./
COPY src src
COPY static static
COPY worker worker
COPY ops/checks/migration-history.ts ops/checks/
COPY ops/backup/*.mjs ops/backup/
COPY ops/pack-catalogue.mjs ops/
COPY ops/production/migrate.ts ops/production/
COPY ops/stage.ts ops/fixtures.ts ops/
COPY docs/design/design-tokens.css docs/design/design-tokens.css
COPY migrations/*.sql migrations/
COPY migrations/meta/_journal.json migrations/meta/
# end inputs
RUN pnpm build
# begin catalogue
# end catalogue
RUN CI=true pnpm prune --prod && node build/prepare.mjs --check-runtime
FROM node:26.15.1-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/build build
COPY --from=build /app/ops/backup ops/backup
COPY --from=build /app/ops/pack-catalogue.mjs ops/
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/migrations migrations
ENV BODY_SIZE_LIMIT=17M
USER node
# begin default-command
CMD ["node","build/index.js"]
# end default-command
