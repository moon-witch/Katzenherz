import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { catalogueCoats } from '../src/lib/server/animals/catalogueCoats'
import {
  coatModel,
  coatPolicy,
  suggestCoat,
  reviewedSuggestion,
} from '../src/lib/server/kai/coatVision'
import { estimateCoat } from '../src/lib/server/animals/coat'
import { coats, type Coat } from '../src/lib/coat'
import OpenAI from 'openai'

type Prediction = {
  coat: Coat | 'uncertain'
  local: Coat | 'uncertain'
  usage: { input: number | null; output: number | null }
}
const cats: { id: string; photos: string[] }[] = JSON.parse(
  await readFile('ops/catalogue.json', 'utf8'),
)
if (
  cats.length !== 140 ||
  new Set(cats.map((c) => c.id)).size !== 140 ||
  cats.some((c) => !catalogueCoats[c.id])
)
  throw Error('Expected the complete reviewed set')
const key = process.env.OPENAI_API_KEY
const online = process.argv.includes('--send-public-photos')
if (online && !key) throw Error('Missing API key')
const dir = '.local/coat-benchmark/' + coatModel + '-' + coatPolicy
await mkdir(dir, { recursive: true })
const queue = cats.slice()
async function classify(cat: (typeof cats)[number]): Promise<Prediction> {
  const photos = await Promise.all(
    cat.photos.map(async (path) => {
      if (!path.startsWith('animals/') || path.includes('..')) throw Error('Unexpected image path')
      return sharp('docs/design/assets/website/' + path, { limitInputPixels: 30000000 })
        .rotate()
        .resize({ width: 480, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer()
    }),
  )
  const fingerprint = createHash('sha256').update(Buffer.concat(photos)).digest('hex')
  const file = dir + '/' + fingerprint + '.json'
  const cached = await readFile(file, 'utf8').catch(() => null)
  if (cached) return JSON.parse(cached)
  if (!online) throw Error('No cached response. Use --send-public-photos to send the reviewed set.')
  const usage = { input: null, output: null }
  const coat = await suggestCoat(photos, key!, usage)
  const local = (await estimateCoat(photos[0])) ?? 'uncertain'
  const row: Prediction = { coat, local, usage }
  await writeFile(file, JSON.stringify(row))
  return row
}
let done = 0
const rows = new Map<string, Awaited<ReturnType<typeof classify>>>()
async function worker() {
  for (let cat = queue.shift(); cat; cat = queue.shift()) {
    const row = await classify(cat)
    rows.set(cat.id, row)
    if (++done % 20 === 0) console.log('Processed', done)
  }
}
try {
  await workerFirst()
  if (!process.argv.includes('--probe')) {
    await Promise.all([worker(), worker(), worker()])
    const raw = Object.fromEntries(cats.map((c) => [c.id, rows.get(c.id)!.coat]))
    await writeFile(dir + '/predictions.json', JSON.stringify({ coatPolicy, raw }, null, 2) + '\n')
    for (const field of ['local', 'coat', 'reviewed'] as const) {
      const prediction = (id: string) =>
        field === 'reviewed' ? reviewedSuggestion(rows.get(id)!.coat) : rows.get(id)![field]
      const score = (ids: string[]) => {
        const answered = ids.filter((id) => prediction(id) !== 'uncertain')
        const correct = answered.filter((id) => prediction(id) === catalogueCoats[id])
        return {
          total: ids.length,
          suggested: answered.length,
          correct: correct.length,
          accuracy: correct.length / answered.length,
          coverage: answered.length / ids.length,
        }
      }
      const totals = score([...rows.keys()])
      console.log(field, totals)
      if (field === 'reviewed') {
        const byCoat = Object.fromEntries(
          coats.map((c) => [c, score([...rows.keys()].filter((id) => catalogueCoats[id] === c))]),
        )
        const report = {
          coatModel,
          coatPolicy,
          photos: cats.reduce((n, c) => n + c.photos.length, 0),
          ...totals,
          byCoat,
        }
        console.log(JSON.stringify(report))
        await writeFile(dir + '/results.json', JSON.stringify(report, null, 2))
        if (!(totals.accuracy >= 0.9)) process.exitCode = 1
      }
    }
  }
} catch (e) {
  if (e instanceof OpenAI.APIError) console.error('OpenAI API failed', e.status, e.code, e.type)
  else console.error(e instanceof Error ? e.message : 'Benchmark failed')
  process.exit(1)
}
async function workerFirst() {
  const first = queue.shift()!
  rows.set(first.id, await classify(first))
  done++
  console.log('Response validated for first photo set')
}
