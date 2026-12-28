// An opaque stamp binds the rendered document to one session and privilege level.
// Every protected request still checks its own permissions on the server.
export function guard(stamp: string, retry: string, offline: string) {
  const channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('kh-session')
  channel?.postMessage(stamp)
  if (!stamp) return { destroy: () => channel?.close(), check: undefined }
  let sequence = 0
  let leaving = false
  const cover = document.createElement('div')
  cover.className = 'session-cover'
  const button = document.createElement('button')
  button.textContent = retry
  button.onclick = () => void check()
  const message = document.createElement('p')
  message.textContent = offline
  cover.append(message, button)
  if (location.pathname.endsWith('/admin/offline')) {
    const capture = document.createElement('a')
    capture.href = '/launch'
    capture.textContent = 'Offline erfassen →'
    cover.append(capture)
  }
  function lock() {
    document.documentElement.classList.add('session-locked')
    for (const clip of document.querySelectorAll('video')) clip.pause()
  }
  function unlock() {
    document.documentElement.classList.remove('session-locked')
    cover.remove()
  }
  unlock()
  async function check() {
    if (leaving || document.hidden) return
    const current = ++sequence
    try {
      const response = await fetch('/api/session', {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok) throw Error()
      const result = await response.json()
      if (current !== sequence || leaving || document.hidden) return
      if (result.stamp === stamp) unlock()
      else {
        leaving = true
        lock()
        location.replace('/launch')
      }
    } catch {
      if (current === sequence && !leaving) {
        lock()
        document.body.append(cover)
      }
    }
  }
  function resume() {
    lock()
    void check()
  }
  function hide() {
    leaving = true
    ++sequence
    lock()
  }
  if (channel)
    channel.onmessage = (event) => {
      if (event.data !== stamp) resume()
    }
  const events = new AbortController()
  const options = { signal: events.signal }
  window.addEventListener('pagehide', hide, options)
  document.addEventListener('visibilitychange', resume, options)
  window.addEventListener('online', check, options)
  window.addEventListener('focus', check, options)
  navigator.serviceWorker?.addEventListener('controllerchange', resume, options)
  const timer = setInterval(check, 15000)
  if (document.hidden) lock()
  else void check()
  function destroy() {
    ++sequence
    clearInterval(timer)
    events.abort()
    channel?.close()
    cover.remove()
    if (!leaving) unlock()
  }
  return { check, destroy }
}
