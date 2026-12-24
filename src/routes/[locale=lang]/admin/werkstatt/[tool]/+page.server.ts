import { kinds } from '$lib/kaiWork'
import { error, fail, isHttpError, redirect } from '@sveltejs/kit'
import { z } from 'zod'
import { addOption } from '$lib/server/profileOptions'
import { routine, releaseHome, prepareHome, adjust, reuse, maintain } from '$lib/server/routine'
import { donationAmount } from '$lib/server/quote'
import { requireEditor } from '$lib/server/editor'
import { archive, recoverPage, withdraw, schedule, provider } from '$lib/server/kaiWork'
import { pending, tools, type Work, type Copy } from '$lib/kaiWork'
import { association, type Section } from '$lib/association'
import { alternatives } from '$lib/profile'
import type { Actions, PageServerLoad } from './$types'

type PageCopy = Record<string, string[]>
export const load: PageServerLoad = async ({ locals, params, url }) => {
  const actor = locals.editor
  if (!actor) error(403)
  const tool = z.enum(toolsKeys()).safeParse(params.tool).data ?? error(404)
  const sql = locals.db.$client,
    query = url.searchParams
  const q = (query.get('q') ?? '').trim().slice(0, 80)
  const kind = query.get('kind') || ''
  const entity = z.uuid().safeParse(query.get('entity')).data ?? null
  const lang = z.enum(alternatives).safeParse(query.get('lang')).data ?? 'en'
  const days = z.coerce.number().int().min(1).max(365).safeParse(query.get('days')).data ?? 30
  const work =
    tool === 'suche' || tool === 'entwuerfe'
      ? await sql<
          Work[]
        >`select kind,id,version,title,changed,published,approval,status from kai_work
 where (author=${actor} or (published is not null and status is distinct from 'Zurückgezogen')) and (case when ${tool}='suche' then kind in ('story','campaign') else published is null end)
 and (${kind}='' or kind=${kind}) and strpos(lower(title),lower(${q}))>0 order by changed desc,version`
      : []
  const chats =
    tool === 'entwuerfe'
      ? await sql<
          { id: string; title: string; updated: string }[]
        >`select id,state->>'title' title,updated from editor_chats where author=${actor} and not (state->>'done')::boolean and state->>'path' not like '/werkstatt/entwuerfe%' order by updated desc`
      : []
  const translations =
    tool === 'sprachen'
      ? (
          await sql<
            (Work & { content: Copy; baseline: Copy | null })[]
          >`select * from kai_work where (author=${actor} or (published is not null and status is distinct from 'Zurückgezogen')) and kind<>'reply' and status is distinct from 'Geschlossen' order by changed desc,version`
        ).flatMap(({ content, baseline, ...r }) => {
          const firstPage =
            r.kind === 'page' && !baseline
              ? Object.fromEntries(
                  ['de', ...alternatives].map((l) => [
                    l,
                    association[l as keyof typeof association][r.id as Section],
                  ]),
                )
              : null
          const missing = pending(r.kind, content, baseline ?? firstPage, lang)
          return missing.length ? [{ ...r, missing }] : []
        })
      : []
  const pages =
    tool === 'seiten'
      ? await sql<
          {
            version: string
            base: string
            section: string
            published: string
            busy: boolean
            old: PageCopy | null
            live: PageCopy | null
          }[]
        >`
 select r.version,l.version as base,r.section,r.published,
 exists(select from kai_work w where kind='page' and w.id=r.section and w.published is null) busy,
 case when r.version=${entity} then r.content end old,case when r.version=${entity} then l.content end live
 from page_revisions r join published_pages l on l.section=r.section
 where r.published is not null and r.version<>l.version and (${entity}::uuid is null or r.version=${entity})
 order by r.section,r.published desc`
      : []
  const releases =
    tool === 'ruecknahme'
      ? await sql<
          {
            kind: 'story' | 'update'
            title: string
            version: string
            published: string
            body: string
            animal: string | null
            personal: boolean
          }[]
        >`
 select animal,kind,title,version,published,case when ${entity}::uuid is null then left(body,100) else body end body,personal from (select null::uuid animal,'story' kind,r.content->>'title' title,r.version,r.published,r.content->>'story' body,false personal from published_stories r join kai_stories s using(version) where s.author=${actor}
 union all select u.animal,'update',coalesce(a.name,'Mitfutter-Katze')||' · '||l.name,u.version,u.published,u.content->>'story',u.recipient is not null
 from supporter_updates u join animals a on a.id=u.animal join locations l on l.id=a."locationId"
 where u.author=${actor} and u.published is not null and not exists(select from kai_withdrawals w where w.version=u.version)) r
 where (${entity}::uuid is null or version=${entity}) and strpos(lower(title),lower(${q}))>0 order by published desc`
      : []
  const readers =
    tool === 'ruecknahme' && entity
      ? await sql<{ email: string; state: string | null }[]>`
 select u.email,n.state from supporter_updates p join users u on (p.review->'snapshot'->'readers') ? u.id::text
 left join notices n on n.target=p.id and n.purpose='update' and n.recipient=u.id
 where p.version=${entity} and p.author=${actor} and p.published is not null order by u.email`
      : []
  const cases =
    tool === 'zahlungen'
      ? await sql<
          {
            kind: string
            source: string
            intent: string
            method: string
            amount: number
            currency: string
            reason: string
            reference: string
            linked: boolean
            ticket: string | null
            expected: number | null
            outcome: string | null
            settled: string | null
            proof: string | null
          }[]
        >`select c.*,k.ticket,k.expected,k.outcome,k.settled,e.reference proof from kai_exceptions c left join kai_provider_cases k using(source) left join local_provider_events e on e.id=k.evidence where ${entity}::uuid is null or c.source=${entity} order by k.settled nulls first,c.created desc`
      : []
  return {
    tool,
    routine: await routine(sql, tool, actor, entity, query),
    kind,
    q,
    entity,
    days,
    lang,
    work: Array.from(work),
    chats: Array.from(chats),
    translations,
    pages: Array.from(pages),
    releases: Array.from(releases),
    readers: Array.from(readers),
    cases: Array.from(cases),
    plan: tool === 'wochenplan' ? await schedule(sql, days) : [],
  }
}
function toolsKeys() {
  return Object.keys(tools) as (keyof typeof tools)[]
}
const commands = {
  compose: 'startseite',
  releaseHome: 'startseite',
  addOption: 'auswahl',
  maintain: 'auswahl',
  adjust: 'auswahl',
  reuse: 'medien',
  withdraw: 'ruecknahme',
  archive: 'entwuerfe',
  recover: 'seiten',
  handoff: 'zahlungen',
  settle: 'zahlungen',
}
function command(action: keyof typeof commands): Actions[string] {
  return async ({ locals, request, params }) => {
    if (!locals.editor || commands[action] !== params.tool) error(403)
    const form = await request.formData()
    const version = ['addOption', 'maintain', 'compose', 'reuse'].includes(action)
      ? crypto.randomUUID()
      : z.uuid().safeParse(form.get('version')).data
    if (!version || form.get('confirm') !== action)
      return fail(422, { problem: 'Bitte bestätige den Schritt.' })
    let next = '/werkstatt/' + params.tool
    try {
      await locals.db.$client.begin(async (tx) => {
        const actor = await requireEditor(tx, locals)
        let target = version
        let summary: string | null = null
        if (action === 'compose') {
          target = await prepareHome(tx, actor, form)
          next += '?entity=' + target
        } else if (action === 'releaseHome') {
          await releaseHome(tx, actor, version)
          next += '?entity=' + version
        } else if (action === 'addOption') {
          const field = z.enum(['location', 'personality']).parse(form.get('field'))
          const value = await addOption(
            tx,
            actor,
            field,
            z.string().max(400).parse(form.get('value')),
            locals.requestId,
          )
          next += '?field=' + field + '&prior=' + encodeURIComponent(value)
          return
        } else if (action === 'maintain') {
          target = await maintain(tx, actor, form)
          next += '?entity=' + target
        } else if (action === 'adjust') {
          const id = z.uuid().safeParse(form.get('animal')).data ?? error(422)
          target = await adjust(tx, actor, version, id)
          next = '/katzen/' + id + '?optionsFrom=' + version
        } else if (action === 'reuse') {
          const saved = await reuse(tx, actor, form, locals.media)
          summary = saved.summary
          next = saved.path
          target = saved.source + ' → ' + saved.revision
        } else if (action === 'archive') {
          const [draft] =
            await tx`select title from kai_work where version=${version} and author=${actor} and published is null`
          const kind = await archive(tx, actor, version)
          summary = kinds[kind] + ' · ' + draft.title
        } else if (action === 'recover') {
          const base = z.uuid().safeParse(form.get('base')).data ?? error(422)
          const draft = await recoverPage(tx, actor, version, base)
          next = '/seiten/' + draft.section
          target = version + ' → ' + draft.version
        } else if (action === 'withdraw') {
          const reason =
            z.string().trim().min(1).max(500).safeParse(form.get('reason')).data ?? error(422)
          const choice =
            z.enum(['hide', 'correct']).safeParse(form.get('choice')).data ?? error(422)
          summary =
            choice === 'correct'
              ? 'Zurückgezogen und Korrektur geöffnet'
              : 'Ohne Korrektur zurückgezogen'
          next = (await withdraw(tx, actor, version, reason, choice === 'correct')) ?? next
        } else {
          const ticket =
            z.string().trim().min(1).max(160).safeParse(form.get('ticket')).data ?? error(422)
          await provider(
            tx,
            actor,
            version,
            ticket,
            action === 'settle',
            donationAmount(String(form.get('amount') ?? '')),
          )
          next += '?entity=' + version
        }
        await tx`insert into audit(actor,action,target,request,summary)values(${actor},${'kai-' + action},${target},${locals.requestId},${summary})`
      })
    } catch (e) {
      if (action === 'maintain' && (isHttpError(e, 409) || isHttpError(e, 422)))
        return fail(e.status, { problem: e.body.message })
      if (
        !(e instanceof z.ZodError) &&
        !isHttpError(e, 400) &&
        !isHttpError(e, 409) &&
        !isHttpError(e, 422) &&
        !(e instanceof Error && 'code' in e && e.code === '23505')
      )
        throw e
      return fail(409, {
        problem:
          action === 'settle'
            ? 'Kein eindeutiger, bestätigter Beleg oder bereits verbucht. Bitte Abgleich prüfen.'
            : 'Angaben oder Stand geändert. Bitte Auswahl und Eingaben prüfen.',
      })
    }
    redirect(303, '/' + locals.locale + '/admin' + next)
  }
}
export const actions = {
  compose: command('compose'),
  releaseHome: command('releaseHome'),
  addOption: command('addOption'),
  maintain: command('maintain'),
  adjust: command('adjust'),
  reuse: command('reuse'),
  archive: command('archive'),
  withdraw: command('withdraw'),
  recover: command('recover'),
  handoff: command('handoff'),
  settle: command('settle'),
} satisfies Actions
