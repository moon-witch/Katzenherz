/// <reference lib="webworker" />
import { install } from './lib/install'
import { isLocale } from './lib/i18n'

const worker = self as unknown as ServiceWorkerGlobalScope

function offline() {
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
body{background:#fffbf5;color:#293f34;font:1.15rem/1.5 system-ui,sans-serif;
margin:0 auto;max-width:30rem;padding:calc(12vh + env(safe-area-inset-top)) max(6%,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(6%,env(safe-area-inset-left));overflow-wrap:anywhere}
h1{font:2.6rem Georgia,serif}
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

// Only a cold start can receive the neutral shell. Let the browser handle
// explicit links, payment returns, protected media and every mutation.
worker.addEventListener('fetch', (event) => {
  const { request } = event
  if (
    request.method !== 'GET' ||
    request.mode !== 'navigate' ||
    request.url !== worker.location.origin + '/launch'
  )
    return
  event.respondWith(fetch(request, { cache: 'no-store' }).catch(offline))
})
