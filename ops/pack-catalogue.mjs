// Private staging builds only. Ship the reviewed subset, never archive HTML or internal files.
import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'
const rows = JSON.parse(await readFile('ops/catalogue.json', 'utf8'))
const regional = JSON.parse(await readFile('ops/regional.json', 'utf8'))
const root = 'docs/design/assets/website/'
const files = rows.flatMap((row) =>
  row.photos.map((path) => {
    if (!/^animals\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.(?:png|jpe?g|webp)$/i.test(path))
      throw Error('Unexpected archive path ' + path)
    return root + path
  }),
)
for (const row of regional) {
  if (!row.photo) continue
  if (
    !/^locations\/(chania|peristeri)\/[\w-]+\.(jpg|jpeg|png|webp)$/i.test(row.photo) ||
    !/^[a-f0-9-]{36}$/.test(row.entry)
  )
    throw Error('Unexpected region asset')
  files.push(root + row.photo)
}
if (process.argv[2] === '--files') {
  console.log(files.join('\n'))
} else {
  const { default: sharp } = await import('sharp')
  const out = 'build/catalogue/'
  await mkdir(out, { recursive: true })
  for (const row of rows) {
    if (!/^[a-f0-9-]{36}$/.test(row.id)) throw Error('Unexpected profile ID')
    for (const [i, path] of row.photos.entries()) {
      const dest = out + row.id + '-' + i
      if (!row.cover) await copyFile(root + path, dest)
      else {
        // Extract only the photograph inside the archive's circular blog masthead.
        const image = sharp(root + path)
        const { width, height } = await image.metadata()
        if (width !== 1200 || height !== 628) throw Error('Unexpected masthead dimensions ' + path)
        await image
          .extract({ left: 185, top: 130, width: 350, height: 350 })
          .png()
          .toFile(dest + '.png')
      }
    }
  }
  for (const row of regional) if (row.photo) await copyFile(root + row.photo, out + row.entry)
  await writeFile(out + 'regional.json', JSON.stringify(regional))
  await writeFile(out + 'catalogue.json', JSON.stringify(rows))
}
