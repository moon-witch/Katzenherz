import { fail, redirect, type RequestEvent } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import type { Donor, Term, Entry } from '../../direct'
import { locales } from '../../i18n'
import { donationAmount } from '../payments/quote'
import { requireEditor } from '../auth/editor'

const day = z.iso.date().refine((d) => d >= '1900-01-01')
const amount = z.string().transform(donationAmount).pipe(z.number().positive())
const contact = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  phone: z.string().trim().max(45),
  address: z.string().trim().max(500),
  language: z.enum(locales),
  terms: z
    .array(
      z.object({
        animal: z.uuid(),
        starts: day,
        ends: z
          .literal('')
          .transform(() => null)
          .or(day),
        amount,
      }),
    )
    .max(100),
  history: z.array(z.object({ date: day, amount, purpose: z.string().trim().max(150) })).max(1000),
})
export async function today(sql: Sql) {
  return String(
    (await sql`select (now() at time zone 'Europe/Zurich')::date::text as today`)[0].today,
  )
}
export async function terms(sql: Sql | TransactionSql, id: string) {
  return Array.from(
    await sql<Term[]>`select s.animal,s.starts::text,s.ends::text,s.amount,
 coalesce(a.name,'Mitfutter-Katze')||' · '||l.name as label, o.status,s.switched is not null as switched,
 (a.available and a.listed and not a.memorial and exists(select from profiles where "animalId"=a.id and current and "publishedAt" is not null) and (s.ends is null or s.ends>=(now() at time zone 'Europe/Zurich')::date)) as available
 from direct_sponsorships s join animals a on a.id=s.animal join locations l on l.id=a."locationId"
 left join payment_orders o on o.id=s.online where donor=${id} order by label,s.animal`,
  )
}
export async function record(sql: Sql | TransactionSql, id: string) {
  const [row] = await sql<
    Donor[]
  >`select id,version,email,name,language,phone,address,case when member is null then history else donor_history(id) end history,delivery,sent,coalesce(sent < now()-interval '14 days' and member is null,false) as expired from direct_donors where id=${id}`
  return row ? { ...row, terms: await terms(sql, id) } : null
}
export async function log(
  tx: TransactionSql,
  actor: string,
  id: string,
  action: string,
  request: string,
) {
  await tx`insert into audit(actor,action,target,request)values(${actor},${'direct-' + action},${id},${request})`
}
export async function prepareDonor({ locals, request }: RequestEvent) {
  const data = await request.formData()
  const list = (key: string, fields: string[]) =>
    data
      .getAll(key)
      .map((value, i) =>
        Object.fromEntries([[key, value], ...fields.map((f) => [f, data.getAll(f)[i]])]),
      )
  const result = contact.safeParse({
    name: data.get('donorName'),
    email: data.get('email'),
    language: data.get('language'),
    phone: data.get('phone') ?? '',
    address: data.get('address') ?? '',
    terms: list('animal', ['starts', 'ends', 'amount']),
    history: list('date', ['amountPast', 'purpose']).map((item) => ({
      ...item,
      amount: item.amountPast,
    })),
  })
  if (!result.success)
    return fail(400, {
      problem:
        'Bitte prüfe Name, E-Mail, Daten und positive CHF-Beträge mit höchstens zwei Nachkommastellen.',
    })
  const v = result.data
  const sql = locals.db.$client
  const now = await today(sql)
  if (
    v.terms.some((t) => t.starts > now || (t.ends && t.ends < t.starts)) ||
    v.history.some((h) => h.date > now)
  )
    return fail(400, { problem: 'Bitte prüfe Beginn, Ende und Spendendaten.' })
  if (!v.history.length && !v.terms.length)
    return fail(400, { problem: 'Bitte erfasse mindestens eine Patenschaft oder Spende.' })
  const animals = v.terms.map((t) => t.animal)
  if (
    new Set(animals).size !== animals.length ||
    new Set(v.history.map((h) => JSON.stringify(h))).size !== v.history.length
  )
    return fail(400, { problem: 'Bitte entferne doppelte Einträge.' })
  const version = z.uuid().safeParse(data.get('version')).data
  if (data.has('version') && !version)
    return fail(400, { problem: 'Bitte öffne den Entwurf erneut.' })
  const account = data.get('account')
  if (!version && account !== 'new' && !z.uuid().safeParse(account).success)
    return fail(400, { problem: 'Bitte wähle zuerst einen Account aus.' })
  const id = await sql.begin(async (tx) => {
    const actor = await requireEditor(tx, locals)
    if (
      animals.length &&
      (
        await tx`select id from animals where id in ${tx(animals)} and not memorial order by id for share`
      ).length !== animals.length
    )
      return
    if (
      (
        await tx`select from users u join staff s on s."userId"=u.id where lower(u.email)=${v.email}`
      ).length
    )
      return
    await tx`select pg_advisory_xact_lock(hashtextextended(${v.email},24))`
    if (!version) {
      const [user] =
        await tx`select id from users where lower(email)=${v.email} and "emailVerified" for share`
      if (account === 'new' && user) return 'registered'
      if (account !== 'new' && user?.id !== account) return 'changed'
      if (user && (await tx`select from direct_donors where member=${user.id}`).length) return
    }
    const [existing] =
      await tx`select id,version from direct_donors where email=${v.email} for update`
    if (existing && existing.version !== version) return
    const fields = {
      name: v.name,
      email: v.email,
      language: v.language,
      phone: v.phone,
      address: v.address,
    }
    const [row] = version
      ? await tx`update direct_donors set ${tx(fields)}, history=${JSON.stringify(v.history)},version=gen_random_uuid(),"updatedAt"=now(),delivery='draft',sent=null where version=${version} and member is null and delivery in ('draft','failed') returning id`
      : await tx`insert into direct_donors ${tx({ ...fields, history: JSON.stringify(v.history) })} on conflict do nothing returning id`
    if (!row) return
    await tx`delete from direct_sponsorships where donor=${row.id}`
    for (const term of v.terms)
      await tx`insert into direct_sponsorships ${tx({ ...term, donor: row.id })}`
    await log(tx, actor, row.id, 'draft', locals.requestId)
    return String(row.id)
  })
  if (id === 'registered')
    return fail(409, {
      problem:
        'Diese Adresse hat bereits einen Account. Wähle „Hat einen Account“ und suche nach der Adresse.',
    })
  if (id === 'changed')
    return fail(409, { problem: 'Der Account hat sich geändert. Bitte suche ihn erneut.' })
  if (!id)
    return fail(409, {
      problem:
        'Adresse bereits erfasst, Profil nicht verfügbar oder Eintrag geändert. Bitte prüfe „Einladungen verwalten“.',
    })
  const view = data.has('management') ? '' : '&neu=1'
  redirect(303, locals.prefix + '/admin/uebernahme?id=' + id + view)
}

export async function memberRecord(
  sql: Sql,
  member: string,
  before: string | null = null,
  overview = false,
) {
  const [row] = await sql<
    { id: string; member: string | null; version: string }[]
  >`select d.id,d.member,d.version from direct_donors d join users u on u.id=${member} and u."emailVerified"
 where d.member=u.id or (d.member is null and d.delivery='sent' and d.sent>now()-interval '14 days' and d.email=lower(u.email))
 order by d.member nulls last limit 1`
  if (!row) return null
  if (!row.member) return { pending: true as const, version: row.version }
  const history = overview
    ? []
    : await sql<
        (Entry & { id: string })[]
      >`select id,paid::text date,amount,purpose from current_transfers where donor=${row.id} and amount>0 and (${before}::uuid is null or (paid,id)<(select paid,id from transfer_evidence where donor=${row.id} and id=${before})) order by paid desc,id desc limit 26`
  return {
    pending: false as const,
    history: history.slice(0, 25),
    next: history.length > 25 ? history[24].id : null,
    terms: await terms(sql, row.id),
  }
}
export async function acceptDirect({ locals, request }: RequestEvent) {
  const member = locals.member
  const version = z.uuid().safeParse((await request.formData()).get('version')).data
  if (!member || !version) return fail(403, { directError: true })
  const success = await locals.db.$client.begin(async (tx) => {
    const [donor] =
      await tx`select d.id,d.name from direct_donors d join users u on u.id=${member} and u."emailVerified" and lower(u.email)=d.email
  where d.version=${version} and d.member is null and d.delivery='sent' and d.sent>now()-interval '14 days'
  and not exists(select from direct_donors where member=u.id) for update of d,u`
    if (!donor) return false
    const rows =
      await tx`select a.id,a.memorial from animals a join direct_sponsorships s on s.animal=a.id where donor=${donor.id} order by a.id for update of a`
    if (rows.some((r) => r.memorial)) return false
    if (
      rows.length &&
      (
        await tx`select from open_sponsorships o where o.payer=${member} and o.animal in ${tx(rows.map((r) => r.id))}`
      ).length
    )
      return false
    await tx`update direct_donors set member=${member},accepted=now(),delivery='accepted',version=gen_random_uuid(),"updatedAt"=now() where id=${donor.id}`
    await tx`update users set name=${donor.name} where id=${member} and name=''`
    await log(tx, member, donor.id, 'accepted', locals.requestId)
    return true
  })
  if (!success) return fail(409, { directError: true })
  redirect(303, locals.prefix + '/mein-bereich')
}
