import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// The 280px website logo has a transparent gap at rows 153–159.
// Leave two pixels around the heart and cats so resizing preserves their edges.
await mkdir('static/icons', { recursive: true })
const mark = await sharp('static/logo.png')
  .extract({ left: 100, top: 85, width: 80, height: 70 })
  .png()
  .toBuffer()
for (const [file, size, ratio] of [
  ['favicon-16', 16, 1],
  ['favicon-32', 32, 1],
  ['favicon-48', 48, 1],
  ['app-192', 192, 0.92],
  ['app-512', 512, 0.92],
  ['apple-touch-icon', 180, 0.88],
  ['maskable-512', 512, 0.72],
] as const) {
  const input = await sharp(mark)
    .resize(Math.floor(size * ratio))
    .png()
    .toBuffer()
  await sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input, gravity: 'centre' }])
    .png()
    .toFile('static/icons/' + file + '.png')
}
