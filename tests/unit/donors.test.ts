import { test, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { previewDonors } from '../../ops/checks/donors'
const term = { animal: crypto.randomUUID(), amount: '25,50', starts: '2025-01-01', ends: '' }
const transfer = { date: '2025-01-01', purpose: 'Food', amount: '125.50', reference: 'ABC' }
const refund = { reference: 'return', against: 'abc', date: '2025-01-02', amount: '2.25' }
const donor = {
  name: 'Private name',
  email: 'Member@example.test',
  phone: '',
  address: '',
  language: 'de',
  terms: [term],
  history: [transfer],
  refunds: [refund],
  certificates: [],
}
const preview = (...donors: unknown[]) =>
  previewDonors({ schema: 1, currency: 'CHF', donors }, undefined, '2026-01-01')
test('valid private preview nets documented refunds without disclosing identity', async () => {
  const report = await preview(donor)
  expect(report).toMatchObject({ netRappen: '12325', exceptions: [], targetChecked: false })
  expect(JSON.stringify(report)).not.toContain('example.test')
})
test('identity, references, duplicate transfers, overlaps and malformed fields', async () => {
  const report = await preview(
    donor,
    { ...donor, email: ' member@example.test ', terms: [term, term] },
    { ...donor, history: [{ ...transfer, amount: '1.234' }] },
    { ...donor, terms: [{ ...term, starts: '2027-01-01' }] },
  )
  expect(report.netRappen).toBeNull()
  expect(report.exceptions[0].reasons).toEqual(
    expect.arrayContaining(['duplicate-identity', 'duplicate-reference', 'duplicate-transfer']),
  )
  expect(report.exceptions[1].reasons).toContain('terms.1:overlap')
  expect(report.exceptions[2].reasons).toContain('history.0.amount:invalid')
  expect(report.exceptions[3].reasons).toContain('terms.0:invalid-term')
  expect(JSON.stringify(report)).not.toContain('example.test')
})
test('cross-year, cumulative over-refund and orphan refunds require review', async () => {
  const report = await preview({
    ...donor,
    refunds: [
      refund,
      { ...refund, reference: 'b', amount: '124', date: '2026-01-01' },
      { ...refund, reference: 'c', against: 'unknown' },
    ],
  })
  expect(report.exceptions[0].reasons).toEqual([
    'refunds.1:cross-year-review',
    'refunds.1:excess-refund',
    'refunds.2:unmatched-refund',
  ])
})
test('certificate parser rejects invalid data, repeated years and reused files', async () => {
  const doc = await PDFDocument.create()
  doc.addPage()
  const file = { year: 2025, pdf: await doc.saveAsBase64() }
  expect((await preview({ ...donor, certificates: [file] })).exceptions).toEqual([])
  const report = await preview({
    ...donor,
    certificates: [file, file, { year: 2024, pdf: 'YQ==' }],
  })
  expect(report.exceptions[0].reasons).toEqual([
    'certificate-conflict',
    'reused-pdf',
    'certificates.2:missing-year-evidence',
    'certificates.2:invalid-pdf',
  ])
})
