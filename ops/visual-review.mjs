// Run after KH_VISUAL=1 pnpm e2e. Captures contain disposable test records.
// Keep everything in .local, outside the app, source archive and Docker context.
import { readFile, readdir, mkdir, copyFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const root = '.local/visual-review'
const ref = '../../docs/design/screens/'
const map = await readFile('docs/design/screen-map.md', 'utf8')
const ids = [...map.matchAll(/^\| ([a-z]+) \| \//gm)].map((m) => m[1])
if (new Set(ids).size !== 46) throw Error('Check screen-map.md')
const core = new Set(['home', 'stack', 'profile', 'checkout', 'dashboard', 'admin'])
const pending = new Set(['imports', 'settings'])
const files = (await readdir('test-results', { recursive: true })).filter((f) =>
  f.includes('-chromium/'),
)
const sources = {
  offline: 'paused',
  login: 'anmelden',
  cases: 'renewalCase',
  campaign: 'campaignLive',
}
await mkdir(root, { recursive: true })
const sections = []
for (const id of ids) {
  const prototype = core.has(id) ? id + '.html' : 'site.html?view=' + id
  const parts = [
    '<section id="' + id + '"><h2><a href="' + ref + prototype + '">' + id + '</a></h2>',
  ]
  if (pending.has(id)) parts.push('<p>Application route pending</p>')
  else
    for (const [w, h] of [
      [1440, 960],
      [390, 844],
    ]) {
      const name = id + '-' + w + '.png'
      const matches = files.filter((f) => f.endsWith('/' + (sources[id] ?? id) + w + '.png'))
      const source =
        matches.find((f) => f.startsWith(id === 'home' ? 'association-' : 'editor-')) ?? matches[0]
      if (!source) throw Error('Missing capture ' + name)
      const input = 'test-results/' + source
      const meta = await sharp(input).metadata()
      if (meta.width !== w || meta.height !== h) throw Error('Wrong viewport ' + source)
      await copyFile(input, root + '/' + name)
      parts.push(
        '<div class="pair" style="max-width:' +
          2 * w +
          'px">' +
          [ref + name, name]
            .map(
              (src, i) =>
                '<a href="' +
                src +
                '">' +
                (i ? 'Implementation' : 'Approved') +
                ' · ' +
                w +
                ' × ' +
                h +
                '<img loading="lazy" alt="' +
                id +
                '" width="' +
                w +
                '" height="' +
                h +
                '" src="' +
                src +
                '"></a>',
            )
            .join('') +
          '</div>',
      )
    }
  sections.push(parts.join('') + '</section>')
}
const menu = ids.map((id) => '<a href="#' + id + '">' + id + '</a>').join(' ')
await writeFile(
  root + '/index.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>KatzenHerz visual review</title>
<style>body{font:16px/1.6 system-ui;background:#fffbf5;color:#293f34;margin:3%}nav{word-spacing:1em}a{color:#a3344c}img{display:block;width:100%;height:auto}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:20px}section{border-bottom:1px solid #deded2}</style>
<h1>KatzenHerz visual review</h1><p>Local synthetic data. Select a screen title to try its prototype or an image for full size.</p>
<nav>${menu}</nav>${sections.join('')}</html>`,
)
console.log(ids.length - pending.size, 'paired screens in', root + '/index.html')
