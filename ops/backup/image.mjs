import { readFileSync } from 'node:fs'
const script = (name) =>
  Buffer.from(readFileSync(new URL(name, import.meta.url))).toString('base64')
console.log(`FROM node:26.15.1-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN echo '${script('source.mjs')}' | base64 -d > source.mjs && echo '${script('baseline.mjs')}' | base64 -d > baseline.mjs
HEALTHCHECK --interval=30s --start-period=5m CMD node -e "process.exit(Date.now()-require('fs').statSync('/tmp/verified').mtimeMs<3900000?0:1)"
CMD ["node","baseline.mjs","service","/archive"]`)
