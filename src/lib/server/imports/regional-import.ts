import { readFile } from 'node:fs/promises'
import type postgres from 'postgres'
import { z } from 'zod'
import type { storage } from '../media/storage'
import { article } from '../../editorial/story'
import { association, sections, type Section } from '../../association'

const pages: Record<Section, string[]> = {
  verein: [
    'Drei Frauen, ein Herz',
    'Pascale verbindet von der Schweiz aus Menschen, die helfen möchten, mit Piroska auf Kreta und Dora bei Athen.',
    'KatzenHerz in der Schweiz',
    'Seit über sechs Jahren setzen wir uns für Katzen in Griechenland ein. Angefangen hat alles mit den Strassenkatzen von Chania. Seit 2024 unterstützen wir auch Dora im Raum Athen.\n\nVon der Schweiz aus organisiert Pascale Patenschaften und Spendenaktionen, bezahlt Futter und Tierarztrechnungen und hält Kontakt zu den Menschen, die uns unterstützen. Mit dem Online-Flohmarkt sammelt sie zusätzlich Geld für die Katzen. Auf Facebook und Instagram berichtet sie vom Alltag vor Ort.',
  ],
  arbeit: [
    'Unsere Arbeit',
    'In Chania und im Raum Athen bringen wir Futter zu den Kolonien, lassen Katzen kastrieren und kümmern uns um kranke und verletzte Tiere.',
    'Was passiert nach der Futtertour?',
    'Piroska versorgt in Chania täglich rund 200 Katzen. Wenn eine Katze nicht frisst oder sich anders verhält, bringt sie sie zum Tierarzt. Kitten und Tiere, die intensive Pflege brauchen, nimmt sie vorübergehend bei sich auf.\n\nIn Peristeri hat Dora eine Wohnung für ihre Schützlinge gemietet. Dort leben rund 50 Katzen, viele mit chronischen Krankheiten. Vor und nach ihrer Schicht gibt Dora Medikamente und versorgt die Tiere. Draussen warten etwa 60 weitere Katzen auf sie.',
  ],
  helfen: [
    'So kannst du helfen',
    'Mit deiner Hilfe füllen wir Näpfchen, bezahlen Tierarztbesuche und ermöglichen Kastrationen. Auch kleine Beiträge helfen.',
    'Was bewirkt deine Unterstützung?',
    'Futter wird jeden Tag gebraucht. Eine Patenschaft hilft uns, die regelmässigen Einkäufe zu planen. Bei Verletzungen oder einer Operation können wir mit Spenden rasch helfen. Auch der Online-Flohmarkt von KatzenHerz trägt dazu bei, die Versorgung zu finanzieren.',
  ],
  aktuelles: [
    'Aus dem Katzenalltag',
    'Geschichten von Piroska auf Kreta, Dora in Peristeri und Despina in Elefsina. Archivberichte schildern die Situation zum Zeitpunkt des ursprünglichen Beitrags.',
  ],
  kontakt: [
    'Schreib uns',
    'Pascale betreut von der Schweiz aus Patenschaften und Spendenaktionen und beantwortet eure Fragen zur Arbeit in Griechenland.',
  ],
}
const record = z.object({
  entry: z.uuid(),
  source: z.string().regex(/^https:\/\/www\.katzenherz\.ch\/(kreta|elefsiaathen)#[\w-]+$/),
  photo: z
    .string()
    .regex(/^locations\/(chania|peristeri)\/[\w-]+\.(jpg|jpeg|png|webp)$/i)
    .nullable(),
  appeal: z.boolean(),
  title: z.string(),
  location: z.string(),
  story: z.string(),
  alt: z.string(),
})
export async function importRegional(
  sql: postgres.Sql,
  media: ReturnType<typeof storage>,
  publish: boolean,
) {
  const root = 'build/catalogue/'
  const rows = z
    .array(record)
    .length(188)
    .parse(JSON.parse(await readFile(root + 'regional.json', 'utf8')))
  if (
    new Set(rows.map((r) => r.entry)).size !== rows.length ||
    new Set(rows.map((r) => r.source)).size !== rows.length
  )
    throw Error('Duplicate source')
  const [actor] = await sql`select "userId" as id from staff where active order by "userId" limit 1`
  if (!actor) throw Error('No active editor')
  let stories = 0,
    images = 0,
    appeals = 0,
    sectionsAdded = 0
  // Process in reverse source order so the first post appears first. No invented event dates.
  for (const row of rows.reverse()) {
    const { entry, source, photo, appeal } = row
    const content = article.parse({
      ...row,
      caption: row.location + ' · KatzenHerz',
      byline: 'KatzenHerz',
      translations: {},
    })
    if (photo && !content.alt) throw Error('Missing alt')
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${entry},6))`
      const [exists] =
        await tx`select from story_revisions where entry=${entry} or content->>'source'=${source} or content->>'story'=${content.story}
 or (lower(content->>'title')=lower(${content.title}) and not exists(select from story_revisions original where original.entry=story_revisions.entry and original.review->>'archive'='regional')) limit 1`
      if (exists) return
      const bytes = photo ? await readFile(root + entry) : null
      if (publish) {
        const asset = bytes ? await media.prepare(new File([bytes], photo!)) : null
        const review = {
          archive: 'regional',
          appeal,
          source,
          audience: 'public',
          campaign: null,
          languages: { de: 'approved', 'de-CH': 'fallback', en: 'fallback', el: 'fallback' },
        }
        const [saved] =
          await tx`insert into story_revisions(entry,author,photo,checksum,content) values(${entry},${actor.id},${asset?.id ?? null},${asset?.checksum ?? null},${JSON.stringify(content)}::jsonb) returning version`
        if (asset) await media.release(asset.id, saved.version)
        await tx`update story_revisions set published=clock_timestamp(),approval=gen_random_uuid(),review=${JSON.stringify(review)}::jsonb where version=${saved.version}`
        await tx`insert into audit(actor,action,target,request)values(${actor.id},'stage-regional',${saved.version},gen_random_uuid())`
      }
      stories++
      if (photo) images++
      if (appeal) appeals++
    })
  }
  for (const section of sections)
    await sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${section},8))`
      if ((await tx`select from page_revisions where section=${section} limit 1`).length) return
      const fields = pages[section]
      if (
        fields.length !== association.de[section].length ||
        fields.some((s, i) => !s.trim() || s.length > (i % 2 ? 2000 : 120))
      )
        throw Error('Invalid association page')
      if (publish) {
        const [saved] =
          await tx`insert into page_revisions(section,author,content,language,approval,published)values(${section},${actor.id},${JSON.stringify({ de: fields })}::jsonb,'de',gen_random_uuid(),clock_timestamp()) returning version`
        await tx`insert into audit(actor,action,target,request)values(${actor.id},'stage-page',${saved.version},gen_random_uuid())`
      }
      sectionsAdded++
    })
  console.log(
    'regional',
    publish ? 'published' : 'preview',
    stories,
    'images',
    images,
    'appeals',
    appeals,
    'pages',
    sectionsAdded,
  )
}
