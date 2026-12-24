// Keep the native search input and the Enter shortcut. Wait for IME composition
// and consecutive keystrokes to finish before filtering or fetching results.
export function liveSearch(run?: (value: string) => void) {
  return (input: HTMLInputElement) => {
    let timer: ReturnType<typeof setTimeout>
    const events = new AbortController()
    const { signal } = events
    const reset = () => clearTimeout(timer)
    function search() {
      reset()
      if (run) run(input.value)
      else input.form?.requestSubmit()
    }
    function schedule(event: Event) {
      reset()
      if (!(event instanceof InputEvent && event.isComposing)) timer = setTimeout(search, 300)
    }
    input.addEventListener('input', schedule, { signal })
    input.addEventListener('compositionend', schedule, { signal })
    input.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault()
          search()
        }
      },
      { signal },
    )
    input.form?.addEventListener('submit', reset, { signal })
    return () => {
      reset()
      events.abort()
    }
  }
}
