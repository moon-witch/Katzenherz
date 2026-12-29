import { donorLetter } from '$lib/server/email/templates'
import { withKai } from '$lib/server/kai/operations'
import { prepareInvite } from '$lib/server/kai/relationshipTools'
import { maintain } from '$lib/server/supporters/maintenance'
import { confirmAttempt } from '$lib/server/supporters/invitations'
import {
  approved,
  executeInvitation,
  invitationProof,
  type Delivery,
} from '$lib/server/supporters/approvedInvitation'
import { kaiInvite } from '$lib/server/kai/operations'
import { env } from '$env/dynamic/private'
import { error, fail, redirect } from '@sveltejs/kit'
import { createTransport } from 'nodemailer'
import { z } from 'zod'
import { invitation, type Donor } from '$lib/direct'
import { requireEditor } from '$lib/server/auth/editor'
import { deliveryMail } from '$lib/server/supporters/mail'
import { onlineAgreements, record, prepareDonor, log, today } from '$lib/server/supporters/direct'
import type { Actions, PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ locals, url }) => {
  if (!locals.editor) error(403)
  const sql = locals.db.$client
  const id = url.searchParams.get('id')
  if (id && !z.uuid().safeParse(id).success) error(404)
  const selected = id ? await record(sql, id) : null
  if (id && !selected) error(404)
  const management = url.searchParams.has('verwaltung') || (!!id && !url.searchParams.has('neu'))
  const donors =
    management && !id
      ? await sql<
          Pick<Donor, 'id' | 'name' | 'email' | 'delivery' | 'expired'>[]
        >`select id,name,email,delivery,coalesce(sent<now()-interval '14 days' and member is null,false) expired from direct_donors order by "updatedAt" desc`
      : []
  const check =
    selected && url.searchParams.has('_card') && selected.delivery !== 'accepted'
      ? await withKai(locals, (c) =>
          prepareInvite.call(c, { donor: selected.id, version: selected.version }),
        ).catch(() => null)
      : null
  return {
    initial: z.uuid().safeParse(url.searchParams.get('person')).success
      ? (
          await sql<
            import('$lib/direct').InvitationAccount[]
          >`select id,name,lower(email) email,"websiteLocale" language,null donor,${onlineAgreements(sql)} as online from users u where id=${url.searchParams.get('person')} and "emailVerified" and not exists(select from staff s where s."userId"=u.id)`
        )[0]
      : null,
    section: url.searchParams.get('section'),
    management,
    donors: Array.from(donors),
    selected,
    online:
      selected?.delivery === 'accepted'
        ? Array.from(
            await sql<
              { animal: string; id: string; label: string }[]
            >`select o.animal,o.id,coalesce(a.name,'Mitfutter-Katze')||' · '||l.name label from open_sponsorships o join direct_donors d on d.member=o.payer join animals a on a.id=o.animal join locations l on l.id=a."locationId" where d.id=${selected.id} order by label`,
          )
        : [],
    prior:
      selected?.delivery === 'accepted'
        ? Array.from(
            await sql<
              { id: string; label: string; starts: string; ends: string; amount: number }[]
            >`select p.id,coalesce(a.name,'Kolonie') label,p.starts::text,p.ends::text,p.amount from direct_past_terms p join animals a on a.id=p.animal where donor=${selected.id} order by starts desc`,
          )
        : [],
    payments:
      selected?.delivery === 'accepted'
        ? Array.from(
            await sql<
              { id: string; reference: string; paid: string; amount: number; purpose: string }[]
            >`select id,reference,paid::text,amount,purpose from current_transfers where donor=${selected.id} and amount>0 order by paid desc`,
          )
        : [],
    attempt:
      selected?.delivery === 'sending'
        ? (
            await sql<
              { id: string; review: boolean }[]
            >`select id,outcome='uncertain' or started<=now()-interval '2 minutes' as review from invitation_attempts where version=${selected.version}`
          )[0]
        : null,
    today: await today(sql),
    live: env.KH_STAGE === 'production',
    check,
    proof: selected ? invitationProof(locals, selected) : null,
    preview: check?.preview ?? (selected ? invitation(selected.language, locals.origin) : null),
  }
}
export const actions = {
  prepare: prepareDonor,
  change: async ({ locals, request }) => {
    const data = await request.formData()
    const version = z.uuid().safeParse(data.get('version')).data
    const op = z
      .enum([
        'invite',
        'withdraw',
        'remove',
        'end',
        'confirmDelivery',
        'contact',
        'assign',
        'term',
        'pause',
        'transfer',
      ])
      .safeParse(data.get('op')).data
    const animal = z.uuid().safeParse(data.get('animal')).data
    const assignment =
      op === 'assign'
        ? {
            animal: animal ?? '',
            date: String(data.get('date') ?? '').slice(0, 10),
            amount: String(data.get('value') ?? '').slice(0, 24),
          }
        : null
    if (!version || !op || data.get('confirm') !== 'yes')
      return fail(400, { assignment, problem: 'Bitte bestätige den Schritt.' })
    if (op === 'invite') {
      const input = approved.safeParse({
        version,
        proof: data.get('proof'),
        confirm: data.get('confirm'),
      }).data
      if (!input) return fail(400, { problem: 'Bitte die Einladung erneut prüfen.' })
      const deliver: Delivery = async (row, reference) => {
        const mail = deliveryMail({ ...env, ORIGIN: locals.origin }, row.email)
        return createTransport({
          ...mail.transport,
          connectionTimeout: 5000,
          greetingTimeout: 5000,
          socketTimeout: 10000,
        }).sendMail({
          messageId: `<${reference}@katzenherz.ch>`,
          from: mail.from,
          to: mail.to,
          ...donorLetter(row.language, locals.origin),
        })
      }
      const result = await (data.get('kai') === 'yes' ? kaiInvite : executeInvitation)(
        locals,
        input,
        deliver,
      )
      if (!result)
        return fail(409, {
          problem:
            'Einladung erneut prüfen. Bei unklarem Versand bitte zuerst den Verlauf prüfen. Maximal drei Einladungen pro Stunde.',
        })
      const view = data.has('management') ? '' : '&neu=1'
      redirect(303, locals.prefix + '/admin/uebernahme?id=' + result.donor + view)
    }
    const sql = locals.db.$client
    const result = await sql.begin(async (tx) => {
      const actor = await requireEditor(tx, locals)
      const [row] = await tx<
        Donor[]
      >`select * from direct_donors where version=${version} for update`
      if (!row) return

      if (['contact', 'assign', 'term', 'pause', 'transfer'].includes(op)) {
        if (!(await maintain(tx, actor, version, data))) return
      } else if (op === 'confirmDelivery') {
        if (!(await confirmAttempt(tx, row.id, version))) return
      } else if (op === 'end') {
        if (!animal || row.delivery !== 'accepted') return
        const [changed] =
          await tx`update direct_sponsorships set ends=(now() at time zone 'Europe/Zurich')::date where donor=${row.id} and animal=${animal} and switched is null and not exists(select from payment_orders o where o.id=direct_sponsorships.online and o.status in ('pending','review')) and (ends is null or ends>(now() at time zone 'Europe/Zurich')::date) returning animal`
        if (!changed) return
        await tx`update direct_donors set version=gen_random_uuid(),"updatedAt"=now() where id=${row.id}`
      } else {
        if (row.delivery === 'accepted') return
        if (op === 'remove') {
          if (!['draft', 'failed'].includes(row.delivery)) return
          await tx`delete from direct_donors where id=${row.id}`
        } else if (op === 'withdraw') {
          if (!['sent', 'sending'].includes(row.delivery)) return
          await tx`update direct_donors set delivery='draft',version=gen_random_uuid(),"updatedAt"=now(),sent=null where id=${row.id}`
        }
      }
      await log(tx, actor, row.id, op, locals.requestId)
      return { row }
    })
    if (!result && op === 'assign')
      return fail(409, {
        assignment,
        problem:
          'Bitte prüfe Katze, Beginn und Betrag. Besteht schon eine Patenschaft, öffne sie direkt in der Übersicht.',
      })
    if (!result)
      return fail(409, {
        problem:
          'Eintrag geändert, Profil nicht verfügbar oder Versandlimit erreicht. Bitte prüfe die Übersicht. Maximal drei Einladungen pro Stunde.',
      })
    const { row } = result
    redirect(
      303,
      locals.prefix + '/admin/uebernahme' + (op === 'remove' ? '?verwaltung=1' : '?id=' + row.id),
    )
  },
} satisfies Actions
