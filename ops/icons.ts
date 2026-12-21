import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// Preserve the complete approved mark, including the lettering. The maskable
// canvas keeps the entire artwork within the centre 80% diameter circle.
await mkdir('static/icons', { recursive: true })
const mark = await sharp('static/logo.png')
  .flatten({ background: 'white' })
  .trim({ background: 'white', threshold: 1 })
  .png()
  .toBuffer()
for (const [file, size, ratio] of [
  ['app-192', 192, 0.86],
  ['app-512', 512, 0.86],
  ['apple-touch-icon', 180, 0.82],
  ['maskable-512', 512, 0.65],
] as const) {
  const input = await sharp(mark)
    .resize(Math.floor(size * ratio))
    .png()
    .toBuffer()
  await sharp({ create: { width: size, height: size, channels: 3, background: 'white' } })
    .composite([{ input, gravity: 'centre' }])
    .removeAlpha()
    .png()
    .toFile('static/icons/' + file + '.png')
}
