<script lang="ts">
  import '$lib/motion/workspace.css'
  import { operationPath } from '$lib/kai/operations'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { liveSearch } from '$lib/navigation/liveSearch'
  import { activity } from '$lib/editorial/activity'
  import { money } from '$lib/giving'
  import { tools } from '$lib/kai/kaiWork'
  import { asksForHelp } from '$lib/kai/capabilities'
  import TaskTopics from '$lib/components/kai/TaskTopics.svelte'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import { tabStrip, revealTab } from '$lib/navigation/tabMotion'
  import { page } from '$app/state'
  import { pushState, afterNavigate, invalidate } from '$app/navigation'
  import { tick, onMount, setContext, untrack } from 'svelte'
  import {
    assistantName,
    assistantLabel,
    classify,
    removalTarget,
    profileRemoval,
    unsupportedRequest,
    hideProfile,
    lookupTitle,
    editsCat,
    galleryRequest,
    identify,
    tasks,
    intents,
    views,
    type Intent,
  } from '$lib/kai/workspace'
  import { askOpenAI, sensitive, unavailable, type Suggestion } from '$lib/kai/dialog'
  import { sections, association } from '$lib/association'
  import { onDestroy } from 'svelte'
  import { ChatStorage } from '$lib/kai/chatStorage'
  import { ConversationJobs, ConversationJournal } from '$lib/kai/lifecycle'
  import type { ChatRecord, Summary, Saved } from '$lib/kai/chatRecord'
  import OpenTasks from '$lib/components/kai/OpenTasks.svelte'
  import ChatLine from '$lib/components/kai/ChatLine.svelte'
  import Thinking from '$lib/components/kai/Thinking.svelte'
  import { enter, contextOf, followChat, taskCount, type Message } from '$lib/kai/chat'
  import Icon from '$lib/Icon.svelte'
  import { scrollPanelTo } from '$lib/motion/scroll'
  import { matchesWords } from '$lib/kai/capabilities'
  import TaskCard from '$lib/components/kai/TaskCard.svelte'
  import { when } from '$lib/giving'
  import { mediaURL, placeholderIcon } from '$lib/profile'
  setContext('resumeKai', (id: string) => resume(id))
  setContext('noteDrafts', new Map<string, string>())
  let { data, children } = $props()
  let base = $derived(data.prefix + '/admin')
  let segment = $derived(data.path.split('/')[2] ?? '')
  let context = $derived(data.path.slice(6) + data.search)
  let category = $derived(
    segment === 'uebernahme'
      ? 'beitraege'
      : ['gedenken'].includes(segment)
        ? 'katzen'
        : ['seiten', 'entwuerfe', 'aktionen', 'instagram', 'offline'].includes(segment)
          ? 'inhalte'
          : segment,
  )
  let heading = $derived(views.find((v) => v[0] === category)?.[1] ?? 'Heute')
  let cat = $derived(data.roster.find((c) => data.path === '/admin/katzen/' + c.id))
  let section = $derived(sections.find((key) => data.path === '/admin/seiten/' + key))
  let destination = $derived(
    cat
      ? cat.name + ' · ' + cat.location
      : section
        ? association.de.nav[section]
        : segment === 'gedenken'
          ? 'Lebensstatus'
          : segment === 'aktionen'
            ? 'Spendenaktionen'
            : segment === 'entwuerfe'
              ? 'Entwürfe'
              : segment === 'instagram'
                ? 'Instagram'
                : segment === 'offline'
                  ? 'Offline-Uploads'
                  : heading,
  )
  const inviteTitle = $derived(
    page.data.management ? tasks.invitations.label : tasks.migration.label,
  )
  const trail = $derived.by(() => {
    const d = page.data as {
      draft?: { content?: { title?: string } }
      live?: { title?: string }
      content?: { name: string; location: string }
      row?: { name: string; location: string }
      cat?: { name: string; location: string }
      item?: { currency: string; method: string; rappen: number }
      subject?: { action: string; title: string }
      items?: { title: string; number: number }[]
      detail?: boolean
      entity?: string
    }
    const animal =
      segment === 'posteingang' ? d.row : segment === 'katzen' ? (cat ?? d.content) : d.cat
    const name =
      animal && [animal.name || 'Mitfutter-Katze', animal.location].filter(Boolean).join(' · ')
    const item = data.path.split('/')[3]
    const latest = d.items?.[0]
    const parts: (string | undefined | null)[] = (() => {
      switch (segment) {
        case 'inhalte':
          return [
            'Inhalte',
            'Geschichten',
            d.draft?.content?.title || (item === 'neu' ? 'Neue Geschichte' : undefined),
          ]
        case 'aktionen':
          return [
            'Inhalte',
            'Aktionen',
            d.live?.title ||
              d.draft?.content?.title ||
              (item === 'neu' ? 'Neue Aktion' : undefined),
          ]
        case 'entwuerfe':
          return ['Inhalte', 'Entwürfe', name]
        case 'offline':
          return ['Inhalte', 'Uploads']
        case 'instagram':
          return ['Inhalte', 'Instagram']
        case 'seiten':
          return ['Inhalte', 'Webseiten', section && association.de.nav[section]]
        case 'katzen':
          return ['Katzen', name || (item === 'neu' ? 'Neues Profil' : undefined)]
        case 'gedenken':
          return ['Katzen', data.path.endsWith('/seite') ? 'Gedenkseite' : 'Lebensstatus', name]
        case 'posteingang':
          return ['Posteingang', name]
        case 'uebernahme':
          return ['Beiträge', inviteTitle]
        case 'beitraege':
          return [
            'Beiträge',
            d.item && d.item.method + ' · ' + money(data.locale, d.item.rappen, d.item.currency),
          ]
        case 'verlauf':
          return [
            'Verlauf',
            d.subject
              ? activity(d.subject.action).label
              : page.url.searchParams.get('view') === 'activity'
                ? 'Meine Aktivitäten'
                : d.entity
                  ? 'Alle Versionen'
                  : 'Freigaben',
            d.subject?.title ||
              ((d.detail || d.entity) && latest
                ? latest.title + (d.detail && latest.number ? ' · Version ' + latest.number : '')
                : undefined),
          ]
        case 'werkstatt':
          return ['Kai', tools[item as keyof typeof tools]]
        default:
          return [destination]
      }
    })()
    return parts.filter(Boolean).join(' → ')
  })
  // Detail views own their localized titles. An embedded Kai task must never
  // replace the title of the route behind it.
  const tabTitle = $derived.by(() => {
    const item = data.path.split('/')[3]
    if (item && ['katzen', 'aktionen', 'inhalte'].includes(segment)) {
      if (page.url.searchParams.has('vorschau')) return 'Vorschau · ' + destination
      if (segment === 'inhalte' && item === 'neu') return 'Neue Geschichte'
      return null
    }
    if (segment === 'uebernahme') return inviteTitle
    if (segment === 'werkstatt') return tools[item as keyof typeof tools] ?? 'Kai'
    if (segment === 'inhalte') return 'Geschichten'
    if (segment === 'entwuerfe') return item ? 'Paten-Update' : 'Paten-Entwürfe'
    return destination
  })
  let narrow = $state(false),
    shown = $state(false),
    offline = $state(false),
    wide = $state(false)
  let panel: HTMLDialogElement, button: HTMLButtonElement
  let mode = $state<
    'start' | 'queue' | 'all' | 'work' | 'select' | 'pages' | 'clarify' | 'history'
  >('start')
  let lastMode = 'start'
  $effect(() => {
    if (shown && mode !== lastMode) {
      revealTab(panel.querySelector<HTMLElement>(':scope > .body, :scope > .work:not([hidden])'))
    }
    if (mode !== lastMode) stopError = ''
    if (!shown || mode !== lastMode) meaning = null
    if (!shown || mode !== lastMode || !showHelp) help = null
    lastMode = mode
  })
  let text = $state(''),
    query = $state(''),
    intent = $state<Intent>('update')
  let pinned = $state(''),
    actual = $state(''),
    subject = $state(''),
    locked = $state(false),
    sending = $state(false),
    pendingPath = $state(''),
    generation = $state(0),
    message = $state('')
  let proposal = $state<Suggestion>(),
    pinnedProposal = $state<Suggestion>(),
    lines = $state<Message[]>([]),
    pinnedLines = $state<Message[]>([]),
    thinking = $state(false)
  const jobs = new ConversationJobs()
  onDestroy(() => jobs.cancel())
  function cancel() {
    jobs.cancel()
    thinking = false
  }
  async function generate(input: string) {
    const job = jobs.begin()
    message = ''
    mode = 'clarify'
    thinking = true
    const history = contextOf(lines)
    lines.push({ role: 'user', text: input })
    try {
      const answer = await askOpenAI(
        {
          scope: 'clarify',
          instruction: input,
          consent: true,
          language: 'de',
          previous: '',
          history,
          focus: '',
        },
        job,
      )
      if (!jobs.current(job)) return
      if (answer.intent === 'clarify') {
        lines.push({
          role: 'assistant',
          text: answer.question || 'Um welche öffentliche Seite geht es?',
        })
        return
      }
      choose(answer.intent, answer.subject || input, answer)
    } catch (e) {
      if (jobs.current(job)) {
        message = e instanceof Error ? e.message : 'Bitte erneut versuchen.'
        mode = 'all'
      }
    } finally {
      if (jobs.current(job)) cancel()
    }
  }
  let selected = $state<string[]>([])
  let matches = $derived(
    data.roster.filter(
      (c) =>
        (!selected.length || selected.includes(c.id)) &&
        matchesWords(query, c.name, c.location, c.id.slice(-8)),
    ),
  )

  let favorites = $state<Intent[]>([])
  const keyForPins = $derived('kh-favorites:' + data.preferenceKey)
  $effect(() => {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem(keyForPins) ?? '[]')
      if (Array.isArray(ids))
        favorites = [
          ...new Set(ids.filter((id) => typeof id === 'string' && Object.hasOwn(tasks, id))),
        ].slice(0, 4)
    } catch {
      favorites = []
    }
  })
  function favorite(id: Intent) {
    favorites = favorites.includes(id)
      ? favorites.filter((value) => value !== id)
      : [id, ...favorites].slice(0, 4)
    try {
      localStorage.setItem(keyForPins, JSON.stringify(favorites))
    } catch {
      /* Session only */
    }
  }
  let resumeItem = $state<Summary>()
  $effect(() => {
    if (!shown || mode !== 'start') return
    let active = true
    resumeItem = undefined
    void journal
      .list()
      .then((rows) => {
        if (active) resumeItem = rows.find((row) => !row.done)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  })
  let starters = $derived<Intent[]>(
    cat
      ? ['update', 'profile', 'capture']
      : category === 'posteingang'
        ? ['reply']
        : category === 'beitraege'
          ? ['payment', 'migration', 'invitations']
          : category === 'inhalte'
            ? ['story', 'campaign', 'page', 'instagram']
            : category === 'verlauf'
              ? ['restore']
              : ['newCat', 'update', 'instagram', 'page'],
  )
  let activeCard = $state<TaskCard>()
  let showHelp = $derived(
    mode === 'work'
      ? !offline && activeCard?.usesAI()
      : data.canSuggest && !['select', 'pages', 'history'].includes(mode),
  )
  let help = $state<'hover' | 'open' | null>(null)
  let meaning = $state<'hover' | 'open' | null>(null)
  let meaningArea = $state<HTMLSpanElement>()
  let keyboardFocus = false
  let helpArea = $state<HTMLSpanElement>()
  function dismissHelp(event: Event) {
    if (event.type === 'pointerdown') {
      keyboardFocus = false
      if (
        shown &&
        !narrow &&
        event.target instanceof Element &&
        !event.target.closest('dialog,[popover]') &&
        !button.contains(event.target)
      )
        minimise()
    }
    if (meaning && meaningArea && !event.composedPath().includes(meaningArea)) meaning = null
    if (help && helpArea && !event.composedPath().includes(helpArea)) help = null
  }
  let restore = $state.raw<ChatRecord>()
  let saved = $state('')
  let status = $derived(saved === 'Gespeichert' ? 'Chat gespeichert' : 'Chat wird gespeichert …')
  let issue = $state('')
  let chats = $state<Summary[]>([])
  let finished = $state(false)
  let ongoing = $derived(chats.filter((chat) => !chat.done))
  let completed = $derived(chats.filter((chat) => chat.done))
  let loading = $state(false)
  let transcript = $state.raw<ChatRecord>()
  const journal = new ConversationJournal(
    new ChatStorage(untrack(() => data.stamp)),
    (value) => (saved = value),
  )
  function retain(record: ChatRecord, files: Record<string, File>) {
    untrack(() => {
      if (!journal.writer) journal.writer = journal.begin()
      journal.writer.put(record, files)
    })
  }
  async function finishChat(discard: boolean, transcript?: Message[]) {
    ended = true
    await journal.writer?.finish(discard, transcript)
  }
  $effect(() => {
    if (!['clarify', 'select', 'pages', 'all', 'start'].includes(mode) || (!lines.length && !text))
      return
    const initial: ChatRecord = {
      path: '',
      title: (lines[0]?.text || text || 'Neue Unterhaltung').slice(0, 100),
      detail: false,
      values: {},
      files: {},
      version: '',
      lines,
      done: false,
      start: {
        mode: mode as NonNullable<ChatRecord['start']>['mode'],
        text,
        intent,
        query,
        selected,
        proposal,
        message,
      },
    }
    const state = JSON.parse(JSON.stringify(initial))
    untrack(() => {
      journal.starter ??= journal.begin()
      journal.starter.put(state)
    })
  })
  const flush = () => journal.flush()
  // Older chats can carry the route segment instead of a human-readable title.
  function historyTitle(title: string) {
    return (
      views.find(([path]) => path === title)?.[1] ??
      Object.values(tasks).find((task) => task.path === '/' + title)?.label ??
      (title === 'seiten' ? 'Webseiten' : title === 'gedenken' ? 'Lebensstatus' : title)
    )
  }
  async function historyList() {
    cancel()
    loading = true
    issue = ''
    transcript = undefined
    mode = 'history'
    try {
      if (!(await flush())) issue = 'Nicht alle Eingaben sind gesichert.'
      chats = (await journal.list()).map((chat) => ({ ...chat, title: historyTitle(chat.title) }))
      finished = !ongoing.length && completed.length > 0
    } catch {
      issue = 'Verlauf nicht erreichbar. Bitte Verbindung prüfen.'
    } finally {
      loading = false
    }
  }
  async function resume(id: string) {
    if (loading || sending) return
    cancel()
    const job = jobs.begin()
    issue = ''
    loading = true
    try {
      const item = await journal.restore(id)
      if (!jobs.current(job)) return
      if (!item) {
        issue = 'Sichere zuerst deine Änderungen.'
        return
      }
      if (item.state.done) {
        transcript = item.state
        return
      }
      if (journal.writer?.ref.id === id && pinned) {
        mode = 'work'
        return
      }
      if (item.state.start) {
        const s = item.state.start
        journal.starter = journal.begin({ id, revision: item.revision })
        lines = item.state.lines
        mode = s.mode
        intent = intents.find((i) => i === s.intent) ?? 'newCat'
        query = s.query
        selected = s.selected
        proposal = s.proposal
        text = s.text
        message = s.message
        return
      }
      switchTask(item.state.path, item)
    } catch {
      issue = 'Gespräch konnte nicht geladen werden.'
    } finally {
      loading = false
    }
  }
  async function removeChat(chat: Summary, anchor: HTMLButtonElement) {
    if (
      !(await confirmAction(
        anchor,
        'Chat „' + chat.title + '“ löschen? Gespeicherte Entwürfe bleiben erhalten.',
        'Löschen',
      ))
    )
      return
    try {
      await journal.remove(chat)
      if (journal.writer?.ref.id === chat.id) {
        journal.writer = undefined
        pinned = actual = ''
        locked = false
      }
      if (journal.starter?.ref.id === chat.id) {
        journal.starter = undefined
        lines = []
        text = ''
      }
      chats = chats.filter((c) => c.id !== chat.id)
    } catch {
      issue = 'Gespräch wurde geändert. Lade den Verlauf erneut.'
    }
  }
  let ended = $state(false)
  let stopping = $state(false)
  let stopError = $state('')
  const taskAnswer = $derived(mode === 'clarify' && lines.at(-1)?.tasks)
  const showSaveStatus = $derived(
    saved &&
      mode !== 'history' &&
      !(taskAnswer && (saved === 'Gespeichert' || saved === 'Speichert …')),
  )
  let canStop = $derived(
    mode === 'work'
      ? !ended
      : !taskAnswer &&
          (['select', 'pages', 'clarify'].includes(mode) || (mode === 'all' && lines.length > 0)),
  )
  async function abandon(anchor: HTMLButtonElement) {
    const work = mode === 'work'
    const session = work ? journal.writer : journal.starter
    if (
      !(await confirmAction(
        anchor,
        'Aufgabe abbrechen und diesen Chat löschen? Gespeicherte Entwürfe und bereits ausgeführte Änderungen bleiben erhalten.',
        'Aufgabe abbrechen',
        'de',
        'Weiterarbeiten',
      ))
    )
      return
    if (
      !canStop ||
      work !== (mode === 'work') ||
      session !== (work ? journal.writer : journal.starter) ||
      sending
    )
      return
    stopping = true
    stopError = ''
    cancel()
    try {
      await journal.abandon(work)
      if (work) {
        journal.writer = undefined
        pinned = actual = subject = pendingPath = ''
        pinnedLines = []
        pinnedProposal = restore = undefined
        locked = false
      }
      selected = []
      saved = ''
      newSession()
      await tick()
    } catch (error) {
      stopError =
        error instanceof Error ? error.message : 'Abbrechen fehlgeschlagen. Bitte erneut versuchen.'
    } finally {
      stopping = false
    }
    await tick()
    if (!stopError)
      panel.querySelector<HTMLTextAreaElement>('.ask textarea')?.focus({ preventScroll: true })
  }
  function newSession() {
    cancel()
    void journal.starter?.flush()
    journal.starter = undefined
    text = query = message = ''
    lines = []
    proposal = undefined
    mode = 'start'
  }
  function switchTask(path: string, item?: Saved) {
    cancel()
    journal.activate(item)
    restore = item?.state
    saved = ''
    text = ''

    ended = false
    generation++
    pinnedProposal = item ? undefined : proposal
    pinnedLines = item ? item.state.lines : lines
    proposal = undefined
    lines = []
    subject = ''
    pendingPath = ''
    locked = false
    pinned = actual = path
    mode = 'work'
    message = ''
  }
  function start(path: string) {
    if (sending) {
      mode = 'work'
      return
    }
    if (path === actual && pinned && !lines.length) {
      mode = 'work'
      return
    }
    if (locked) {
      pendingPath = path
      mode = 'work'
      return
    }
    switchTask(path)
  }
  function choose(id: Intent, input = '', answer?: Suggestion) {
    cancel()
    proposal = answer
    if (!answer) {
      const turn: Message = {
        role: 'user',
        text:
          id === 'migration' || id === 'invitations' || id === 'certificate'
            ? tasks[id].label
            : input || tasks[id].label,
        local: tasks[id].model === 'none' || id === 'update' || sensitive(input),
      }
      lines = mode === 'clarify' ? [...lines, turn] : [turn]
    }
    if (id === 'page') {
      message = 'Welche Webseite möchtest du bearbeiten?'
      mode = 'pages'
      return
    }
    message = ''
    intent = id
    if (tasks[id].context === 'animal') {
      const named = input ? identify(data.roster, input) : cat ? [cat] : []
      selected = named.map((c) => c.id)
      if (!named.length && answer?.subject) {
        proposal = undefined
        message =
          'Bitte prüfe den Namen. Wähle die Katze und beschreibe die Änderung direkt im Chat.'
      }
      query = ''
      mode = 'select'
      return
    }
    if (id === 'lookup' && input) {
      const q = lookupTitle(input)
      if (q) return start(tasks.lookup.path + '?' + new URLSearchParams({ q }))
    }
    if (id === 'reply' && segment === 'posteingang' && data.path.split('/')[3])
      return start(context)
    const next =
      id === 'reply' && input ? data.queue.find((q) => q.path.startsWith('/posteingang/')) : null
    start(next?.path ?? tasks[id].path)
  }
  const addingPhoto = $derived(
    intent === 'profile' &&
      galleryRequest(lines.findLast((line) => line.role === 'user')?.text ?? ''),
  )
  function selectCat(c: (typeof data.roster)[number]) {
    const shared = intent === 'update'
    const task =
      intent === 'eraseProfile'
        ? 'die Löschprüfung'
        : intent === 'timeline'
          ? 'die private Timeline'
          : shared
            ? 'ein privates Paten-Update'
            : intent === 'memorial'
              ? 'die Gedenkseite'
              : addingPhoto
                ? 'die Fotogalerie'
                : 'die Profilbearbeitung'
    lines.push({
      role: 'assistant',
      step: 'Katze ausgewählt',
      text:
        'Du hast ' +
        (c.name || 'Mitfutter-Katze') +
        ' · ' +
        c.location +
        ' für ' +
        task +
        ' ausgewählt.',
      local: true,
    })
    if (intent === 'eraseProfile') return start('/katzen/' + c.id + '?step=delete')
    if (intent === 'timeline') return start('/entwuerfe?animal=' + c.id)
    if (shared) return start('/entwuerfe/neu?animal=' + c.id)
    start((intent === 'memorial' ? '/gedenken/' : '/katzen/') + c.id)
  }
  function chooseProfile(erase = false) {
    // A resumed clarification can name the cat several messages before the upload request.
    const named = lines
      .filter((line) => line.role === 'user')
      .reverse()
      .map((line) => identify(data.roster, line.text))
      .find((found) => found.length)
    selected = named?.map((c) => c.id) ?? (mode === 'select' ? selected : [])
    intent = erase ? 'eraseProfile' : 'profile'
    proposal = undefined
    query = message = ''
    mode = 'select'
  }
  const deletionReply =
    'Ich prüfe zuerst, ob es Patenschaften oder Zahlungen gibt. Nur ohne solche Einträge kannst du das Profil endgültig löschen. Du kannst es auch nur ausblenden.'
  const lastRequest = $derived(lines.findLast((line) => line.role === 'user')?.text ?? '')
  function openRemoval(kind: 'campaigns' | 'withdrawal') {
    cancel()
    proposal = undefined
    intent = kind
    message = ''
    lines.push({
      role: 'assistant',
      local: true,
      text:
        kind === 'campaigns'
          ? 'Welche Spendenaktion meinst du? Einen Entwurf kannst du verwerfen. Bei einer veröffentlichten Aktion kannst du neue Spenden stoppen. Ergebnisse und bisherige Zahlungen bleiben erhalten.'
          : 'Wähle die Veröffentlichung aus, die du zurückziehen möchtest.',
    })
    start(kind === 'campaigns' ? '/aktionen?manage=1' : tasks.withdrawal.path)
  }
  function returnToChat() {
    if (locked || sending) return
    cancel()
    void journal.starter?.flush()
    journal.starter = journal.writer
    journal.writer = undefined
    lines = pinnedLines.map((line) =>
      actual.startsWith('/beitraege') && line.role === 'user' && classify(line.text) === 'payment'
        ? { ...line, local: true }
        : line,
    )
    pinnedLines = []
    pinned = actual = subject = pendingPath = text = query = message = ''
    proposal = restore = undefined
    mode = 'clarify'
    void tick().then(() => panel.querySelector<HTMLTextAreaElement>('.ask textarea')?.focus())
  }
  function showCapabilities(input: string) {
    cancel()
    proposal = undefined
    message = text = ''
    const turn: Message = { role: 'user', text: input, local: true }
    lines = mode === 'clarify' ? [...lines, turn] : [turn]
    mode = 'all'
    void tick().then(() => {
      const body = panel.querySelector<HTMLElement>(':scope > .body')
      const topics = body?.querySelector<HTMLElement>('.capabilities')
      if (body && topics) scrollPanelTo(body, topics)
    })
  }
  setContext('activeKaiTask', () => (shown && mode === 'work' ? actual.split('?')[0] : null))
  setContext('showKaiCapabilities', showCapabilities)
  function tryExample(question: string) {
    text = question
    void tick().then(() => {
      const input = panel.querySelector<HTMLTextAreaElement>('.ask textarea')
      input?.focus({ preventScroll: true })
      const name = question.indexOf('Luna')
      if (name >= 0) input?.setSelectionRange(name, name + 4)
    })
  }
  async function answerTasks(input: string) {
    const job = jobs.begin()
    proposal = undefined
    message = ''
    const question: Message = { role: 'user', text: input, local: true }
    lines = mode === 'clarify' ? [...lines, question] : [question]
    mode = 'clarify'
    thinking = true
    try {
      if (!offline) await invalidate('workspace:queue')
      if (!jobs.current(job)) return
      // Store only the summary. Resolve links from the signed-in editor's current queue.
      lines.push({
        role: 'assistant',
        local: true,
        tasks: true,
        text: taskCount(data.queue.length),
      })
    } catch {
      if (jobs.current(job))
        message = 'Ich konnte die Aufgaben nicht laden. Bitte versuche es erneut.'
    } finally {
      if (jobs.current(job)) cancel()
    }
  }
  function send(e: SubmitEvent) {
    e.preventDefault()
    const input = text.trim()
    if (!input || thinking) return
    text = ''
    if (asksForHelp(input)) return showCapabilities(input)
    const operation = operationPath(input)
    if (operation === '/werkstatt/auskunft') return void answerTasks(input)
    if (operation) {
      lines = [{ role: 'user', text: input, local: true }]
      return start(operation)
    }
    const previous =
      mode === 'clarify'
        ? lines
            .slice(lines.findLastIndex((line) => line.role === 'user'))
            .filter((line) => !line.step)
            .map((line) => line.text)
            .join(' ')
        : ''
    const profileAction = profileRemoval(input, previous)
    if (profileAction || unsupportedRequest(input)) {
      const turn: Message = { role: 'user', text: input, local: true }
      lines = mode === 'clarify' ? [...lines, turn] : [turn]
      message = ''
      if (profileAction === 'hide') return chooseProfile()
      mode = 'clarify'
      lines.push({
        role: 'assistant',
        local: true,
        text: profileAction ? deletionReply : unavailable,
      })
      return
    }
    const removal = removalTarget(input, previous)
    if (removal) {
      const turn: Message = { role: 'user', text: input, local: true }
      lines = mode === 'clarify' ? [...lines, turn] : [turn]
      if (removal === 'clarify') {
        mode = 'clarify'
        return
      }
      return openRemoval(removal)
    }
    if (galleryRequest(input)) {
      const line: Message = { role: 'user', text: input, local: true }
      if (mode === 'clarify') lines.push(line)
      else lines = [line]
      return chooseProfile()
    }
    const id = classify(input)
    const local =
      sensitive(input) ||
      (id &&
        (id === 'queue' ||
          tasks[id].model === 'none' ||
          id === 'update' ||
          (id === 'profile' && editsCat(input)) ||
          input.toLowerCase() === tasks[id].label.toLowerCase())) ||
      /^profil (von|für) [^ ]+$/i.test(input)
    if (data.canSuggest && !offline && !local && mode !== 'select' && mode !== 'pages') {
      void generate(input)
      return
    }
    if (id === 'queue') void answerTasks(input)
    else if (id) choose(id, input)
    else if (mode === 'select' && input) {
      proposal = undefined
      const named = identify(data.roster, input)
      selected = named.map((c) => c.id)
      query = named.length ? '' : input
    } else {
      const turn: Message = { role: 'user', text: input, local: true }
      lines = mode === 'clarify' ? [...lines, turn] : [turn]
      mode = 'clarify'
      message = ''
      lines.push({
        role: 'assistant',
        local: true,
        text: offline ? 'Du bist offline. Versuche es mit Verbindung erneut.' : unavailable,
      })
    }
  }
  setContext('openOfflineUploads', () => {
    open()
    start(actual.split('?')[0] === '/offline' ? actual : '/offline')
  })
  function open() {
    if (shown) return
    shown = true
    if (narrow && !page.state.assistant) pushState('', { ...page.state, assistant: true })
  }
  function minimise() {
    if (page.state.assistant) history.back()
    else {
      shown = false
      void tick().then(() => button?.focus({ preventScroll: true }))
    }
  }
  let restoring = false
  function leaving() {
    cancel()
    journal.leave(mode, shown)
  }
  onMount(() => {
    const latest = journal.reload()
    if (latest) {
      restoring = true
      mode = 'history'
      shown = true
      void resume(latest).finally(() => {
        restoring = false
      })
    }
    const mq = matchMedia('(max-width:999px)')
    const resize = () => {
      narrow = mq.matches
      const active = document.activeElement
      if (
        active instanceof HTMLElement &&
        panel.contains(active) &&
        active.matches('textarea,input,select')
      )
        requestAnimationFrame(() => active.scrollIntoView({ block: 'center' }))
      panel.style.setProperty('--visible', (visualViewport?.height ?? innerHeight) + 'px')
      panel.style.setProperty('--top', (visualViewport?.offsetTop ?? 0) + 'px')
    }
    resize()
    offline = !navigator.onLine
    mq.addEventListener('change', resize)
    visualViewport?.addEventListener('resize', resize)
    visualViewport?.addEventListener('scroll', resize)
    return () => {
      mq.removeEventListener('change', resize)
      visualViewport?.removeEventListener('resize', resize)
      visualViewport?.removeEventListener('scroll', resize)
    }
  })
  afterNavigate(async () => {
    await tick()
    if (restoring) return
    const params = page.url.searchParams
    if (
      params.has('assistant') ||
      params.has('task') ||
      (params.has('step') && segment !== 'posteingang') ||
      data.path.endsWith('/neu')
    ) {
      open()
      if (!pinned && (segment || params.has('task'))) start(context)
    }
  })
  $effect(() => {
    const modal = narrow
    if (!panel) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const frames = [
      { transform: modal ? 'translateY(36px)' : 'translateX(100%)', opacity: 0 },
      { transform: 'translate(0)', opacity: 1 },
    ]
    if (shown) {
      const focused = document.activeElement
      const resizing = panel.open
      const keepFocus = resizing && focused instanceof HTMLElement && panel.contains(focused)
      if (panel.open) panel.close()
      if (modal) panel.showModal()
      else panel.show()
      if (keepFocus) focused.focus({ preventScroll: true })
      if (resizing) return
    } else if (!panel.open) return
    if (reduce) {
      if (!shown) panel.close()
      return
    }
    const anim = panel.animate(frames, {
      direction: shown ? 'normal' : 'reverse',
      duration: shown ? 260 : 190,
      easing: shown ? 'cubic-bezier(.16,1,.3,1)' : 'ease-in',
    })
    anim.onfinish = () => {
      if (!shown) {
        panel.close()
        button?.focus({ preventScroll: true })
      }
    }
    return () => anim.cancel()
  })
  function back() {
    cancel()
    if (shown) {
      shown = false
      void tick().then(() => button?.focus({ preventScroll: true }))
    }
  }
</script>

<svelte:window
  onpagehide={leaving}
  onpointerdown={dismissHelp}
  onfocusin={dismissHelp}
  onpopstate={back}
  ononline={() => {
    offline = false
    void invalidate('workspace:queue')
  }}
  onoffline={() => (offline = true)}
  onkeydown={(e) => {
    keyboardFocus = e.key === 'Tab'
    if (
      e.key === 'Escape' &&
      shown &&
      !e.defaultPrevented &&
      !panel.querySelector('dialog[open]')
    ) {
      e.preventDefault()
      if (meaning) meaning = null
      else if (help) help = null
      else minimise()
    }
  }}
/>
<svelte:head>
  {#if tabTitle && !page.error}<title>{tabTitle} · KatzenHerz Redaktion</title>{/if}
</svelte:head>
<div class="workspace">
  <nav aria-label="Redaktion" data-tabs="pill" data-sveltekit-keepfocus {@attach tabStrip}>
    {#each views as [path, label, icon] (path)}<a
        href={base + (path ? '/' + path : '')}
        aria-current={category === path ? 'page' : undefined}><Icon name={icon} />{label}</a
      >{/each}
  </nav>
  <div class="surface">
    {#if category === 'inhalte'}
      <div class="sub" data-tabs="pill" data-sveltekit-keepfocus {@attach tabStrip}>
        {#each [['inhalte', 'Geschichten'], ['seiten/verein', 'Webseiten'], ['entwuerfe', 'Entwürfe'], ['instagram', 'Instagram'], ['aktionen', 'Aktionen'], ['offline', 'Offline-Uploads']] as [path, label] (path)}
          <a
            href={base + '/' + path}
            aria-current={path.split('/')[0] === segment ? 'page' : undefined}>{label}</a
          >
        {/each}
      </div>
    {/if}
    {#if offline}<p role="status">Offline · Aufgabenstand möglicherweise veraltet</p>{/if}
    <div data-tab-content>{@render children()}</div>
  </div>
</div>
<button
  bind:this={button}
  class={{ launcher: true, compact: segment === 'offline' }}
  hidden={shown}
  aria-expanded={shown}
  aria-controls="assistant"
  onclick={open}
  aria-label={assistantLabel +
    (data.queue.length
      ? ` öffnen · ${data.queue.length} ${data.queue.length === 1 ? 'offene Aufgabe' : 'offene Aufgaben'}`
      : ' öffnen')}
  ><Icon name="catChat" size={24} /><span>{assistantLabel}</span>{#if data.queue.length}<b
      >{data.queue.length}</b
    >{/if}</button
>
<dialog
  id="assistant"
  class={{ wide, 'expandable-workspace': true }}
  bind:this={panel}
  aria-label={assistantLabel}
  oncancel={(e) => {
    e.preventDefault()
    minimise()
  }}
>
  <div class="cap">
    <Icon name="catChat" size={24} />
    <div>
      <span
        class="meaning"
        role="group"
        bind:this={meaningArea}
        onpointerenter={(event) => {
          if (event.pointerType === 'mouse' && !meaning) {
            help = null
            meaning = 'hover'
          }
        }}
        onpointerleave={() => {
          if (meaning === 'hover') meaning = null
        }}
      >
        <button
          class="kai"
          aria-describedby="kai-meaning"
          aria-controls="kai-meaning"
          aria-expanded={!!meaning}
          onfocus={() => {
            if (keyboardFocus) meaning = 'open'
          }}
          onclick={() => (meaning = meaning === 'open' ? null : 'open')}>{assistantLabel}</button
        >
        <span id="kai-meaning" role="tooltip" hidden={!meaning}>
          Kai verbindet KatzenHerz und AI. Das japanische Zeichen <span lang="ja">介</span> (Kai) steht
          für Hilfe, Unterstützung und Vermittlung.
        </span>
      </span>
      <small aria-live="polite">
        {#if mode === 'work'}
          {#if showHelp === undefined}
            Aufgabe wird geladen …
          {:else}
            <span class="ai-mode">{showHelp ? 'KI-gestützt' : 'Ohne KI'}</span>{#if subject}
              · {subject}{/if}
          {/if}
        {:else}
          {cat ? cat.name + ' · ' + cat.location : heading}
        {/if}
      </small>
    </div>
    {#if showHelp}
      <span
        class="help-area"
        role="group"
        bind:this={helpArea}
        onpointerenter={(event) => {
          if (event.pointerType === 'mouse' && !help) {
            meaning = null
            help = 'hover'
          }
        }}
        onpointerleave={() => {
          if (help === 'hover') help = null
        }}
      >
        <button
          class="help"
          aria-label="Hinweise zu OpenAI"
          aria-describedby="assistant-help"
          aria-expanded={!!help}
          aria-controls="assistant-help"
          onclick={() => (help = help === 'open' ? null : 'open')}
        >
          <span aria-hidden="true">?</span></button
        >
        <span id="assistant-help" role="tooltip" hidden={!help}
          >OpenAI hilft beim Schreiben, Prüfen und Übersetzen · kostenpflichtig. Keine persönlichen
          Angaben.</span
        >
      </span>
    {/if}
    {#if !narrow}<button
        aria-label="Breite ändern"
        aria-pressed={wide}
        onclick={() => (wide = !wide)}><Icon name="expand" size={21} /></button
      >{/if}
    <button aria-label="Minimieren" onclick={minimise}><Icon name="close" size={21} /></button>
  </div>
  <div class="tabs" inert={stopping} data-tabs="pill" {@attach tabStrip}>
    <button aria-pressed={mode === 'start'} onclick={newSession}>Start</button>
    <button
      aria-pressed={mode === 'queue'}
      onclick={() => {
        cancel()
        lines = []
        proposal = undefined
        mode = 'queue'
      }}>Aufgaben ({data.queue.length})</button
    >
    <button
      aria-pressed={mode === 'work'}
      onclick={() => {
        cancel()
        if (pinned) mode = 'work'
        else choose('drafts')
      }}>Entwurf</button
    >
    <button aria-pressed={mode === 'history'} onclick={historyList}>Chats</button>
  </div>
  {#if canStop || showSaveStatus}
    <div class="progress">
      {#if canStop}
        <button
          class="stopTask"
          disabled={sending || stopping}
          onclick={(e) => abandon(e.currentTarget)}
          >{stopping ? 'Wird abgebrochen …' : 'Aufgabe abbrechen'}</button
        >
      {/if}
      {#if showSaveStatus}
        {#if saved === 'Gespeichert' || saved === 'Speichert …'}
          <span class="sync" role="status" title={status}>
            <span class="syncLabel">{status}</span>
            {#if saved === 'Gespeichert'}<Icon name="save" size={19} />{:else}<span class="saving"
              ></span>{/if}
          </span>
        {:else}
          <button class="sync" onclick={() => void flush()}>{saved}</button>
        {/if}
      {/if}
    </div>
    {#if stopError}<small role="alert">{stopError}</small>{/if}
  {/if}
  {#if offline}<small>Offline · Stand möglicherweise veraltet</small>{/if}
  {#if mode === 'history'}
    <div class="body journal">
      <div class="history-head">
        <h2>Deine <em>Chats</em></h2>
        {#if !loading && !transcript}<button class="chip" onclick={newSession}
            >＋ Neues Gespräch</button
          >{/if}
      </div>
      {#if issue}<p role="alert">{issue}</p>{/if}
      {#if loading}<Thinking />
      {:else if transcript}
        <button class="chip" onclick={() => (transcript = undefined)}>Alle Chats</button>
        <h3>{historyTitle(transcript.title)}</h3>
        {#each transcript.lines as line, i (i)}<ChatLine {line} />{/each}
      {:else if chats.length}
        <div class="history-filter" role="group" aria-label="Chatstatus">
          <button aria-pressed={!finished} onclick={() => (finished = false)}
            >Fortsetzen <span>{ongoing.length}</span></button
          >
          <button aria-pressed={finished} onclick={() => (finished = true)}
            >Abgeschlossen <span>{completed.length}</span></button
          >
        </div>
        {#key finished}
          <ul aria-label={finished ? 'Abgeschlossene Chats' : 'Offene Chats'}>
            {#each finished ? completed : ongoing as chat (chat.id)}
              <li>
                <button class="line" onclick={() => resume(chat.id)}>
                  <Icon name={finished ? 'check' : 'chat'} size={18} />
                  <span
                    ><strong>{chat.title}</strong><time datetime={chat.updated}
                      >{when(data.locale, chat.updated)}</time
                    ></span
                  >
                </button>
                <button
                  class="remove"
                  aria-haspopup="dialog"
                  aria-label={'Chat löschen · ' + chat.title}
                  onclick={(e) => removeChat(chat, e.currentTarget)}
                  ><Icon name="trash" size={17} /></button
                >
              </li>
            {:else}
              <li class="empty">
                {finished ? 'Noch keine abgeschlossenen Gespräche.' : 'Keine offenen Gespräche.'}
              </li>
            {/each}
          </ul>
        {/key}
      {:else}<p>Deine Gespräche erscheinen hier, sobald du eine Aufgabe beginnst.</p>{/if}
    </div>
  {:else if mode !== 'work'}
    <div class="body" inert={stopping}>
      {#if mode === 'start' && segment}
        <button
          class="context"
          onclick={() => start(context)}
          {@attach (node) => {
            if (node.parentElement) node.parentElement.scrollTop = 0
          }}
        >
          {#if cat?.photo}<img
              src={mediaURL(cat.photo, false, 480)}
              alt=""
              width="50"
              height="50"
            />{/if}
          <span><strong>Hier weiterarbeiten</strong><small>{trail}</small></span>
          <span class="go"><Icon name="arrow" size={22} /></span>
        </button>
      {/if}
      {#if mode === 'clarify'}<div {@attach followChat} class="stream">
          {#each lines as line, i (i)}
            {#if line.tasks && i === lines.length - 1}
              <OpenTasks queue={data.queue} {base} {start} />
            {:else}
              <p class={line.role === 'user' ? 'userline' : 'prompt'}>{line.text}</p>
            {/if}
          {/each}
          {#if thinking}<Thinking /><button class="chip" onclick={cancel}>Antwort stoppen</button>
          {:else if lines.at(-1)?.text === unavailable}
            <button class="chip" onclick={() => showCapabilities('Was kannst du?')}
              >Funktionen und Beispiele ansehen</button
            >
          {:else if lines.at(-1)?.text === deletionReply || profileRemoval(lastRequest) === 'delete'}
            <button class="chip" onclick={() => chooseProfile(true)}>Löschung prüfen</button>
            <button
              class="chip"
              onclick={() => {
                lines.push({ role: 'user', text: hideProfile, local: true })
                chooseProfile()
              }}>{hideProfile}</button
            >
          {:else if removalTarget(lastRequest) === 'clarify'}
            <div class="choiceWidget">
              <p>Welchen Beitrag meinst du?</p>
              <button class="chip" onclick={() => openRemoval('campaigns')}>Spendenaktion</button>
              <button class="chip" onclick={() => openRemoval('withdrawal')}
                >Geschichte oder Paten-Update</button
              >
            </div>
          {:else if galleryRequest(lastRequest)}
            <button class="chip" onclick={() => chooseProfile()}>Galeriefoto hinzufügen</button>
          {/if}
        </div>
      {:else if mode !== 'queue'}{#each lines as line, i (i)}<p
            class={line.role === 'user' ? 'userline' : 'prompt'}
          >
            {line.text}
          </p>{/each}{/if}
      {#if message}<p class="prompt" role="status">{message}</p>{/if}
      {#if mode === 'start' || mode === 'queue'}
        {#if mode === 'start'}
          {#if resumeItem}<button class="line" onclick={() => resumeItem && resume(resumeItem.id)}
              >Weitermachen · {historyTitle(resumeItem.title)} →</button
            >{/if}
          <div class="prompt greeting">
            <strong
              >Meow! Ich bin {assistantName}, dein KatzenHerz-Assistent. Was machen wir heute?</strong
            >
          </div>
        {:else}
          <h2>Offene <em>Aufgaben</em></h2>
        {/if}
        {#each mode === 'start' ? data.queue.slice(0, 1) : data.queue as item (item.path)}
          <button
            class={['line task', { priority: mode === 'start' }]}
            onclick={() => start(item.path)}
          >
            <span
              >{#if mode === 'start'}<small>Nächste Aufgabe</small>{/if}{item.title}</span
            >
            <time datetime={new Date(item.at).toISOString()}>{when(data.locale, item.at)}</time>
            <Icon name="arrow" size={16} />
          </button>
        {:else}{#if mode === 'queue' && !offline}<p>Keine offenen Aufgaben</p>{/if}{/each}
      {/if}
      {#if mode === 'pages'}
        <section class="choiceWidget" aria-label="Webseite auswählen">
          {#each sections as section (section)}
            <button
              class="line"
              onclick={() => {
                if (proposal?.section && proposal.section !== section) proposal = undefined
                lines.push({
                  role: 'assistant',
                  local: true,
                  step: 'Webseite ausgewählt',
                  text: 'Du bearbeitest „' + association.de.nav[section] + '“.',
                })
                start('/seiten/' + section + '?lang=de')
              }}
              >{association.de.nav[section]}{proposal?.section === section
                ? ' · Vorschlag'
                : ''}</button
            >
          {/each}
        </section>
      {:else if mode === 'select'}
        <section class="choiceWidget kaiWidget" aria-label="Katze auswählen">
          <h2>
            {addingPhoto
              ? 'Galeriefoto hinzufügen'
              : intent === 'profile' && profileRemoval(lastRequest) === 'hide'
                ? hideProfile
                : tasks[intent].label}
          </h2>

          {#if selected.length}<button
              class="chip"
              onclick={() => {
                selected = []
                proposal = undefined
                query = ''
              }}>Alle Katzen</button
            >{/if}
          <label
            >Katze oder Standort <small aria-live="polite">{matches.length} Treffer</small><input
              placeholder="z. B. Luna Chania"
              type="search"
              value={query}
              {@attach liveSearch((value) => (query = value))}
            /></label
          >
          {#each matches as c (c.id)}
            <div class="catOption">
              <button class="line" onclick={() => selectCat(c)}>
                <img
                  loading="lazy"
                  src={c.photo ? mediaURL(c.photo, false, 480) : placeholderIcon}
                  alt=""
                />
                <span>
                  {c.name} · {c.location}
                  {#if intent === 'update' && !c.active}
                    <small>Keine aktiven Paten</small>
                    <strong class="timeline-label">Nur in der privaten Timeline</strong>
                  {/if}
                </span></button
              >
              <IdHint value={c.id} label="Katze" />
            </div>{:else}<p>Keine passende Katze.</p>{/each}
        </section>
      {:else if mode === 'all'}
        <TaskTopics {choose} {tryExample} {favorites} {favorite} />
      {:else if mode !== 'queue' && mode !== 'clarify'}
        <div class="suggestions" role="group" aria-label="Vorschläge">
          {#each [...new Set([...favorites, ...starters])].slice(0, 5) as id (id)}
            <button class="chip" onclick={() => choose(id)}>{tasks[id].label}</button>
          {/each}
        </div>
        <button class="more" onclick={() => (mode = 'all')}
          >Alle Aufgabenbereiche <Icon name="arrow" size={16} /></button
        >
      {/if}
    </div>
    <form class="ask" inert={stopping} onsubmit={send}>
      <textarea
        rows="2"
        readonly={thinking}
        onkeydown={enter}
        placeholder="Was möchtest du tun?"
        aria-label="Aufgabe"
        maxlength="800"
        bind:value={text}
      ></textarea><button aria-label="Senden" disabled={thinking}><Icon name="up" /></button>
    </form>
  {/if}
  {#if pendingPath && mode === 'work'}
    <div class="switching" inert={stopping} role="group" aria-label="Aufgabe wechseln">
      <strong>Wie möchtest du mit diesem Chat fortfahren?</strong>
      <button class="chip" onclick={() => (pendingPath = '')}>Bei dieser Aufgabe bleiben</button>
      <button
        class="chip"
        onclick={async () => {
          if (await flush()) switchTask(pendingPath)
        }}>Im Verlauf behalten und wechseln</button
      >
      {#if activeCard?.canSave()}<button
          class="chip"
          onclick={() => {
            const target = pendingPath
            pendingPath = ''
            activeCard?.saveThen(() => switchTask(target))
          }}>Entwurf speichern und wechseln</button
        >{/if}
      <button
        class="chip"
        onclick={async (e) => {
          if (
            await confirmAction(
              e.currentTarget,
              'Ungespeicherte Eingaben verwerfen und die Aufgabe wechseln?',
            )
          ) {
            finishChat(true)
            switchTask(pendingPath)
          }
        }}>Verwerfen und wechseln</button
      >
    </div>
  {/if}
  {#if pinned}
    <div class="work" inert={stopping} hidden={mode !== 'work'}>
      {#if mode === 'work' && pinnedLines.length && !locked && !ended}
        <button class="chip returnChat" onclick={returnToChat}>← Zurück zum Gespräch</button>
      {/if}
      {#key generation}<TaskCard
          bind:this={activeCard}
          {base}
          stamp={data.stamp}
          path={pinned}
          opening={pinnedLines}
          {restore}
          saveChat={retain}
          {finishChat}
          proposal={pinnedProposal}
          changed={(v, b) => {
            locked = v
            sending = b
          }}
          visited={(v, target) => {
            actual = v
            subject = target
          }}
          close={() => (mode = 'start')}
        />{/key}
    </div>
  {/if}
</dialog>

<style>
  .choiceWidget label small {
    font-weight: 500;
    color: var(--kh-text-secondary);
  }
  .choiceWidget .catOption .line {
    padding: 6px 4px;
    gap: 10px;
  }
  .choiceWidget .catOption .line img {
    width: 44px;
    height: 44px;
    object-fit: cover;
  }
  .catOption {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
  /* One surface for guided questions, inline fields and authorised route components. */
  #assistant :global(.kaiWidget) {
    background: white;
    min-width: 0;
    border: 1px solid var(--kh-border-divider);
    border-radius: 16px;
    padding: 12px;
    margin-block: 8px;
    overflow-wrap: anywhere;
  }
  .choiceWidget h2 {
    font-size: var(--kh-size-entry);
  }
  .choiceWidget label {
    display: grid;
    gap: 6px;
    margin-block: 10px;
  }

  .history-head,
  .history-filter,
  .journal li {
    display: flex;
    align-items: center;
  }
  .history-head {
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
  }
  .history-head h2,
  .history-head .chip,
  .journal ul {
    margin: 0;
  }
  .history-filter {
    margin: 10px 0 4px;
    padding: 3px;
    border-radius: 16px;
    background: var(--kh-palette-mist);
  }
  .history-filter button,
  .journal .remove {
    min-height: 44px;
    padding: 4px;
    font-size: var(--kh-size-small);
    background: none;
    color: inherit;
    border: none;
    box-shadow: none;
    border-radius: 13px;
  }
  .history-filter button {
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .history-filter button[aria-pressed='true'] {
    background: white;
    box-shadow: 0 1px 4px #17382e20;
    color: var(--kh-palette-berry);
  }
  .history-filter span {
    font-size: var(--kh-size-small);
    font-variant-numeric: tabular-nums;
    margin-left: 3px;
  }
  .journal ul {
    padding: 0;
    list-style: none;
  }
  .journal li {
    border-bottom: 1px solid var(--kh-border-divider);
  }
  .journal .empty {
    padding: 14px 4px;
    font-size: var(--kh-size-label);
  }
  .journal .line {
    flex: 1;
    min-width: 0;
    padding: 7px 5px;
    border: 0;
    border-radius: 10px;
    line-height: 1.25;
    gap: 11px;
    font-size: var(--kh-size-label);
    overflow-wrap: anywhere;
  }
  .journal time {
    display: block;
    font-size: var(--kh-size-small);
    font-weight: 600;
    margin-top: 1px;
  }
  .journal .remove {
    width: 44px;
    flex: none;
    display: grid;
    place-items: center;
    color: var(--kh-palette-fern);
  }
  .journal .remove:hover {
    color: var(--kh-palette-berry);
    background: var(--kh-palette-mist);
  }
  .progress {
    display: flex;
    align-items: center;
    flex: none;
  }
  .progress .sync {
    margin-left: auto;
    min-width: 0;
  }
  .stopTask {
    font-size: var(--kh-size-small);
    min-height: 44px;
    background: transparent;
    color: var(--kh-palette-berry);
    border: none;
    box-shadow: none;
    padding: 4px 12px;
  }
  .stopTask:hover {
    text-decoration: underline;
  }
  span.sync {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 44px;
    height: 32px;
    padding: 0;
    color: #34704c;
  }
  .syncLabel {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .saving {
    width: 17px;
    height: 17px;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
    animation: rotateSave 0.8s linear infinite;
  }
  @keyframes rotateSave {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .saving {
      animation: none;
    }
  }
  button.sync {
    min-height: 44px;
    color: var(--kh-palette-berry);
  }
  .sync {
    display: block;
    color: var(--kh-palette-pine);
    background: none;
    box-shadow: none;
    padding: 2px 14px 5px;
    text-align: right;
    font-size: var(--kh-size-small);
    border: none;
    min-height: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    dialog
      :global(
        :is(
          .bubble,
          .me,
          .summary,
          .userline,
          .prompt,
          .next,
          .journal ul,
          .choiceWidget,
          .switching,
          [role='status']
        )
      ) {
      animation: appear 0.24s cubic-bezier(0.16, 1, 0.3, 1);
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
      transform: translateY(9px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .returnChat {
    align-self: flex-start;
    margin: 6px 16px;
    flex-shrink: 0;
  }
  .stream {
    max-height: 100%;
    overflow: auto;
  }
  .prompt,
  .userline {
    width: fit-content;
    max-width: var(--message-width);
    line-height: 1.5;
    overflow-wrap: anywhere;
    margin: 8px 0;
  }
  .userline {
    padding: 14px 16px;
    border: 1px solid var(--kh-border-divider);
    background: var(--kh-palette-mist);
    border-radius: 18px 18px 4px 18px;
    margin-left: auto;
  }
  .greeting {
    padding: 9px 0;
    margin: 0 0 12px;
  }
  .line.task {
    font-size: var(--kh-size-label);
    line-height: 1.3;
    padding-block: 8px;
  }
  .task span {
    flex: 1;
    overflow-wrap: anywhere;
  }
  .task time,
  .task small {
    font-size: var(--kh-size-small);
    font-weight: 650;
  }
  .task time {
    max-width: 40%;
    text-align: right;
  }
  .task.priority {
    background: var(--kh-palette-mist);
    padding: 10px 12px;
    border: 0;
    border-radius: 14px;
  }
  .task.priority:hover {
    box-shadow: inset 0 0 0 1px var(--kh-palette-fern);
  }
  .suggestions {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 6px;
    margin-top: 12px;
  }
  .suggestions:has(> :nth-child(4):last-child) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .suggestions .chip {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .more {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--kh-palette-berry);
    background: transparent;
    font-size: var(--kh-size-small);
    width: fit-content;
    padding: 4px;
    min-height: 44px;
  }
  .more:hover {
    text-decoration: underline;
  }
  .switching {
    padding: 14px;
    background: var(--kh-palette-postcard);
    overflow: auto;
    max-height: 42dvh;
  }
  .workspace {
    display: grid;
    grid-template-columns: 190px minmax(0, 1fr);
    gap: 30px;
    padding-bottom: calc(90px + env(safe-area-inset-bottom));
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 6px;
    border-right: 1px solid var(--kh-border-divider);
    padding-right: 16px;
  }
  nav a,
  .sub a {
    font-weight: 800;
    gap: 10px;
    padding: 10px;
    border-radius: 12px;
  }
  .surface {
    container-type: inline-size;
    min-width: 0;
  }
  .sub {
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }
  @container (max-width:740px) {
    .sub {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 2px;
      border-top: 1px solid var(--kh-border-divider);
      padding-top: 6px;
      margin-bottom: 12px;
    }
    .sub a {
      font-size: var(--kh-size-small);
      padding: 4px 2px;
      justify-content: center;
      text-align: center;
    }
  }
  @container (max-width:340px) {
    .sub a {
      line-height: 1.2;
      font-size: var(--kh-size-small);
    }
  }
  @container (min-width:660px) and (max-width:740px) {
    .sub {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }
  a[aria-current],
  .tabs [aria-pressed='true'] {
    background: var(--kh-palette-mist);
  }
  .surface [data-tab-content] > :global(.finance) {
    margin-inline: 0;
  }
  .surface :global(h1),
  .surface :global(h1 em) {
    font-size: var(--kh-size-account);
  }
  .surface :global(.record:not([data-revision])) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
    background: var(--kh-palette-postcard);
    align-items: center;
    border-radius: 20px;
    overflow: hidden;
  }
  .surface :global(.record:not([data-revision]) div) {
    padding: 20px;
  }
  .surface :global(img) {
    max-width: 100%;
  }
  .launcher {
    position: fixed;
    right: calc(24px + env(safe-area-inset-right));
    bottom: calc(24px + env(safe-area-inset-bottom));
    display: flex;
    align-items: center;
    width: auto;
    gap: 9px;
    min-height: 56px;
    box-shadow: 0 6px 24px #54212c30;
    z-index: 20;
  }
  .launcher b {
    background: white;
    color: var(--kh-palette-rose);
    padding: 2px 8px;
    border-radius: 20px;
  }
  dialog {
    --message-width: 84%;
    position: fixed;
    inset: 0 0 auto auto;
    width: 440px;
    height: 100dvh;
    max-height: none;
    max-width: 100%;
    margin: 0;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)
      env(safe-area-inset-left);
    background: var(--kh-palette-paper);
    color: inherit;
    border: 0;
    border-left: 1px solid var(--kh-border-divider);
    box-shadow: -6px 0 24px #293f3414;
    z-index: 80;
    overflow: hidden;
  }
  dialog[open],
  .work {
    display: flex;
    flex-direction: column;
  }
  [hidden] {
    display: none !important;
  }
  .work,
  .body {
    flex: 1;
    min-height: 0;
  }
  .cap,
  .tabs,
  .ask,
  .line {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .cap {
    position: relative;
    z-index: 3;
    background: var(--kh-palette-mist);
    padding: 8px 14px;
    font-weight: 900;
  }
  .cap > button,
  .cap .help {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    line-height: 1;
  }
  .cap > :global(svg) {
    flex-shrink: 0;
  }
  .help-area {
    display: flex;
  }
  .help span:first-child {
    display: inline-grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 2px solid currentColor;
    font-size: var(--kh-size-label);
    line-height: 1;
  }
  .help:hover span:first-child,
  .help[aria-expanded='true'] span:first-child {
    color: var(--kh-palette-berry);
  }
  .cap .kai {
    padding: 0;
    min-height: 44px;
    margin-block: -10px;
    height: auto;
    width: auto;
    font: inherit;
    border-radius: 4px;
    text-decoration: underline dotted;
    text-underline-offset: 4px;
    text-decoration-color: var(--kh-palette-fern);
  }
  .cap .kai:focus-visible {
    outline: none;
    text-decoration: underline solid 2px var(--kh-palette-berry);
    color: var(--kh-palette-berry);
  }
  .cap .kai:hover,
  .cap .kai[aria-expanded='true'] {
    color: var(--kh-palette-berry);
  }
  #kai-meaning,
  #assistant-help {
    position: absolute;
    top: calc(100% - 9px);
    right: 12px;
    width: min(295px, 100% - 24px);
    padding: 12px 16px;
    border-radius: 14px;
    background: var(--kh-palette-pine);
    color: white;
    font-size: var(--kh-size-small);
    font-weight: 650;
    line-height: 1.5;
    text-align: left;
    box-shadow: 0 5px 16px #16342524;
  }
  #kai-meaning {
    left: 12px;
    right: auto;
    top: calc(100% - 6px);
  }
  #kai-meaning::before {
    content: '';
    position: absolute;
    bottom: 100%;
    left: 32px;
    width: 90px;
    height: 28px;
  }
  .cap div {
    min-width: 0;
    overflow-wrap: anywhere;
    flex: 1;
  }
  small {
    display: block;
    font-weight: 600;
    font-size: var(--kh-size-small);
  }
  dialog > small {
    padding: 4px 16px;
  }
  .tabs {
    padding: 8px 8px;
    gap: 2px;
  }
  .cap button,
  .tabs button,
  .chip,
  .line {
    color: inherit;
    background: transparent;
    min-height: 44px;
    font-size: var(--kh-size-small);
    border: 0;
    box-shadow: none;
    padding: 6px 10px;
    border-radius: 12px;
  }
  .cap button,
  .ask button {
    width: 44px;
    height: 44px;
    padding: 6px;
    font-size: var(--kh-size-entry);
  }
  .tabs button {
    flex: 1;
    padding: 4px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .body {
    padding: 8px 18px;
    overflow: auto;
    overscroll-behavior: contain;
    overflow-anchor: none;
  }
  .line {
    width: 100%;
    font-size: var(--kh-size-body);
    text-align: left;
    justify-content: flex-start;
    padding: 12px 4px;
    border-radius: 0;
    border-bottom: 1px solid var(--kh-border-divider);
  }
  .context {
    display: flex;
    align-items: center;
    text-align: left;
    justify-content: space-between;
    gap: 12px;
    color: white;
    background: var(--kh-palette-rose);
    box-shadow: 0 5px 12px #87223c25;
    padding: 16px;
    margin: 0 0 16px;
    border-radius: 18px;
  }
  .context span:first-of-type {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .context strong {
    font-size: var(--kh-size-lead);
    line-height: 1.2;
    font-weight: 900;
  }
  .context small {
    display: block;
    line-height: 1.35;
    margin-top: 3px;
    color: inherit;
    font-weight: 700;
  }
  .context img {
    object-fit: cover;
    border-radius: 12px;
    border: 2px solid #ffffff99;
  }
  .go {
    display: grid;
    place-items: center;
    background: var(--kh-palette-paper);
    color: var(--kh-palette-berry);
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }
  .context:hover,
  .context:focus-visible {
    background: var(--kh-palette-berry);
  }
  @media (prefers-reduced-motion: no-preference) {
    .context,
    .go {
      transition:
        background 0.2s,
        transform 0.2s;
    }
    .context:is(:hover, :focus-visible) .go {
      transform: translateX(3px);
    }
    .context:active {
      transform: scale(0.985);
    }
  }
  @media (max-width: 360px) {
    .context {
      gap: 8px;
      padding: 12px;
    }
    .context img {
      width: 38px;
      height: 38px;
    }
    .context strong {
      font-size: var(--kh-size-body);
    }
  }
  .timeline-label {
    color: var(--kh-palette-berry);
    font-size: var(--kh-size-small);
  }
  .line img {
    width: 46px;
    height: 46px;
    object-fit: cover;
    border-radius: 10px;
  }
  .line:hover,
  .chip:hover {
    background: var(--kh-palette-mist);
  }
  .chip {
    min-height: 44px;
    max-width: calc(100% - 6px);
    padding: 8px 13px;
    line-height: 1.35;
    overflow-wrap: anywhere;
    background: white;
    border: 1px solid var(--kh-border-divider);
    margin: 4px 3px;
    width: auto;
    border-radius: 24px;
  }
  h2,
  h2 em {
    font-size: var(--kh-size-card);
  }
  .ask {
    margin: 12px;
    background: white;
    border-radius: 26px;
    padding: 6px;
    border: 1px solid var(--kh-palette-fern);
  }
  .ask textarea {
    padding: 6px;
    background: white;
    border: none;
    resize: none;
    flex: 1;
    min-width: 0;
    min-height: 44px;
  }
  dialog.wide {
    width: 60vw;
  }
  @media (max-width: 999px) {
    .workspace {
      display: block;
    }
    nav {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border: 0;
      gap: 2px;
      padding: 0;
      margin-bottom: 8px;
    }
    nav a {
      font-size: var(--kh-size-small);
      justify-content: center;
      padding: 4px;
    }
    @media (min-width: 670px) {
      nav {
        grid-template-columns: repeat(6, minmax(0, 1fr));
      }
    }
    nav a :global(svg) {
      display: none;
    }
    dialog {
      /* Clamp the panel without changing the animated width at the breakpoint. */
      min-width: 100%;
      height: var(--visible, 100dvh);
      top: var(--top, 0px);
    }
    .launcher {
      right: 16px;
      bottom: calc(16px + env(safe-area-inset-bottom));
    }
    .launcher.compact {
      right: max(8px, env(safe-area-inset-right));
      width: 48px;
      min-height: 48px;
      padding: 0;
    }
    .launcher.compact span {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .launcher.compact b {
      position: absolute;
      right: 0;
      top: -10px;
      font-size: var(--kh-size-dock);
      padding: 2px 6px;
    }
    :global(html:has(#assistant:modal)) {
      overflow: hidden;
    }
  }
</style>
