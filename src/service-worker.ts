/// <reference lib="webworker" />
import { activeScope, capture, localIds } from './lib/offline/drafts'
import script from './lib/offline/shell.js?raw'
import { install } from './lib/navigation/install'
import { isLocale } from './lib/i18n'

// The two offline documents must work without the app stylesheet or web fonts.
// Mirror the body and account title from design-tokens.json.
const offlineType = `body{font:500 1rem/1.55 system-ui,sans-serif}
h1{font:400 clamp(2rem,1.625rem + 1.75vw,3rem)/1.06 Georgia,serif;letter-spacing:-.045em}`

const worker = self as unknown as ServiceWorkerGlobalScope

const capturePath = /^\/(?:launch|(?:(?:de|de-CH|en|el)\/)?admin\/offline)$/
worker.addEventListener('message', (event) => {
  const source = event.source
  const port = event.ports[0]
  if (!port || !source || !('url' in source) || !capturePath.test(new URL(source.url).pathname))
    return
  event.waitUntil(
    (async () => {
      try {
        const scope = await activeScope()
        const { token, id, text, files } = event.data
        if (
          !scope ||
          token !== scope.token ||
          typeof text !== 'string' ||
          !Array.isArray(files) ||
          !/^[a-f0-9-]{36}$/.test(id)
        )
          throw Error()
        await capture(scope, text, files, id)
        port.postMessage({
          count: await localIds(scope)
            .then((ids) => ids.length)
            .catch(() => null),
        })
      } catch {
        port.postMessage({
          problem:
            'Nicht gespeichert. Zugang, Speicher und Dateigrösse prüfen. Originale behalten.',
        })
      }
    })(),
  )
})
async function offline() {
  const scope = await activeScope().catch(() => undefined)
  if (scope) {
    const count = await localIds(scope)
      .then((ids) => ids.length)
      .catch(() => 'Anzahl unbekannt ·')
    const nonce = crypto.randomUUID()
    return new Response(
      `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <title>Offline · KatzenHerz</title><style>${offlineType}body{background:#fffbf5;color:#17382e;margin:4vh auto;width:min(92%,710px)}em,a{color:#aa304c}form{background:white;border:1px solid #e8dfd3;border-radius:22px;padding:5%;box-shadow:0 5px 16px #674d3110}input,textarea,button{box-sizing:border-box;font:inherit;width:100%;margin:8px 0 18px;border:1px solid #bba994;border-radius:14px;padding:12px}button{background:#a3344c;color:white;border:0;border-radius:30px;font-weight:bold}label{font-weight:bold}</style>
 <main><h1>Paten-Update <em>offline</em></h1><p role="status">${count} ausstehend · Vorhandene Notizen sind offline gesperrt. Neue Notizen bleiben auf diesem Gerät.</p>
 <form data-token="${scope.token}" autocomplete="off"><label>Notiz<textarea rows="4" name="note" required maxlength="8000"></textarea></label>
 <label>Foto oder Video hinzufügen<input name="media" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"></label>
 <button>Auf diesem Gerät speichern</button>
 <small>Optional je ein Foto und Video bis 8 MiB. Originale behalten.</small></form>
 <p>Wieder online? Öffne deine Notiz, wähle die Katze und übertrage das Update als privaten Entwurf. Es wird erst nach deiner Freigabe veröffentlicht.</p><p><a href="/admin/offline?assistant=1">Offline-Uploads öffnen →</a></p></main><script nonce="${nonce}">${script}</script></html>`,
      {
        headers: {
          'content-type': 'text/html;charset=utf-8',
          'cache-control': 'no-store',
          'content-security-policy':
            "default-src 'none'; script-src 'nonce-" +
            nonce +
            "'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
        },
      },
    )
  }

  const language = worker.navigator.language
  const lang = isLocale(language) ? language : language.split('-')[0]
  const locale = isLocale(lang) ? lang : 'de'
  const t = install[locale]
  // Only static strings from the bundled catalogue. No cached responses,
  // client messages, cookies, account identifiers or draft data are read.
  return new Response(
    `<!doctype html>
<html lang="${locale}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>KatzenHerz · Offline</title>
<style>
${offlineType}
body{background:#fffbf5;color:#293f34;
margin:0 auto;max-width:30rem;padding:calc(12vh + env(safe-area-inset-top)) max(6%,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(6%,env(safe-area-inset-left));overflow-wrap:anywhere}
a{display:inline-block;background:#a3344c;color:white;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:32px}
a:focus-visible{outline:3px solid #293f34;outline-offset:4px}
</style>
<main><h1>KatzenHerz</h1><p role="status">${t.offline}</p><a href="/launch">${t.retry} →</a></main>
</html>`,
    {
      status: 503,
      headers: {
        'content-type': 'text/html;charset=utf-8',
        'cache-control': 'no-store',
        'content-security-policy':
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
      },
    },
  )
}

// Only the launch and offline capture routes may receive a local shell. Exclude
// explicit links, payment returns, protected media and every mutation.
worker.addEventListener('fetch', (event) => {
  const { request } = event
  if (
    request.method !== 'GET' ||
    request.mode !== 'navigate' ||
    new URL(request.url).origin !== worker.location.origin ||
    !capturePath.test(new URL(request.url).pathname)
  )
    return
  event.respondWith(fetch(request, { cache: 'no-store' }).catch(offline))
})
