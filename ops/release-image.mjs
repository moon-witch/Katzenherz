// Render a staging build from the same explicit sections as the local image.
import { readFileSync } from 'node:fs'
const [, , revision, digest] = process.argv
if (!/^[a-f0-9]{40}$/.test(revision) || !/^sha256:[a-f0-9]{64}$/.test(digest))
  throw Error('Expected commit and artifact digest')
const recipe = readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8')
function section(name, replacement) {
  const pattern = new RegExp('^# begin ' + name + '\\n[\\s\\S]*?^# end ' + name + '$', 'gm')
  if (recipe.match(pattern)?.length !== 1)
    throw Error('Missing or repeated Dockerfile section ' + name)
  return [pattern, replacement]
}
const source = `ARG KH_BUNDLE_LINK
RUN node -e "const url=new URL(Buffer.from(process.env.KH_BUNDLE_LINK,'base64').toString());if(url.protocol!=='https:')throw Error();fetch(url,{redirect:'error'}).then(async r=>{if(!r.ok)throw Error();const b=Buffer.from(await r.arrayBuffer());if(require('node:crypto').createHash('sha256').update(b).digest('hex')!=='${digest.slice(7)}')throw Error();require('node:fs').writeFileSync('/tmp/staging.zip',b)}).catch(()=>{console.error('Release download or checksum failed');process.exitCode=1})"
RUN apt-get update && apt-get install -y --no-install-recommends unzip && unzip /tmp/staging.zip source.tar.gz && tar xzf source.tar.gz
RUN pnpm install --frozen-lockfile`
const sections = [
  section('inputs', source),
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
