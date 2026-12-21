// Bundled as static text by the service worker. Never request existing draft content.
const form = document.querySelector('form')
const status = document.querySelector('[role=status]')
const token = form.dataset.token
let id = crypto.randomUUID()
form.onsubmit = async (event) => {
  event.preventDefault()
  const button = form.querySelector('button')
  button.disabled = true
  try {
    await navigator.storage?.persist?.().catch(() => false)
    const channel = new MessageChannel()
    const response = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Speicherung nicht bestätigt. Bitte erneut versuchen.')),
        30000,
      )
      channel.port1.onmessage = (e) => {
        clearTimeout(timer)
        resolve(e.data)
      }
      navigator.serviceWorker.controller.postMessage(
        { token, id, text: form.elements.note.value, files: Array.from(form.elements.media.files) },
        [channel.port2],
      )
    })
    if (response.problem) throw Error(response.problem)
    form.reset()
    id = crypto.randomUUID()
    status.textContent = 'Auf diesem Gerät gespeichert · ' + response.count + ' ausstehend'
  } catch (e) {
    status.textContent = e.message
  } finally {
    button.disabled = false
  }
}
window.addEventListener('pagehide', () => form.reset())
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
