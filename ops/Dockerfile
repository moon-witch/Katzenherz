FROM node:22.21.1-bookworm-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.34.10
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY *.config.* tsconfig.json ./
COPY src src
COPY static static
COPY worker worker
COPY ops/stage.ts ops/fixtures.ts ops/
COPY docs/design/design-tokens.css docs/design/design-tokens.css
RUN pnpm build && CI=true pnpm prune --prod && node build/prepare.mjs --check-runtime
FROM node:22.21.1-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/build build
COPY --from=build /app/node_modules node_modules
COPY package.json ./
COPY migrations/*.sql migrations/
COPY migrations/meta/_journal.json migrations/meta/
ENV BODY_SIZE_LIMIT=17M
USER node
CMD ["node","build/index.js"]
