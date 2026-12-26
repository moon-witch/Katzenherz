import { createRequire } from 'node:module'
import PDFDocument from 'pdfkit'

const fonts = createRequire(import.meta.url)
const regular = fonts.resolve('@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf')
const bold = fonts.resolve('@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf')
export function statementPdf(item: {
  id: string
  name: string
  year: number
  amount: string
  issued: string
  corrected: boolean
}) {
  const title =
    (item.corrected ? 'Korrigierte Spendenbescheinigung ' : 'Spendenbescheinigung ') + item.year
  const pdf = new PDFDocument({
    size: 'A4',
    margin: 54,
    info: { Title: title, Author: 'KatzenHerz' },
  })
  const parts: Buffer[] = []
  const result = new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
    pdf.on('data', (chunk: Buffer) => parts.push(chunk))
    pdf.on('error', reject)
    pdf.on('end', () => resolve(new Uint8Array(Buffer.concat(parts))))
  })

  pdf.roundedRect(32, 32, 531, 778, 18).lineWidth(1).stroke('#e8dfd3')
  pdf.fillColor('#a3344c').font(bold).fontSize(23).text('KatzenHerz', 60, 68)
  pdf
    .fillColor('#546157')
    .font(regular)
    .fontSize(11)
    .text(item.issued, 60, 78, { align: 'right', width: 475 })
  pdf.fillColor('#293f34').font(bold).fontSize(23).text(title, 60, 163)
  pdf.font(regular).fontSize(12).text('Ausgestellt für', 60, 271)
  pdf.fontSize(16).text(item.name, 60, 302, { width: 470 })
  pdf.roundedRect(56, 435, 483, 122, 16).fill('#edf1e8')
  pdf
    .fillColor('#293f34')
    .font(regular)
    .fontSize(12)
    .text('Bestätigte Beiträge nach Rückzahlungen', 76, 457)
  pdf
    .font(bold)
    .fontSize(26)
    .text('CHF ' + (Number(item.amount) / 100).toFixed(2), 76, 488)
  pdf.fillColor('#a3344c').fontSize(15).text('Vielen Dank für deine Unterstützung!', 60, 622)
  pdf
    .fillColor('#546157')
    .font(regular)
    .fontSize(10)
    .text('Referenz ' + item.id, 60, 751)
  pdf.end()
  return result
}
