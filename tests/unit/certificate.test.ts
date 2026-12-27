import { test, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { certificatePdf } from '../../src/lib/server/supporters/certificate'
import { classify } from '../../src/lib/kai/workspace'
import { operationPath } from '../../src/lib/kai/operations'

test('certificate upload is distinct from the yearly review', () => {
  expect(classify('Spendenbescheinigung hochladen')).toBe('certificate')
  expect(classify('Ich möchte eine Spendenquittung hinterlegen')).toBe('certificate')
  expect(operationPath('Zeige die Spendenbescheinigungen')).toBe('/beitraege/jahresabschluss')
})
test('manual certificates require a readable PDF with pages, without scripts or attachments', async () => {
  const file = (bytes: Uint8Array) =>
    new File([new Uint8Array(bytes)], 'certificate.pdf', { type: 'application/pdf' })
  expect(await certificatePdf(file(Buffer.from('%PDF-1.4\n%%EOF')))).toBeUndefined()
  expect(await certificatePdf(file(new Uint8Array(5242881)))).toBeUndefined()
  const doc = await PDFDocument.create()
  doc.addPage()
  const data = await doc.save()
  expect(await certificatePdf(file(data))).toEqual(Buffer.from(data))
  doc.addJavaScript('hello', 'void 0')
  expect(await certificatePdf(file(await doc.save()))).toBeUndefined()
  const attachment = await PDFDocument.create()
  attachment.addPage()
  await attachment.attach(data, 'second.pdf')
  expect(await certificatePdf(file(await attachment.save()))).toBeUndefined()
})
