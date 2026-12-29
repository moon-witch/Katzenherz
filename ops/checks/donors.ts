import { createHash } from 'node:crypto'
import { open } from 'node:fs/promises'
import { constants } from 'node:fs'
import { pathToFileURL } from 'node:url'
import postgres, { type TransactionSql } from 'postgres'
import { z } from 'zod'
import { contact, amount, day } from '../../src/lib/server/supporters/direct-input'
import { certificatePdf } from '../../src/lib/server/supporters/certificate'

const reference = z.string().trim().min(1).max(120).toLowerCase()
const transfer = contact.shape.history.element.extend({ reference }).strict()
const donor = contact
  .extend({
    terms: z.array(contact.shape.terms.element.strict()).max(100),
    history: z.array(transfer).max(1000),
    refunds: z
      .array(z.object({ date: day, amount, reference, against: reference }).strict())
      .max(1000),
    certificates: z
      .array(z.object({ year: z.number().int().min(1900), pdf: z.base64().max(6990508) }).strict())
      .max(100),
  })
  .strict()
const batch = z
  .object({
    schema: z.literal(1),
    currency: z.literal('CHF'),
    donors: z.array(z.unknown()).min(1).max(10000),
  })
  .strict()
type Donor = z.output<typeof donor>
type Flag = (reason: string, field?: string) => void
async function existing(tx: TransactionSql, d: Donor, flag: Flag) {
  const { email } = d
  const [identity] = await tx`select
 exists(select from direct_donors d left join users u on u.id=d.member where lower(d.email)=${email} or lower(u.email)=${email}) known,
 exists(select from users where lower(email)=${email} and "emailVerified") registered,
 exists(select from users where lower(email)=${email} and not "emailVerified") unverified,
 exists(select from users u join staff s on s."userId"=u.id where lower(u.email)=${email}) staff`
  if (identity.known) flag('existing-donor')
  if (identity.unverified) flag('unverified-account')
  if (identity.staff) flag('staff-account')
  for (const [i, t] of d.terms.entries()) {
    const [row] =
      await tx`select exists(select from animals where id=${t.animal} and not memorial) valid,exists(
 select from (
 select d.email,s.starts,least(s.ends,(s.switched at time zone 'Europe/Zurich')::date) ends from direct_sponsorships s join direct_donors d on d.id=s.donor where s.animal=${t.animal}
 union all select d.email,p.starts,p.ends from direct_past_terms p join direct_donors d on d.id=p.donor where p.animal=${t.animal}
 union all select u.email,(c.starts at time zone 'Europe/Zurich')::date,((c.ends-interval '1 microsecond') at time zone 'Europe/Zurich')::date from coverage c join payment_orders o on o.id=c.contract join users u on u.id=o.payer where o.animal=${t.animal}
 ) terms where lower(email)=${email} and daterange(starts,ends,'[]')&&daterange(${t.starts},${t.ends},'[]')) overlap`
    if (!row.valid) flag('unknown-or-memorial', 'terms.' + i)
    if (row.overlap) flag('existing-overlap', 'terms.' + i)
  }
  const refs = [...d.history, ...d.refunds].map((t) => t.reference)
  if (
    refs.length &&
    (await tx`select from transfer_evidence where lower(trim(reference)) in ${tx(refs)} limit 1`)
      .length
  )
    flag('existing-reference')
  for (const [i, c] of d.certificates.entries()) {
    if (
      (
        await tx`select from certificate_uploads c join users u on u.id=c.member where lower(u.email)=${email} and year=${c.year}
 union all select from annual_statements where lower(recipient)=${email} and year=${c.year}`
      ).length
    )
      flag('existing-certificate', 'certificates.' + i)
  }
  return Boolean(identity.registered)
}
export async function previewDonors(
  input: unknown,
  tx?: TransactionSql,
  today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date()),
) {
  const { donors } = batch.parse(input)
  const issues = new Map<number, Set<string>>()
  const seen = new Map<string, number>()
  const problem = (row: number, reason: string) => {
    const codes = issues.get(row) ?? new Set<string>()
    codes.add(reason)
    issues.set(row, codes)
  }
  function unique(key: string, row: number, reason: string) {
    const other = seen.get(key)
    if (other) {
      problem(other, reason)
      problem(row, reason)
    } else seen.set(key, row)
  }
  let storedPdfs: Set<string> | undefined
  let registered = 0,
    net = 0n
  for (const [index, raw] of donors.entries()) {
    const row = index + 1
    const flag: Flag = (reason, field) => problem(row, field ? field + ':' + reason : reason)
    const result = donor.safeParse(raw)
    if (!result.success) {
      for (const issue of result.error.issues) flag('invalid', issue.path.join('.'))
      continue
    }
    const d = result.data
    unique('email:' + d.email, row, 'duplicate-identity')
    if (!d.terms.length && !d.history.length) flag('missing-support')
    let validDates = true
    for (const [i, t] of d.terms.entries()) {
      const field = 'terms.' + i
      if (t.starts > today || (t.ends && t.ends < t.starts)) {
        flag('invalid-term', field)
        validDates = false
      }
      for (const prev of d.terms.slice(0, i))
        if (t.animal === prev.animal)
          flag(
            (!prev.ends || t.starts <= prev.ends) && (!t.ends || prev.starts <= t.ends)
              ? 'overlap'
              : 'split-history',
            field,
          )
    }
    const credits = new Map<string, { date: string; balance: number }>()
    const years = new Set<number>()
    for (const [i, h] of d.history.entries()) {
      unique('ref:' + h.reference, row, 'duplicate-reference')
      unique(JSON.stringify([d.email, h.date, h.amount, h.purpose]), row, 'duplicate-transfer')
      if (h.date > today) flag('future-transfer', 'history.' + i)
      credits.set(h.reference, { date: h.date, balance: h.amount })
      years.add(Number(h.date.slice(0, 4)))
      net += BigInt(h.amount)
    }
    for (const [i, r] of d.refunds.entries()) {
      unique('ref:' + r.reference, row, 'duplicate-reference')
      const original = credits.get(r.against),
        field = 'refunds.' + i
      if (!original) {
        flag('unmatched-refund', field)
        continue
      }
      if (r.date < original.date || r.date > today) flag('refund-date', field)
      if (r.date.slice(0, 4) !== original.date.slice(0, 4)) flag('cross-year-review', field)
      original.balance -= r.amount
      if (original.balance < 0) flag('excess-refund', field)
      net -= BigInt(r.amount)
    }
    for (const [i, c] of d.certificates.entries()) {
      const field = 'certificates.' + i
      unique('year:' + d.email + ':' + c.year, row, 'certificate-conflict')
      if (!years.has(c.year)) flag('missing-year-evidence', field)
      const pdf = await certificatePdf(
        new File([new Uint8Array(Buffer.from(c.pdf, 'base64'))], 'certificate.pdf'),
      )
      if (!pdf) flag('invalid-pdf', field)
      else {
        const hash = createHash('sha256').update(pdf).digest('hex')
        unique('pdf:' + hash, row, 'reused-pdf')
        if (tx && !storedPdfs)
          storedPdfs = new Set(
            (await tx`select encode(sha256(pdf),'hex') as digest from certificate_uploads`).map(
              (r) => String(r.digest),
            ),
          )
        if (storedPdfs?.has(hash)) flag('existing-pdf', field)
      }
    }
    if (tx && validDates && (await existing(tx, d, flag))) registered++
  }
  return {
    targetChecked: !!tx,
    registered: tx ? registered : null,
    rows: donors.length,
    netRappen: issues.size ? null : net.toString(),
    exceptions: [...issues]
      .sort(([a], [b]) => a - b)
      .map(([row, reasons]) => ({ row, reasons: [...reasons] })),
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [mode, path, ...rest] = process.argv.slice(2)
    if (
      rest.length ||
      !['offline', 'compare'].includes(mode) ||
      !path ||
      (mode === 'compare' && !process.env.DATABASE_URL)
    )
      throw Error()
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
    let input
    try {
      const stat = await file.stat()
      if (!stat.isFile() || stat.mode & 0o077 || stat.size > 64 * 1024 * 1024) throw Error()
      input = JSON.parse(await file.readFile('utf8'))
    } finally {
      await file.close()
    }
    const db =
      mode === 'compare'
        ? postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} })
        : null
    try {
      const report = db
        ? await db.begin('isolation level repeatable read read only', (tx) =>
            previewDonors(input, tx),
          )
        : await previewDonors(input)
      console.log(JSON.stringify(report, null, 2))
      if (report.exceptions.length) process.exitCode = 2
    } finally {
      await db?.end()
    }
  } catch {
    console.error(
      'Preview unavailable. Check private file permissions, batch format and target access.',
    )
    process.exitCode = 1
  }
}
