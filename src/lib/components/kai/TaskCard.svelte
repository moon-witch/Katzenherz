<script lang="ts">
  import Spelling from '$lib/components/editorial/Spelling.svelte'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import type { ProfileOptions } from '$lib/editorial/profileOptions'
  import { confirmed, selection, receipt as checkpoint } from '$lib/kai/workflow'
  import type { Message } from '$lib/kai/chat'
  import { revealTab } from '$lib/navigation/tabMotion'
  import { planTranslation } from '$lib/editorial/translation'
  import Thinking from './Thinking.svelte'
  import TaskHistory from './TaskHistory.svelte'
  import ChatLine from './ChatLine.svelte'
  import { inputs, assign, label as fieldLabel, valueOf, scopeFor } from '$lib/kai/guide'
  import type { ChatRecord, Progress } from '$lib/kai/chatRecord'
  import { recover } from '$lib/kai/chatStorage'
  import DetailNav from './DetailNav.svelte'
  import ChatGuide from './ChatGuide.svelte'
  import type { Suggestion } from '$lib/kai/dialog'
  import { tools } from '$lib/kai/kaiWork'
  import { languages } from '$lib/association'
  import { locales } from '$lib/i18n'
  import type { Locale } from '$lib/i18n'
  import { preloadData, invalidateAll } from '$app/navigation'
  import { deserialize } from '$app/forms'
  import { setContext, tick, type Component, onMount } from 'svelte'
  let {
    base,
    stamp,
    path,
    opening,
    restore,
    saveChat,
    finishChat,
    proposal,
    changed,
    visited,
    close,
  }: {
    base: string
    stamp: string
    path: string
    opening: Message[]
    restore?: ChatRecord
    saveChat: (state: ChatRecord, files: Record<string, File>) => void
    finishChat: (discard: boolean, transcript: Message[]) => Promise<void>
    proposal?: Suggestion
    changed: (v: boolean, b: boolean) => void
    visited: (path: string, subject: string) => void
    close: () => void
  } = $props()
  // Use the same typed route components, loaders and protected POST actions as direct requests.
  const modules = import.meta.glob<{ default: Component }>('/src/routes/*/admin/**/+page.svelte')
  let card = $state.raw<{ View: Component; data: Record<string, unknown>; url: URL }>()
  let filtered = $state.raw<Record<string, unknown>>()
  let guide = $state.raw<HTMLFormElement>()
  let detail = $state(false)
  let reviewingPage = $state(false)
  let started = $state(false)
  let linkToPreview = $state('')
  let label = $state('')
  let language = $state<Locale>('de')
  let image = $state(false)
  let alternatives = $state<{ id: string; location: string }[]>([])
  let conversation = $state.raw<{
    asker: string
    entries: import('$lib/account/questions').Message[]
  }>()
  let notice = $state('')
  let lines = $state<Message[]>([])
  let first = $state(true)
  let assistant = $state<ChatGuide>()
  let savedGuide = $state.raw<Progress>()
  let inputVersion = $state(0)
  let ready = $state(false)
  let stale = $state(false)
  let baseVersion = ''
  let rememberedFiles: ChatRecord['files'] = {}
  // Read-only lists and short choices stay in the conversation. Keep forms and reviews grouped.
  const reply = $derived.by(() => {
    if (!card || guide || detail || reviewingPage || linkToPreview) return false
    const path = card.url.pathname.slice(base.length)
    if (path === '/katzen/paten/nachricht') return !card.data.preview
    if (path === '/entwuerfe') return Array.isArray(card.data.drafts) && !card.data.drafts.length
    if (path === '/posteingang') return Array.isArray(card.data.items) && !card.data.items.length
    return [
      '/werkstatt/auskunft',
      '/werkstatt/wochenplan',
      '/katzen/paten',
      '/katzen/paten/details',
      '/inhalte',
    ].includes(path)
  })
  function trackStep(active: HTMLElement) {
    // At a breakpoint the transcript can reflow above the active widget.
    // Keep the widget in view without interrupting an editor reading earlier messages.
    const container = region
    let width = active.clientWidth
    let offset = active.getBoundingClientRect().top - container.getBoundingClientRect().top
    const remember = () => {
      offset = active.getBoundingClientRect().top - container.getBoundingClientRect().top
    }
    const resize = new ResizeObserver(() => {
      if (!active.clientWidth || width === active.clientWidth) return
      width = active.clientWidth
      if (offset >= -4 && offset <= 120 && !active.contains(document.activeElement)) {
        container.scrollTop +=
          active.getBoundingClientRect().top - container.getBoundingClientRect().top - offset
      }
    })
    resize.observe(active)
    container.addEventListener('scroll', remember)
    return () => {
      resize.disconnect()
      container.removeEventListener('scroll', remember)
    }
  }
  function revealStep() {
    const active = region.querySelector<HTMLElement>('.activeStep')
    if (!active) return
    revealTab(active)
    region.scrollTo({
      top:
        region.scrollTop +
        active.getBoundingClientRect().top -
        region.getBoundingClientRect().top -
        16,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  function showFields() {
    savedGuide = assistant?.snapshot()
    detail = true
    void tick().then(() => {
      revealStep()
      const panel = region.querySelector<HTMLElement>('.manual')
      panel?.querySelector<HTMLElement>('.backchat')?.focus({ preventScroll: true })
    })
  }
  // Only UI outcomes belong here. Device-local notes and recipient lists stay in the widget.
  setContext('workflowStep', (step: string, text: string) => {
    lines.push(checkpoint(step, text))
    void tick().then(revealStep)
  })
  let fromQueue = $state(false)
  const queuePath = '/werkstatt/sprachen'
  type Prepared = { version: string; patch: Record<string, string> }
  setContext(
    'reviewTranslation',
    async (path: string, version: string, patch: Record<string, string>) => {
      if (busy) return
      busy = true
      problem = ''
      try {
        await load(new URL(base + path + '?lang=de&queue=1', location.origin), null, true, {
          version,
          patch,
        })
      } catch {
        problem =
          'Diese Fassung ist nicht mehr verfügbar. Bitte öffne die Übersetzungsliste erneut.'
      } finally {
        busy = false
      }
    },
  )
  let outcome = $state('')
  let result = $state.raw<unknown>(null),
    busy = $state(false),
    problem = $state(''),
    done = $state(''),
    dirty = $state(false)
  let region: HTMLElement
  let locked = $derived(busy || dirty)
  $effect(() => changed(locked, busy))
  $effect(() => {
    if (!ready || busy || stale || !card) return
    void inputVersion
    const values: Record<string, string> = {}
    const files: Record<string, File> = {}
    if (guide)
      for (const f of inputs(guide)) {
        if (f instanceof HTMLInputElement && f.type === 'file') {
          if (f.files?.length) files[f.name] = f.files[0]
        } else if (!['confirm', 'approval', 'password', 'token', 'passkey'].includes(f.name)) {
          values[f.name] =
            f instanceof HTMLInputElement && f.type === 'checkbox'
              ? f.checked
                ? 'yes'
                : 'no'
              : f.value
        }
      }
    const order = guide?.querySelector<HTMLInputElement>('input[name=photoOrder]')
    if (order) values.photoOrder = order.value
    const progress = assistant?.snapshot() ?? savedGuide
    const route = card.url.pathname.slice(base.length) + card.url.search
    const topic =
      (values.name && [values.name, values.location].filter(Boolean).join(' · ')) ||
      values.title ||
      subjectForRecord() ||
      label ||
      (route.startsWith('?device') ? 'Zweites Gerät einrichten' : subjectFor(route))
    const snapshot: ChatRecord = {
      path: route.startsWith('/werkstatt/')
        ? route.split('?')[0] +
          new URLSearchParams(
            [...card.url.searchParams].filter(([key]) =>
              ['entity', 'slot', 'field', 'prior'].includes(key),
            ),
          )
            .toString()
            .replace(/^(.+)/, '?$1')
        : route.startsWith('/beitraege/personen')
          ? '/beitraege/personen'
          : route.startsWith('/beitraege?')
            ? '/beitraege'
            : route,
      title: topic.slice(0, 160),
      version: baseVersion,
      lines,
      guide: progress,
      values,
      files: { ...rememberedFiles },
      detail,
      done: false,
      dirty,
    }
    saveChat(JSON.parse(JSON.stringify(snapshot)), files)
  })
  function subjectForRecord() {
    const data = card?.data
    const cat = data?.cat as { name?: string; location?: string } | undefined
    if (card?.url.pathname === base + '/entwuerfe')
      return cat
        ? 'Timeline · ' + (cat.name ?? 'Mitfutter-Katze') + ' · ' + cat.location
        : 'Paten-Entwürfe'
    if (cat?.location && card?.url.pathname.startsWith(base + '/entwuerfe/'))
      return 'Update · ' + (cat.name ?? 'Mitfutter-Katze') + ' · ' + cat.location
    const copy = (data?.content ?? (data?.draft as { content?: unknown })?.content) as
      { name?: string; location?: string; title?: string } | undefined
    return copy?.name ? [copy.name, copy.location].filter(Boolean).join(' · ') : copy?.title
  }
  function subjectFor(route: string) {
    if (route.startsWith('/werkstatt/'))
      return tools[route.split('?')[0].split('/')[2] as keyof typeof tools] ?? 'Redaktion'
    return route.split('?')[0].split('/').filter(Boolean)[0] || 'Redaktion'
  }
  // Only draft-saving operations may be invoked by the switch prompt.
  function draftForm() {
    return region?.querySelector<HTMLFormElement>('form[action^="?/save"],form[action="?/propose"]')
  }
  export function usesAI() {
    if (!card) return busy ? undefined : false
    if (!card.data.canSuggest) return false
    const section = card.url.pathname.slice(base.length)
    if (section === queuePath) return true
    if (card.data.offerCoat && card.data.step === 'review' && !card.data.approval) return true
    if (!guide) return false
    if (section.startsWith('/entwuerfe/')) {
      // The recipient can change without loading a new task.
      void inputVersion
      return (
        guide.querySelector<HTMLInputElement | HTMLSelectElement>('[name=recipient]')?.value ===
        'shared'
      )
    }
    return scopeFor(section) !== 'clarify' || section.endsWith('/seite')
  }
  export function canSave() {
    return !!draftForm() && !busy
  }
  const options = $state<ProfileOptions>({ location: [], personality: [] })
  setContext('profileOptions', options)
  let initial: FormData | undefined
  let priorCopy: unknown
  setContext('previousCopy', () => priorCopy)
  function receipt(form: HTMLFormElement, body: FormData): Message {
    const entries = inputs(form)
      .filter((f) => {
        if (!initial || f.type === 'file') return !!valueOf(f)
        return body.get(f.name) !== initial.get(f.name)
      })
      .map((f) => ({
        label: fieldLabel(f),
        value: f.type === 'file' ? 'Datei ausgewählt' : valueOf(f) || 'Entfernt',
      }))
    if (body.has('photoOrder') && body.get('photoOrder') !== initial?.get('photoOrder'))
      entries.push({ label: 'Fotoreihenfolge', value: 'Das erste Foto ist das Titelbild.' })
    const names = entries.map((e) => e.label)
    return {
      role: 'assistant',
      local: true,
      step: 'Entwurf gespeichert',
      text: names.length
        ? 'Du hast Änderungen für ' + new Intl.ListFormat('de').format(names) + ' entworfen.'
        : 'Dein Entwurf ist bereit zur Prüfung.',
      entries,
    }
  }
  let translating = $state(false)
  let translationProblem = $state('')
  let targeted = $state<string[]>([])
  let automatic = $state(true)
  let manual = false
  function saveManually() {
    manual = true
    try {
      draftForm()?.requestSubmit()
    } finally {
      manual = false
    }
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
      lines.push(
        note
          ? checkpoint('Notiz gespeichert', 'Als private Notiz gespeichert.')
          : checkpoint('Entwurf aktualisiert', 'Entwurf gespeichert. Bitte erneut prüfen.'),
      )
      await load(card.url)
    }
  })
  function infoForTranslation(data: Record<string, unknown>) {
    const page = data as { draft?: { content?: { de?: string[] } }; live?: { de?: string[] } }
    return page.draft?.content?.de ?? page.live?.de ?? []
  }
  function local(url: URL) {
    return (
      url.origin === location.origin &&
      (url.pathname === base || url.pathname.startsWith(base + '/'))
    )
  }
  async function load(url: URL, form: unknown = null, picked = false, prepared?: Prepared) {
    if (!local(url)) throw Error()
    const parts = url.pathname.slice(base.length).split('/').filter(Boolean)
    // Match static pages before dynamic siblings, as SvelteKit does.
    const entry = Object.entries(modules)
      .sort(
        ([a], [b]) =>
          a.split('/admin/')[1].split('[').length - b.split('/admin/')[1].split('[').length,
      )
      .find(([key]) => {
        const route = key.split('/admin/')[1].split('/').slice(0, -1)
        return (
          route.length === parts.length &&
          route.every((v, i) => v.startsWith('[') || parts[i] === v)
        )
      })
    if (!entry) throw Error()
    if (fromQueue && card?.url.pathname === url.pathname && !url.pathname.endsWith(queuePath))
      url.searchParams.set('queue', '1')
    const source = card?.url.searchParams.get('optionsFrom')
    if (source && card?.url.pathname === url.pathname && !url.searchParams.has('optionsFrom'))
      url.searchParams.set('optionsFrom', source)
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
    if (prepared) {
      const d = response.data
      const current = d.version || d.draft?.version || d.base || d.live?.id
      if (current !== prepared.version) throw Error('Stale')
    }
    fromQueue = url.searchParams.has('queue')
    ready = false
    filtered = undefined
    savedGuide = undefined
    rememberedFiles = {}
    first = !started
    if (first) lines = opening.slice()
    if (card && (card.url.pathname !== url.pathname || picked)) {
      // Keep the transcript visible, but do not pass a previous record to a writing request.
      lines = lines.map((line) => ({ ...line, local: true }))
      detail = false
      if (!card.url.pathname.endsWith('/neu')) priorCopy = undefined
    }
    const selected = selection(url.pathname.slice(base.length) + url.search)
    if (selected && (picked || (first && !restore && !lines.at(-1)?.step))) lines.push(selected)
    started = true
    guide = undefined
    reviewingPage = false
    linkToPreview = notice = ''
    result = form
    if (response.data.options && parts[0] === 'katzen')
      Object.assign(options, response.data.options)
    card = { View: component.default, url, data: { ...response.data, assistant: true } }
    label = ''
    const record =
      response.data.cat ??
      (parts.length ? undefined : response.data.drafts?.[0]) ??
      response.data.content
    const subject = record?.name && record?.location ? record.name + ' · ' + record.location : ''
    visited(url.pathname.slice(base.length) + url.search, subject)
    dirty = false
    await tick()
    const info = response.data
    const version = info.version ?? info.draft?.version
    const section = url.pathname.slice(base.length)
    baseVersion = JSON.stringify([version, info.head, info.base, info.row?.version, info.draft?.id])
    const pageDraft = section.startsWith('/seiten/') && !!info.draft
    if (
      version &&
      (pageDraft || (info.step === 'preview' && parts[0] !== 'katzen') || info.step === 'review')
    ) {
      const preview = new URL(url)
      preview.searchParams.delete('assistant')
      preview.searchParams.delete('step')
      preview.searchParams.set('vorschau', version)
      linkToPreview = preview.pathname + preview.search
    }
    const input =
      draftForm() ??
      region.querySelector<HTMLFormElement>('form[action="?/review"]:has([name=message])')
    initial = input ? new FormData(input) : undefined
    translationProblem = ''
    if (input) {
      language = info.lang ?? 'de'
      targeted = language !== 'de' ? (url.searchParams.get('translate')?.split('-') ?? []) : []
      if (first || picked) automatic = !fromQueue && !targeted.length
      image = !!(info.asset || info.draft?.photo || info.draft?.image || info.draft?.video)
      label = subject || region.querySelector('.original h1')?.textContent?.trim() || 'Entwurf'
      if (section === '/katzen/neu') label = 'Katze anlegen'
      if (section === '/inhalte/neu') label = 'Blogeintrag schreiben'
      if (section === '/aktionen/neu') label = 'Spendenaktion anlegen'
      if (info.section) label = info.section + ' · ' + language
      conversation =
        section.startsWith('/posteingang/') && info.row && info.entries
          ? { asker: info.row.email, entries: info.entries }
          : undefined
      if (info.row) label = 'Privat · ' + info.row.name + ' · ' + info.row.location
      if (first && restore) {
        if (restore.version !== baseVersion) {
          stale = true
        } else {
          savedGuide = restore.guide
          detail = restore.detail
          rememberedFiles = restore.files
          for (const f of inputs(input)) {
            if (f instanceof HTMLInputElement && f.type === 'file') {
              const ref = restore.files[f.name]
              if (ref) {
                try {
                  const dt = new DataTransfer()
                  dt.items.add(await recover(ref))
                  f.files = dt.files
                  f.dispatchEvent(new Event('change', { bubbles: true }))
                } catch {
                  notice =
                    'Anhang nur auf dem ursprünglichen Gerät verfügbar. Bitte erneut auswählen.'
                  if (savedGuide) savedGuide = { ...savedGuide, current: f.name, list: false }
                }
              }
            } else if (Object.hasOwn(restore.values, f.name)) assign(f, restore.values[f.name])
          }
          const order = input.querySelector<HTMLInputElement>('input[name=photoOrder]')
          if (order && restore.values.photoOrder) assign(order, restore.values.photoOrder)
          dirty = !!restore.dirty
        }
      }
      if (prepared) {
        const entries = inputs(input)
        const edits = Object.entries(prepared.patch).map(([name, value]) => ({
          field: entries.find((f) => f.name === name),
          value,
        }))
        if (!edits.length || edits.some((e) => !e.field || typeof e.value !== 'string'))
          throw Error('Missing fields')
        for (const edit of edits) assign(edit.field!, edit.value)
        language =
          locales.find(
            (lang) =>
              lang !== 'de' && edits.some((edit) => edit.field?.name.startsWith(lang + '-')),
          ) ?? 'de'
        automatic = false
        dirty = true
        lines.push(
          checkpoint(
            'Übersetzung vorbereitet',
            'Prüfe die Sprachfassungen. Erst nach deiner Freigabe werden sie veröffentlicht.',
          ),
        )
      }
      guide = input
      if (
        !prepared &&
        pageDraft &&
        !targeted.length &&
        !detail &&
        (!first || (!proposal && !savedGuide))
      )
        reviewingPage = true
    }
    await tick()
    ready = section !== '/offline' && !!(input || linkToPreview || lines.length)
    if (!guide || reviewingPage || detail) revealStep()
    else region.scrollTop = 0
  }
  async function follow(url: URL, anchor: HTMLElement | null = null) {
    // A saved quick review contains approval only. Never bypass discard on editable forms.
    const recheck =
      anchor?.hasAttribute('data-refresh-audience') &&
      card?.url.pathname === url.pathname &&
      card.data.step === 'review' &&
      url.searchParams.get('step') === 'review'
    const prior = recheck
      ? (card?.data.quick as { count: number; emails: number } | undefined)
      : undefined
    if (
      busy ||
      (dirty && !prior && !(await confirmAction(anchor, 'Ungespeicherte Eingaben verwerfen?')))
    )
      return
    if (url.pathname === base && !url.search) {
      close()
      return
    }
    busy = true
    problem = done = ''
    try {
      const picked =
        !!card &&
        (card.url.pathname !== url.pathname ||
          [
            'task',
            'event',
            'post',
            'revision',
            'entity',
            'field',
            'prior',
            'q',
            'days',
            'kind',
            'lang',
          ].some((key) => url.searchParams.get(key) !== card?.url.searchParams.get(key)))
      await load(
        url,
        prior
          ? {
              previousAudience: {
                count: prior.count,
                emails: prior.emails,
                version: (card?.data.draft as { version: string }).version,
              },
            }
          : null,
        picked,
      )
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
    void follow(url, a)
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
    const savedStep = form === draftForm() && guide ? receipt(form, body) : undefined
    if (form.method.toLowerCase() === 'get') {
      action.search = ''
      body.forEach((v, k) => action.searchParams.append(k, String(v)))
      const search = form.querySelector<HTMLInputElement>('input[type=search][name=q]')
      if (search) {
        // Keep this widget mounted so the next keystroke and caret stay in the input.
        const view = card
        const value = search.value
        const fresh = new URL(action)
        fresh.searchParams.set('_card', crypto.randomUUID())
        try {
          const response = await preloadData(fresh.href)
          if (card !== view || search.value !== value || !search.isConnected) return
          if (
            response.type !== 'loaded' ||
            response.status !== 200 ||
            !response.data?.editor ||
            response.data.stamp !== stamp
          )
            throw Error()
          filtered = { ...response.data, assistant: true }
          problem = ''
        } catch {
          if (card === view && search.value === value)
            problem = 'Suche fehlgeschlagen. Bitte erneut versuchen.'
        }
        return
      }
      dirty = false
      await follow(action)
      return
    }
    if (
      action.search.startsWith('?/discard') &&
      !(await confirmAction(
        event.submitter ?? form,
        'Entwurf verwerfen? Die veröffentlichte Seite bleibt unverändert.',
      ))
    )
      return
    busy = true
    problem = done = ''
    try {
      if (form === draftForm() && initial && card.data.canSuggest && automatic) {
        const plan = planTranslation(card.url.pathname.slice(base.length), body, initial)
        translationProblem = ''
        if (plan && manual) plan.apply()
        else if (plan) {
          translating = true
          const current = card
          try {
            const res = await fetch('/api/admin/translations', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(plan.input),
              redirect: 'error',
            })
            if (!res.ok) {
              translationProblem =
                res.status === 429
                  ? 'Zu viele Anfragen. Bitte später erneut versuchen.'
                  : res.status === 400
                    ? 'Bitte prüfe den Text auf sensible Angaben und Links.'
                    : 'Die Übersetzung ist gerade nicht verfügbar.'
              return
            }
            plan.apply(await res.json())
          } catch {
            translationProblem = 'Die Übersetzung konnte nicht geladen werden.'
            return
          } finally {
            translating = false
          }
          if (current !== card || !form.isConnected) return
        }
      }
      const response = await fetch(action, {
        method: 'POST',
        body,
        headers: { accept: 'application/json', 'x-sveltekit-action': 'true', 'x-kai': 'draft' },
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
      const command =
        body.has('quick') && action.search === '?/review'
          ? 'publish'
          : (action.search.match(/^\?\/(\w+)/)?.[1] ?? 'default')
      const area = card.url.pathname.slice(base.length).split('/')[1] ?? ''
      if (command === 'review' && area === 'posteingang') priorCopy = card.data.draft
      if (savedStep) {
        priorCopy =
          card.data.content ?? (card.data.draft as { content?: unknown } | undefined)?.content
        lines.push(savedStep)
      } else if (
        command === 'review' &&
        action.search === '?/review' &&
        form.querySelector('.approval')
      ) {
        lines.push({
          role: 'assistant',
          step: 'Prüfung abgeschlossen',
          entries: locales.map((lang) => ({
            label: languages[lang],
            value: body.get(lang) === 'fallback' ? 'Deutsch mit Hinweis' : 'Fassung geprüft',
          })),
          text:
            area === 'katzen'
              ? 'Alle Angaben und Sprachen geprüft. Du kannst das Profil jetzt freigeben.'
              : 'Du hast alle Sprachfassungen und Angaben bestätigt. Prüfe jetzt die Vorschau.',
          local: true,
        })
      } else {
        const step = confirmed(area, command, body)
        if (step) lines.push(step)
      }
      dirty = false
      const terminal = ['erase', 'publish', 'send', 'discard', 'close', 'approve'].includes(command)
      if (fromQueue && next.type === 'redirect') {
        const dest = new URL(next.location, card.url)
        if (local(dest) && !terminal) {
          dest.searchParams.set('queue', '1')
          next.location = dest.href
        }
      }
      if (terminal) {
        ready = false
        await finishChat(command === 'discard', JSON.parse(JSON.stringify(lines)))
      }
      if (fromQueue && command === 'publish') {
        if (next.type === 'redirect') {
          const dest = new URL(next.location, card.url)
          if (dest.origin === location.origin) outcome = dest.href
        }
        guide = undefined
        card = undefined
        done = 'Veröffentlicht.'
        await invalidateAll()
        return
      }
      if (command === 'erase') {
        card = undefined
        done = 'Das Profil wurde endgültig gelöscht.'
        await invalidateAll()
        return
      }
      await invalidateAll()
      if (finish) {
        if (next.type === 'redirect') {
          const dest = new URL(next.location, card.url)
          if (local(dest)) await load(dest)
        }
        finish()
        return
      }
      if (next.type === 'redirect') {
        const dest = new URL(next.location, card.url)
        if (!local(dest)) {
          guide = undefined
          card = undefined
          if (dest.origin === location.origin) outcome = dest.href
          done = 'Vorgang abgeschlossen.'
          await tick()
          revealStep()
        } else await load(dest)
      } else await load(card.url, next.data)
    } catch {
      problem = 'Stand nicht bestätigt. Bitte vor einem neuen Versuch den Verlauf prüfen.'
    } finally {
      busy = false
    }
  }
  function management(data: Record<string, unknown>, path: string) {
    const d = data as {
      draft?: { version?: string; published?: string }
      version?: string
      base?: string
      live?: { open?: boolean }
      withdrawVersion?: string
    }
    const actions: { path: string; label: string }[] = []
    const draft = path.startsWith('/katzen/')
      ? d.version
      : !d.draft?.published
        ? d.draft?.version
        : null
    if (draft && !path.startsWith('/posteingang/'))
      actions.push({ path: '/werkstatt/entwuerfe?entity=' + draft, label: 'Entwurf verwerfen' })
    if (d.withdrawVersion)
      actions.push({
        path: '/werkstatt/ruecknahme?entity=' + d.withdrawVersion,
        label: 'Geschichte archivieren',
      })
    if (path.startsWith('/aktionen/') && d.live?.open)
      actions.push({ path: path + '?manage=1', label: 'Aktion abschliessen' })
    if (path.startsWith('/katzen/') && d.base)
      actions.push({ path: path + '?step=delete', label: 'Profil löschen' })
    return actions.map((a) => ({ ...a, path: base + a.path }))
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
    inputVersion++
    if (e.target instanceof HTMLInputElement && e.target.name === 'name') {
      const name = e.target.value.trim().toLowerCase()
      const roster = card?.data.roster as
        { name: string; id: string; location: string }[] | undefined
      alternatives =
        roster
          ?.filter((c) => c.id !== card?.data.id && c.name.toLowerCase() === name)
          .map(({ id, location }) => ({ id, location })) ?? []
    }
    if (
      e.target instanceof Element &&
      e.target.closest('form[method=post]:not([name=note])') &&
      !(e.target instanceof HTMLSelectElement && !e.target.name) &&
      !e.target.closest('.picker')
    )
      dirty = true
  }}
  onchange={() => inputVersion++}
  onclick={link}
  onkeydown={keys}
  onsubmitcapture={submit}
  data-sveltekit-preload-data="off"
>
  {#if card?.url.searchParams.get('optionsFrom') && card.url.pathname.startsWith(base + '/katzen/')}
    <a
      class="backchat"
      href={base +
        '/werkstatt/auswahl?entity=' +
        encodeURIComponent(card.url.searchParams.get('optionsFrom')!)}
      >Zurück zu den betroffenen Profilen</a
    >
  {/if}
  {#if !card && !problem && !done}
    {#each opening as line, i (i)}<ChatLine {line} />{/each}
    <Thinking />
  {:else if busy}<Thinking />{/if}
  {#if translating}<p role="status">
      Ich übersetze den Entwurf ins Schweizer Hochdeutsch, Englische und Griechische …
    </p>{/if}
  {#if translationProblem}<div class="next">
      <p role="alert">{translationProblem} Der Entwurf wurde noch nicht gespeichert.</p>
      <button onclick={() => draftForm()?.requestSubmit()}>Erneut versuchen</button><button
        onclick={saveManually}>Ohne automatische Übersetzung speichern</button
      >
    </div>{/if}
  {#if problem}<p role="alert">{problem}</p>{/if}
  {#if fromQueue}
    <button
      type="button"
      class="backchat"
      onclick={() => follow(new URL(base + queuePath, location.origin))}
      >Zurück zur Übersetzungsliste</button
    >
  {/if}
  {#if done}
    <TaskHistory {lines} />
    <div class="activeStep reply" role="status">
      {done}
      {#if outcome}<a href={outcome} target="_blank" rel="noopener">Ergebnis ansehen</a>{/if}
    </div>
  {/if}
  {#if stale}
    <section class="next">
      <strong>Der Entwurf hat eine neuere Fassung.</strong>
      <p>
        Deine früheren Angaben wurden nicht übertragen. Öffne die aktuelle Fassung über Aufgaben.
      </p>
    </section>
    <TaskHistory {lines} />
  {:else if card}
    {#if !guide || detail || reviewingPage}
      <TaskHistory {lines} />
    {/if}
    {#key card}
      <div
        {@attach trackStep}
        class={[
          'activeStep',
          {
            reply,
            kaiWidget: !reply && (!guide || detail || reviewingPage),
            embedded: guide && !detail && !reviewingPage,
            manual: guide && detail && !reviewingPage,
          },
        ]}
      >
        {#if linkToPreview && !(card.data.quick as { count: number } | null)?.count && (!guide || detail || reviewingPage)}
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
        {#if guide && detail && !reviewingPage}
          <div class="tools">
            <DetailNav form={guide} />
            {#if language === 'de' && card.data.canSuggest && !card.url.pathname.includes('/posteingang')}
              <label class="auto">
                <input type="checkbox" bind:checked={automatic} disabled={busy} />
                <span
                  >Automatisch übersetzen<small
                    >OpenAI · Nur öffentliche Texte und gemeinsame Paten-Updates</small
                  ></span
                >
              </label>
            {/if}
          </div>
        {/if}
        <div
          class={['original', { reviewingPage }]}
          inert={translating}
          hidden={!!guide && !detail && !reviewingPage}
        >
          <card.View data={filtered ?? card.data} form={result} />
          {#if guide && detail && !reviewingPage}<Spelling form={guide} {language} {busy} />{/if}
        </div>
      </div>
      {#if guide && !detail && !reviewingPage}
        <ChatGuide
          manage={management(card.data, card.url.pathname.slice(base.length))}
          bind:this={assistant}
          resume={savedGuide}
          form={guide}
          {conversation}
          path={card.url.pathname.slice(base.length)}
          title={label}
          {language}
          {targeted}
          original={infoForTranslation(card.data)}
          {automatic}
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
  .activeStep.embedded {
    display: contents;
  }
  .activeStep :global(.paper) {
    margin-block: 8px;
    box-shadow: none;
  }
  .activeStep.reply {
    margin-block: 10px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  .taskcard .reply :global(.paper) {
    padding: 0;
    background: none;
    border: 0;
    box-shadow: none;
  }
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
    padding-block: 8px;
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
    container-type: inline-size;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 8px 12px;
    flex: 1;
    min-height: 0;
    scroll-padding-bottom: 60px;
  }
  .activeStep :global(:is(h1, h2, h3)) {
    line-height: 1.24;
    margin-block: 4px 8px;
  }
  .activeStep :global(p) {
    line-height: 1.45;
    margin-block: 6px;
  }
  .activeStep
    :global(:is(input:not([type='checkbox'], [type='radio'], [type='hidden']), select, textarea)) {
    font-size: max(16px, var(--kh-size-body));
    padding-block: 8px;
    min-height: 44px;
  }
  .activeStep :global(details:not(.form-section, .work details) > summary) {
    display: list-item;
    list-style-position: inside;
    color: var(--kh-palette-berry);
    padding-block: 8px;
  }
  .activeStep :global(summary) {
    cursor: pointer;
    min-height: 44px;
    align-content: center;
  }
  .activeStep :global(:is([role='alert'], [role='status'])) {
    overflow-wrap: anywhere;
  }
  .taskcard :global(h1),
  .taskcard :global(h1 em) {
    font-size: var(--kh-size-card);
  }
  .taskcard :global(h2),
  .taskcard :global(h2 em) {
    font-size: var(--kh-size-entry);
  }
  .taskcard :global(.paper) {
    padding: 10px;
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
  .activeStep.manual {
    padding: 12px;
  }
  .manual:has(.tools :global(select)) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .manual:has(.tools :global(select)) .tools {
    display: contents;
  }
  .manual:has(.tools :global(select)) :is(.next, .auto, .original) {
    grid-column: 1/-1;
  }
  @container (min-width: 356px) {
    .manual:has(.tools :global(select)) {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
    }
  }
  .manual .backchat {
    width: auto;
    padding: 4px 0;
    text-align: left;
    margin: 0;
    font-size: var(--kh-size-label);
  }
  .manual .backchat:focus:not(:focus-visible) {
    outline: none;
  }
  .tools {
    display: grid;
    gap: 10px;
    margin-bottom: 14px;
  }
  .auto {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    border-radius: 14px;
    background: var(--kh-palette-mist);
    padding: 12px;
    cursor: pointer;
    line-height: 1.35;
    font-weight: 800;
    font-size: var(--kh-size-body);
  }
  .auto input,
  .manual .original :global(input[type='checkbox']) {
    flex: 0 0 22px;
    width: 22px;
    height: 22px;
    margin: 0;
    padding: 0;
    accent-color: var(--kh-palette-berry);
  }
  .auto small {
    display: block;
    font-size: var(--kh-size-small);
    font-weight: 500;
    margin-top: 3px;
  }
  .manual .original {
    line-height: 1.5;
    font-size: var(--kh-size-body);
  }
  .manual .original :global(h1),
  .manual .original :global(h1 em) {
    font-size: var(--kh-size-entry);
    margin: 8px 0 12px;
  }
  .manual .original :global(form:is([action^='?/save'], [action='?/propose'])),
  .manual .original :global(form :is(.columns, .split, section)) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    width: 100%;
    margin: 0;
    min-width: 0;
  }
  .manual .original :global(form .paper),
  .manual .original :global(form.paper:not([action='?/review'])) {
    background: transparent;
    padding: 0;
    border: 0;
    box-shadow: none;
  }
  .manual .original :global(form h2:not(summary > h2)),
  .manual .original :global(form legend) {
    font: 850 var(--kh-size-lead)/1.35 var(--kh-family-body, sans-serif);
    letter-spacing: normal;
    margin: 6px 0 0;
    padding-top: 10px;
    border-top: 1px solid var(--kh-border-divider);
    scroll-margin-top: 12px;
  }
  .manual .original :global(form label:not([hidden], .pickers label)) {
    display: grid;
    gap: 4px;
    grid-template-columns: minmax(0, 1fr);
    font-weight: 750;
    min-width: 0;
    line-height: 1.4;
    margin: 0;
  }
  .manual .original :global(form label:not([hidden]):has(input[type='checkbox'])) {
    display: flex;
    align-items: center;
    padding: 10px;
    background: white;
    border: 1px solid var(--kh-border-divider);
    border-radius: 12px;
    gap: 10px;
    min-height: 44px;
    cursor: pointer;
  }
  .manual
    .original
    :global(form :is(input:not([type='checkbox'], [type='hidden']), textarea, select)) {
    margin: 0;
    font: inherit;
    font-weight: 500;
    font-size: var(--kh-size-body);
    color: inherit;
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border-radius: 12px;
    background-color: white;
  }
  .manual .original :global(form select) {
    padding-right: 40px;
  }
  .manual .original :global(textarea) {
    line-height: 1.55;
    resize: vertical;
    max-height: 42dvh;
  }
  .manual .original :global(input[type='file']::file-selector-button) {
    color: var(--kh-palette-berry);
    background: var(--kh-palette-cream);
    font: inherit;
    font-weight: 750;
    border: none;
    padding: 7px;
    border-radius: 8px;
  }
  .manual .original :global(details:not([hidden], .form-section)) {
    position: static;
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
    box-shadow: none;
    padding: 0 12px;
    background: white;
  }
  .manual .original :global(details:not(.form-section) > summary) {
    display: list-item;
    font-size: var(--kh-size-body);
    font-weight: 800;
    cursor: pointer;
    padding-block: 12px;
    min-height: 44px;
    color: var(--kh-palette-berry);
  }
  .manual .original :global(details[open] > label) {
    margin: 12px 0;
  }
  .manual .original :global(form img) {
    width: 100%;
    height: auto;
    max-height: 210px;
    object-fit: contain;
    transform: none;
    border: 0;
    border-radius: 12px;
    margin: 0;
  }
  .manual .original :global(form small) {
    color: #496054;
    font-size: var(--kh-size-small);
    line-height: 1.5;
  }
  .manual .original :global(form button:not([type='button'])) {
    margin-block: 6px;
  }
  .manual .original :global(.finance nav) {
    position: static;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 0;
    margin: 10px 0;
  }
  .manual .original :global(.finance nav a) {
    font-size: var(--kh-size-label);
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 6px 10px;
    border-radius: 12px;
    background: white;
  }
  .manual .original :global(.finance nav a[aria-current]) {
    background: var(--kh-palette-mist);
    color: inherit;
    text-decoration: none;
  }
</style>
