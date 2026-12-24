// Rebuild the approved selection for public use. Keep the archive and source metadata out of the web root.
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
const sources = {
  azhar: 'animals/azhar/c8e41572-1300-4949-b33c-fc62e90202c9.jpg',
  cali: 'animals/cali/41c1ce45-6e0e-48f5-862c-569142c74636.jpg',
  amber: 'animals/amber/20a4355d-f85c-4566-9cd4-995c1e322790.jpg',
  pirate: 'animals/pirate/64aaa4a8-dda6-4cdc-9b5e-34c5b60dfdb0.jpg',
  team: 'locations/chania/074a63c2-b444-4dfc-94df-cbe67a0e8e9c.jpg',
  chania: 'locations/chania/1282a6e4-b516-4f17-823a-cb47c3b0faa0.jpg',
  peristeri: 'locations/peristeri/2dd0f196-d174-4dfd-97f1-ad2d52aed3b3.jpg',
  onkel: 'animals/onkel/25f2fa4c-977b-4071-959e-52b36d49bae9.jpg',
  dora: 'animals/pirate/619b707c-e9ed-4cb3-9b6c-51b3f3c3ef87.jpg',
}
await mkdir('static/photos', { recursive: true })
for (const [name, file] of Object.entries(sources)) {
  await sharp('docs/design/assets/website/' + file)
    .rotate()
    .resize({ width: 1280, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toFile('static/photos/' + name + '.webp')
}
