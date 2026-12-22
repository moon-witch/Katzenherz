<script lang="ts">
  import type { Message } from './chat'
  import Thinking from './Thinking.svelte'
  import ChatGuide from './ChatGuide.svelte'
  import type { Suggestion } from './dialog'
  import type { Locale } from './i18n'
  import { preloadData, invalidateAll } from '$app/navigation'
  import { deserialize } from '$app/forms'
  import { setContext, tick, type Component, onMount } from 'svelte'
  let {
    base,
    stamp,
    path,
    opening,
    proposal,
    changed,
    visited,
    close,
  }: {
    base: string
    stamp: string
    path: string
    opening: Message[]
    proposal?: Suggestion
    changed: (v: boolean, b: boolean) => void
    visited: (path: string, subject: string) => void
    close: () => void
  } = $props()
  // Use the same typed route components, loaders and protected POST actions as direct requests.
  const modules = import.meta.glob<{ default: Component }>('/src/routes/*/admin/**/+page.svelte')
  let card = $state.raw<{ View: Component; data: Record<string, unknown>; url: URL }>()
  let guide = $state.raw<HTMLFormElement>()
  let detail = $state(false)
  let reviewingPage = $state(false)
  let started = $state(false)
  let linkToPreview = $state('')
  let label = $state('')
  let language = $state<Locale>('de')
  let image = $state(false)
  let alternatives = $state<string[]>([])
  let conversation = $state('')
  let notice = $state('')
  let lines = $state<Message[]>([])
  let first = $state(true)
  function showFields() {
    detail = true
    void tick().then(() => {
      region.scrollTop = 0
    })
  }
  let outcome = $state('')
  let result = $state.raw<unknown>(null),
    busy = $state(false),
    problem = $state(''),
    done = $state(''),
    dirty = $state(false)
  let region: HTMLElement
  let locked = $derived(busy || dirty)
  $effect(() => changed(locked, busy))
  // Only draft-saving operations may be invoked by the switch prompt.
  function draftForm() {
    return region?.querySelector<HTMLFormElement>('form[action^="?/save"],form[action="?/propose"]')
  }
  export function canSave() {
    return !!draftForm() && !busy
  }
  let onSaved: (() => void) | undefined
  export function saveThen(next: () => void) {
    const form = draftForm()
    if (!form || !form.reportValidity() || busy || !navigator.onLine) return
    onSaved = next
    form.requestSubmit()
    onSaved = undefined
  }
  setContext('refreshTask', async (note: boolean) => {
    if (card) {
      await invalidateAll()
      await load(card.url)
      done = note ? 'Als private Notiz gespeichert.' : 'Entwurf gespeichert. Bitte erneut prüfen.'
    }
  })
  function local(url: URL) {
    return (
      url.origin === location.origin &&
      (url.pathname === base || url.pathname.startsWith(base + '/'))
    )
  }
  async function load(url: URL, form: unknown = null) {
    if (!local(url)) throw Error()
    const parts = url.pathname.slice(base.length).split('/').filter(Boolean)
    const entry = Object.entries(modules).find(([key]) => {
      const route = key.split('/admin/')[1].split('/').slice(0, -1)
      return (
        route.length === parts.length && route.every((v, i) => v.startsWith('[') || parts[i] === v)
      )
    })
    if (!entry) throw Error()
    const fresh = new URL(url)
    fresh.searchParams.set('_card', crypto.randomUUID())
    const [component, response] = await Promise.all([entry[1](), preloadData(fresh.href)])
    if (
      response.type !== 'loaded' ||
      response.status !== 200 ||
      !response.data?.editor ||
      response.data.stamp !== stamp
    )
      throw Error()
    first = !started
    if (first) lines = opening.slice()
    else if (
      card?.url.pathname !== url.pathname &&
      !(card?.url.pathname.endsWith('/neu') && card.data.id === url.pathname.split('/').at(-1))
    )
      lines = []
    started = true
    guide = undefined
    reviewingPage = false
    linkToPreview = notice = ''
    result = form
    card = { View: component.default, url, data: { ...response.data, assistant: true } }
    const record = response.data.cat ?? response.data.drafts?.[0] ?? response.data.content
    const subject = record?.name && record?.location ? record.name + ' · ' + record.location : ''
    visited(url.pathname.slice(base.length) + url.search, subject)
    dirty = false
    await tick()
    const info = response.data
    const version = info.version ?? info.draft?.version
    const section = url.pathname.slice(base.length)
    const pageDraft = section.startsWith('/seiten/') && !!info.draft
    if (version && (pageDraft || info.step === 'preview' || info.step === 'review')) {
      const preview = new URL(url)
      preview.searchParams.delete('assistant')
      preview.searchParams.delete('step')
      preview.searchParams.set('vorschau', version)
      linkToPreview = preview.pathname + preview.search
    }
    const input =
      draftForm() ??
      region.querySelector<HTMLFormElement>('form[action="?/review"]:has([name=message])')
    if (input) {
      language = info.lang ?? 'de'
      image = !!(info.asset || info.draft?.photo || info.draft?.image || info.draft?.video)
      label = subject || region.querySelector('.original h1')?.textContent?.trim() || 'Entwurf'
      if (section === '/katzen/neu') label = 'Katze anlegen'
      if (section === '/inhalte/neu') label = 'Geschichte schreiben'
      if (section === '/aktionen/neu') label = 'Spendenaktion anlegen'
      if (info.section) label = info.section + ' · ' + language
      conversation = info.row ? (info.entries?.at(-1)?.body ?? '') : ''
      if (info.row) label = 'Privat · ' + info.row.name + ' · ' + info.row.location
      guide = input
      if (pageDraft && !detail && (!first || !proposal)) reviewingPage = true
    }
    region.scrollTop = 0
  }
  async function follow(url: URL) {
    if (busy || (dirty && !confirm('Ungespeicherte Eingaben verwerfen?'))) return
    if (url.pathname === base && !url.search) {
      close()
      return
    }
    busy = true
    problem = done = ''
    try {
      await load(url)
    } catch {
      problem = 'Aufgabe nicht verfügbar. Verbindung und Anmeldung prüfen.'
    } finally {
      busy = false
    }
  }
  onMount(() => {
    void follow(new URL(base + path, location.origin))
  })
  function link(event: MouseEvent) {
    const a = event.target instanceof Element ? event.target.closest('a') : null
    if (
      !a ||
      !card ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      a.hasAttribute('download')
    )
      return
    const url = new URL(a.getAttribute('href')!, card.url)
    if (!local(url) || a.target === '_blank') return
    event.preventDefault()
    void follow(url)
  }
  async function submit(event: SubmitEvent) {
    const form = event.target
    if (
      !(form instanceof HTMLFormElement) ||
      !form.closest('.original') ||
      !card ||
      card.url.pathname.endsWith('/offline') ||
      ['note', 'revise'].includes(form.name)
    )
      return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (busy || !navigator.onLine) {
      if (!busy) problem = 'Offline · Speichern pausiert'
      return
    }
    const action = new URL(form.getAttribute('action') || card.url.href, card.url)
    if (!local(action)) return
    const finish = form === draftForm() ? onSaved : undefined
    const body = new FormData(form, event.submitter)
    if (form.method.toLowerCase() === 'get') {
      action.search = ''
      body.forEach((v, k) => action.searchParams.append(k, String(v)))
      dirty = false
      await follow(action)
      return
    }
    if (action.search.startsWith('?/discard') && !confirm('Entwurf verwerfen?')) return
    busy = true
    problem = done = ''
    try {
      const response = await fetch(action, {
        method: 'POST',
        body,
        headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
        redirect: 'error',
      })
      const next = deserialize(await response.text())
      if (next.type === 'failure') {
        result = next.data
        const failure = next.data as { message?: string; problem?: string } | undefined
        notice = failure?.message ?? failure?.problem ?? 'Bitte Eingaben und Stand prüfen.'
        if (!next.data) problem = 'Bitte Eingaben und Stand prüfen.'
        await tick()
        region.querySelector('[role=alert]')?.scrollIntoView({ block: 'nearest' })
        return
      }
      if (next.type === 'error') throw Error()
      dirty = false
      await invalidateAll()
      if (finish) {
        finish()
        return
      }
      if (next.type === 'redirect') {
        const dest = new URL(next.location, card.url)
        if (!local(dest)) {
          card = undefined
          if (dest.origin === location.origin) outcome = dest.href
          done = 'Vorgang abgeschlossen.'
        } else await load(dest)
      } else await load(card.url, next.data)
    } catch {
      problem = 'Stand nicht bestätigt. Bitte vor einem neuen Versuch den Verlauf prüfen.'
    } finally {
      busy = false
    }
  }
  function keys(e: KeyboardEvent) {
    if (
      e.key === 'Enter' &&
      e.target instanceof HTMLButtonElement &&
      e.target.form?.matches(
        '[action="?/publish"],[action="?/send"],[action="?/close"],[action="?/record"]',
      )
    )
      e.preventDefault()
    if (
      e.key === 'Enter' &&
      e.target instanceof HTMLInputElement &&
      e.target.form?.method === 'post'
    )
      e.preventDefault()
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (native links and forms retain keyboard controls) -->
<div
  class={['taskcard', { guided: guide && !detail && !reviewingPage }]}
  data-path={(card?.url.pathname ?? '') + (card?.url.search ?? '')}
  bind:this={region}
  aria-busy={busy}
  oninput={(e) => {
    if (e.target instanceof HTMLInputElement && e.target.name === 'name') {
      const name = e.target.value.trim().toLowerCase()
      const roster = card?.data.roster as
        { name: string; id: string; location: string }[] | undefined
      alternatives =
        roster
          ?.filter((c) => c.id !== card?.data.id && c.name.toLowerCase() === name)
          .map((c) => c.location + ' · ' + c.id.slice(-8)) ?? []
    }
    if (e.target instanceof Element && e.target.closest('form[method=post]:not([name=note])'))
      dirty = true
  }}
  onclick={link}
  onkeydown={keys}
  onsubmitcapture={submit}
  data-sveltekit-preload-data="off"
>
  {#if !card && !problem && !done}
    {#each opening as line, i (i)}<p>{line.text}</p>{/each}
    <Thinking />
  {:else if busy}<Thinking />{/if}
  {#if problem}<p role="alert">{problem}</p>{/if}
  {#if done}<p role="status">{done}</p>
    {#if outcome}<a class="action" href={outcome}>Ergebnis ansehen</a>{/if}{/if}
  {#if card}
    {#key card}
      {#if linkToPreview && (!guide || detail || reviewingPage)}
        <section class="next">
          <strong>Entwurf · nur für die Redaktion</strong>
          <a href={linkToPreview} target="_blank" rel="noopener">Vorschau der Seite öffnen ↗</a>
          <small>Prüfe die Darstellung und kehre für die Freigabe hierher zurück.</small>
        </section>
      {/if}
      {#if guide && (detail || reviewingPage)}<button
          class="backchat"
          onclick={() => {
            detail = false
            reviewingPage = false
          }}>Zurück zum Gespräch</button
        >{/if}
      <div class={['original', { reviewingPage }]} hidden={!!guide && !detail && !reviewingPage}>
        <card.View data={card.data} form={result} />
      </div>
      {#if guide && !detail && !reviewingPage}
        <ChatGuide
          form={guide}
          {conversation}
          path={card.url.pathname.slice(base.length)}
          title={label}
          {language}
          ai={!!card.data.canSuggest}
          bind:lines
          proposal={first ? proposal : undefined}
          hasPhoto={image}
          {busy}
          {notice}
          duplicates={alternatives}
          dirty={() => (dirty = true)}
          details={showFields}
        />
      {/if}
    {/key}
  {/if}
</div>

<style>
  .original[hidden] {
    display: none;
  }
  .reviewingPage :global(.finance > :is(.switch, a, h1, nav, details, form[action='?/propose'])) {
    display: none;
  }
  .taskcard.guided {
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .next {
    display: grid;
    gap: 8px;
    background: var(--kh-palette-mist);
    border-radius: 16px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .next a,
  .backchat {
    color: var(--kh-palette-rose);
    padding: 10px 0;
    text-decoration: underline;
    min-height: 44px;
    background: transparent;
    box-shadow: none;
  }
  .taskcard {
    overflow: auto;
    overscroll-behavior: contain;
    padding: 16px;
    flex: 1;
    min-height: 0;
    scroll-padding-bottom: 60px;
  }
  .taskcard :global(h1),
  .taskcard :global(h1 em) {
    font-size: 30px;
  }
  .taskcard :global(h2),
  .taskcard :global(h2 em) {
    font-size: 24px;
  }
  .taskcard :global(.paper) {
    padding: 14px;
  }
  .taskcard :global(.columns),
  .taskcard :global(.split),
  .taskcard :global(.finance) {
    grid-template-columns: 100%;
    margin: 0;
    max-width: 100%;
    min-width: 0;
  }
  .taskcard :global(img),
  .taskcard :global(video) {
    max-width: 100%;
  }
  .taskcard :global(input),
  .taskcard :global(select),
  .taskcard :global(textarea) {
    min-width: 0;
    max-width: 100%;
  }
  .taskcard :global(.bottom) {
    position: static;
  }
  .taskcard :global(.composer) {
    max-width: 100%;
    position: static;
  }
</style>
