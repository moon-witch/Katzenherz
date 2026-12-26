// Render a staging build from the same explicit sections as the local image.
import { readFileSync } from 'node:fs'
import { sourceDigest } from './checks/images.mjs'
const [, , revision, input] = process.argv
const digest = input === '--public' ? sourceDigest(revision) : input
if (!/^[a-f0-9]{40}$/.test(revision) || !/^sha256:[a-f0-9]{64}$/.test(digest))
  throw Error('Expected commit and artifact digest')
const recipe = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8')
function section(name, replacement) {
  const pattern = new RegExp('^# begin ' + name + '\\n[\\s\\S]*?^# end ' + name + '$', 'gm')
  if (recipe.match(pattern)?.length !== 1)
    throw Error('Missing or repeated Dockerfile section ' + name)
  return [pattern, replacement]
}
const source =
  input === '--public'
    ? `RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates
RUN git init /tmp/kh
RUN --mount=type=cache,id=katzenherz-public-git,target=/tmp/kh/.git/objects,sharing=locked cd /tmp/kh && \
git remote add origin https://github.com/moon-witch/Katzenherz.git && \
git fetch --depth=1 --filter=blob:none origin ${revision} && \
test "$(git rev-parse FETCH_HEAD)" = "${revision}" && \
git ls-tree -r --full-tree FETCH_HEAD > /tmp/kh.tree && \
echo "${digest.slice(7)}  /tmp/kh.tree" | sha256sum -c - && \
git sparse-checkout set --no-cone '/*' '!/docs/' '/docs/design/design-tokens.css' && \
git checkout --detach FETCH_HEAD && \
node ops/pack-catalogue.mjs --files > /tmp/photos && \
git sparse-checkout add --no-cone --stdin < /tmp/photos && \
sh ops/staging-archive.sh > /tmp/kh.tar.gz && \
tar -C /app -xzf /tmp/kh.tar.gz`
    : `ARG KH_BUNDLE_LINK
RUN node -e "const url=new URL(Buffer.from(process.env.KH_BUNDLE_LINK,'base64').toString());if(url.protocol!=='https:')throw Error();fetch(url,{redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const b=Buffer.from(await r.arrayBuffer());if(require('node:crypto').createHash('sha256').update(b).digest('hex')!=='${digest.slice(7)}')throw Error();require('node:fs').writeFileSync('/tmp/staging.zip',b)}).catch(()=>{console.error('Release download or checksum failed');process.exitCode=1})"
RUN apt-get update && apt-get install -y --no-install-recommends unzip && unzip /tmp/staging.zip source.tar.gz && tar xzf source.tar.gz`
const sections = [
  // Keep the changing commit or private download link out of dependency layers.
  // BuildKit keys these copies on file contents even when the source stage changes.
  section(
    'inputs',
    `FROM base AS source
${source}
FROM base AS build
COPY --from=source /app/package.json /app/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY --from=source /app/ ./`,
  ),
  section('catalogue', 'RUN node ops/pack-catalogue.mjs'),
  section(
    'default-command',
    `LABEL org.opencontainers.image.revision="${revision}" art.moonwitch.source="${digest}"
ENV KH_IMAGE_REVISION=${revision}
CMD ["node","-e","setInterval(()=>{},60000)"]`,
  ),
]
const output = sections.reduce(
  (text, [pattern, replacement]) => text.replace(pattern, () => replacement),
  recipe,
)
if (
  output.indexOf('RUN node ops/pack-catalogue.mjs') < output.indexOf('RUN pnpm build') ||
  !output.includes('RUN pnpm build') ||
  !output.includes('COPY --from=build /app/migrations')
)
  throw Error('Invalid release stages')
process.stdout.write(output)
