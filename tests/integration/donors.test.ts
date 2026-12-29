import { PDFDocument } from 'pdf-lib'
import { test, expect } from 'vitest'
import postgres from 'postgres'
import { local } from '../../ops/local/config'
import { previewDonors } from '../../ops/checks/donors'
test('private comparison catches stored conflicts and cannot send invitations', async () => {
  if (!/\/kh_test_[a-f0-9]{32}$/.test(local.DATABASE_URL)) throw Error('Use pnpm integration')
  const db = postgres(local.DATABASE_URL)
  const rollback = Error('rollback')
  try {
    await db
      .begin(async (tx) => {
        const email = 'offline-preview@example.test',
          animal = '00000000-0000-4000-8000-000000000010'
        const [d] =
          await tx`insert into direct_donors(email,name,language,address,phone,history)values(${email},'Test','de','','','[]') returning id`
        await tx`insert into direct_sponsorships(donor,animal,starts,amount) values(${d.id},${animal},'2024-01-01',1200)`
        await tx`insert into transfer_evidence(donor,reference,paid,amount,purpose)values(${d.id},'private-preview','2024-01-03',1200,'Test')`
        const doc = await PDFDocument.create()
        doc.addPage()
        const pdf = Buffer.from(await doc.save())
        const [owner] =
          await tx`insert into users(name,email) values('Other','other-certificate@example.test') returning id`
        await tx`insert into certificate_uploads(member,year,pdf,actor) select ${owner.id},2023,${pdf},"userId" from staff where active limit 1`
        const input = {
          schema: 1,
          currency: 'CHF',
          donors: [
            {
              name: 'Test',
              email,
              phone: '',
              address: '',
              language: 'de',
              terms: [{ animal, amount: '12', starts: '2024-01-02', ends: '' }],
              history: [
                { date: '2024-01-03', amount: '12', reference: 'PRIVATE-preview', purpose: 'Test' },
              ],
              refunds: [],
              certificates: [{ year: 2024, pdf: pdf.toString('base64') }],
            },
          ],
        }
        const report = await previewDonors(input, tx)
        expect(report.exceptions).toEqual([
          {
            row: 1,
            reasons: [
              'certificates.0:existing-pdf',
              'existing-donor',
              'terms.0:existing-overlap',
              'existing-reference',
            ],
          },
        ])
        expect(await tx`select from invitation_attempts where donor=${d.id}`).toHaveLength(0)
        throw rollback
      })
      .catch((e) => {
        if (e !== rollback) throw e
      })
  } finally {
    await db.end()
  }
})
