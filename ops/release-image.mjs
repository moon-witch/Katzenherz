// Render a Coolify Dockerfile for a private GitHub Actions staging artifact.
// KH_BUNDLE_LINK is a build-only base64 encoded, short-lived artifact redirect.
import { readFileSync } from 'node:fs'
const [, , revision, digest] = process.argv
if (!/^[a-f0-9]{40}$/.test(revision) || !/^sha256:[a-f0-9]{64}$/.test(digest))
  throw Error('Expected commit and artifact digest')
const recipe = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8')
const source = `ARG KH_BUNDLE_LINK
RUN node -e "const url=new URL(Buffer.from(process.env.KH_BUNDLE_LINK,'base64').toString());if(url.protocol!=='https:')throw Error();fetch(url,{redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const b=Buffer.from(await r.arrayBuffer());if(require('node:crypto').createHash('sha256').update(b).digest('hex')!=='${digest.slice(7)}')throw Error();require('node:fs').writeFileSync('/tmp/staging.zip',b)}).catch(()=>{console.error('Release download or checksum failed');process.exitCode=1})"
RUN apt-get update && apt-get install -y --no-install-recommends unzip && unzip /tmp/staging.zip source.tar.gz && tar xzf source.tar.gz
RUN pnpm install --frozen-lockfile
`
const build =
  recipe.slice(0, recipe.indexOf('COPY package')) +
  source +
  recipe.slice(recipe.indexOf('RUN pnpm build'))
// The build resource has no database access or public route. The runtime
// service selects the web, worker or migration command on this same image.
process.stdout.write(
  build
    .replace('RUN pnpm build &&', 'RUN pnpm build && node ops/pack-catalogue.mjs &&')
    .replace('COPY package.json ./', 'COPY --from=build /app/package.json ./')
    .replaceAll('COPY migrations/', 'COPY --from=build /app/migrations/')
    .replace(
      'CMD ["node","build/index.js"]',
      `LABEL org.opencontainers.image.revision="${revision}"
ENV KH_IMAGE_REVISION=${revision}
CMD ["node","-e","setInterval(()=>{},60000)"]`,
    ),
)
