import { fail, redirect, type RequestEvent } from '@sveltejs/kit'
import type { Sql, TransactionSql } from 'postgres'
import { z } from 'zod'
import { donationAmount, minimum, recognition, validName } from '../../contribution'

export async function credit(
  tx: TransactionSql,
  person: string,
  animal: string,
  display: string,
  pending: string | null,
  checkoutOrigin = false,
) {
  await tx`insert into sponsor_names(person,animal,display,pending,checkout_origin) values(${person},${animal},${display.trim()},${pending},${checkoutOrigin ? pending : null})
  on conflict(person,animal) do update set display=excluded.display,consented=now(),pending=excluded.pending,checkout_origin=excluded.checkout_origin
  where sponsor_names.pending is not null or excluded.pending is null`
}

export async function recognitionSettings(sql: Sql, person: string) {
  return Array.from(
    await sql<
      {
        animal: string
        label: string
        display: string | null
        version: string
        pending: boolean
        earned: boolean
      }[]
    >`
 select choices.animal,coalesce(v.version::text,'new') as version,coalesce(a.name,'Mitfutter-Katze')||' · '||l.name label,n.display,n.pending is not null pending,q.person is not null earned
 from (select animal from qualified_sponsors where person=${person}
 union select animal from sponsor_names where person=${person}
 union select v.animal from recognition_versions v join open_sponsorships o on o.payer=v.person and o.animal=v.animal where v.person=${person}) choices
 join animals a on a.id=choices.animal join locations l on l.id=a."locationId"
 left join recognition_versions v on v.animal=a.id and v.person=${person}
 left join sponsor_names n on n.animal=a.id and n.person=${person}
 left join qualified_sponsors q on q.animal=a.id and q.person=${person}
 order by label,a.id`,
  )
}

export async function updateSponsorship({ locals, request }: RequestEvent) {
  const payer = locals.member
  const data = await request.formData()
  const animal = z.uuid().safeParse(data.get('animal')).data
  const op = data.get('op')
  if (!payer || !animal) return fail(403, { invalid: true })
  const sql = locals.db.$client
  const ok = await sql.begin(async (tx) => {
    // Same lock order as checkout and reconciliation.
    await tx`select id from animals where id=${animal} for update`
    const display = data.get('publish') === 'yes' ? String(data.get('display') ?? '').trim() : null
    if (display !== null && !validName(display)) return false
    if (display) {
      const [current] =
        await tx`select version from recognition_versions where person=${payer} and animal=${animal}`
      if ((current?.version ?? 'new') !== data.get('consentVersion')) return false
    }
    if (op === 'remove') {
      await tx`delete from sponsor_names where person=${payer} and animal=${animal}`
    } else if (op === 'name') {
      if (
        !display ||
        !(await tx`select from qualified_sponsors where person=${payer} and animal=${animal}`)
          .length
      )
        return false
      await credit(tx, payer, animal, display, null)
    } else if (op === 'amount') {
      const id = z.uuid().safeParse(data.get('contract')).data
      const amount = donationAmount(String(data.get('monthly')))
      if (
        !id ||
        !amount ||
        amount < minimum ||
        data.get('consent') !== 'yes' ||
        (display && amount < recognition)
      )
        return false
      const [plan] =
        await tx`select m.period,coalesce(m."nextAmount",o.rappen) as expected from mandates m
    join payment_orders o on o.id=m.contract where o.payer=${payer} and o.animal=${animal} and m.contract=${id}
    and not exists(select from collection_holds where contract=m.contract) and m.state='active' and m.failure is null and m.due>clock_timestamp() for update of m`
      if (
        !plan ||
        String(plan.period) !== data.get('period') ||
        String(plan.expected) !== data.get('expected')
      )
        return false
      await tx`update mandates set "nextAmount"=${amount} where contract=${id}`
      if (amount < recognition)
        await tx`delete from sponsor_names where person=${payer} and animal=${animal} and pending=${id}`
      if (display) await credit(tx, payer, animal, display, id)
    } else return false
    await tx`insert into audit(actor,action,target,request)values(${payer},${'sponsorship-' + op},${animal},${locals.requestId})`
    return true
  })
  if (!ok) return fail(409, { invalid: true })
  redirect(303, locals.prefix + '/mein-bereich/patenschaften?updated=' + animal)
}
