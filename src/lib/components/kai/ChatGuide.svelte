<script lang="ts">
  import MessageBubbles from '$lib/components/account/MessageBubbles.svelte'
  import type { Message as QuestionMessage } from '$lib/account/questions'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import Spelling from '$lib/components/editorial/Spelling.svelte'
  import { getContext } from 'svelte'
  import ProfilePicker from '$lib/components/editorial/ProfilePicker.svelte'
  import { findOption, type ProfileOptions } from '$lib/editorial/profileOptions'
  const options = getContext<ProfileOptions>('profileOptions')
  import SearchPreview from '$lib/components/editorial/SearchPreview.svelte'
  import { leadInput, leadResult, splitLead } from '$lib/searchCopy'
  import { messages } from '$lib/i18n'
  import { asksForHelp } from '$lib/kai/capabilities'
  const showCapabilities = getContext<(input: string) => void>('showKaiCapabilities')
  import GalleryUpload from '$lib/components/editorial/GalleryUpload.svelte'
  import {
    galleryRequest,
    profileRemoval,
    hideProfile,
    unsupportedRequest,
  } from '$lib/kai/workspace'
  import InlineFields from './InlineFields.svelte'
  import { receipt } from '$lib/kai/workflow'
  import TaskHistory from './TaskHistory.svelte'
  import { fieldLanguage } from '$lib/editorial/editorial'
  import StoryChanges from '$lib/components/editorial/StoryChanges.svelte'
  import { onDestroy, onMount, tick, untrack } from 'svelte'
  import type { Progress } from '$lib/kai/chatRecord'
  import Thinking from './Thinking.svelte'
  import { enter, contextOf, followChat, type Message } from '$lib/kai/chat'
  import {
    askOpenAI,
    unavailable,
    allowed,
    profileContext,
    requestsAddition,
    sensitive,
    keys,
    type Suggestion,
  } from '$lib/kai/dialog'
  import {
    inputs,
    galleryField,
    label,
    valueOf,
    question,
    assign,
    scopeFor,
    steps,
    type Entry,
  } from '$lib/kai/guide'
  import type { Locale } from '$lib/i18n'
  import Icon from '$lib/Icon.svelte'
  let {
    resume,
    form,
    path,
    lines = $bindable(),
    proposal,
    language,
    automatic,
    targeted,
    original,
    ai,
    hasPhoto,
    title,
    busy,
    details,
    dirty,
    notice,
    conversation,
    duplicates,
    manage,
  }: {
    manage: { path: string; label: string }[]
    resume?: Progress
    form: HTMLFormElement
    path: string
    lines: Message[]
    proposal?: Suggestion
    language: Locale
    automatic: boolean
    targeted: string[]
    original: string[]
    ai: boolean
    hasPhoto: boolean
    title: string
    busy: boolean
    details: () => void
    dirty: () => void
    notice: string
    conversation?: { asker: string; entries: QuestionMessage[] }
    duplicates: { id: string; location: string }[]
  } = $props()
  const kind = untrack(() => scopeFor(path))
  const fields = untrack(() => inputs(form))
  const field = (name: string) => fields.find((f) => f.name === name)
  const supportsGallery = untrack(
    () =>
      !targeted.length &&
      !!field('photo') &&
      (((kind === 'profile' || kind === 'newCat') && !!field('extra0')) || kind === 'story'),
  )
  const visibility = untrack(
    () => kind === 'profile' && !targeted.length && field('listed') && field('available'),
  )
  let hiding = $state(
    untrack(
      () =>
        !!visibility &&
        (resume?.hiding ??
          profileRemoval(lines.findLast((l) => l.role === 'user')?.text ?? '') === 'hide'),
    ),
  )
  let gallery = $state(
    untrack(
      () =>
        supportsGallery &&
        (resume?.gallery ??
          galleryRequest(lines.findLast((line) => line.role === 'user')?.text ?? '')),
    ),
  )
  const initial = untrack(() => steps(fields, kind, hasPhoto))
  const editing = untrack(
    () =>
      (!path.startsWith('/posteingang') &&
        !!form.querySelector<HTMLInputElement>('[name=version]')?.value) ||
      path.startsWith('/entwuerfe/') ||
      kind === 'page' ||
      (kind === 'profile' && !!field('name')?.value),
  )
  let current = $state.raw<Entry | undefined>(
    editing || untrack(() => targeted.length > 0)
      ? undefined
      : initial.find((f) => !(['name', 'location'].includes(f.name) && f.value)),
  )
  let answer = $state(''),
    problem = $state(''),
    waiting = $state(false),
    list = $state(editing || untrack(() => targeted.length > 0)),
    advanced = $state(false)
  let offer = $state<Suggestion | undefined>(
    untrack(() =>
      kind !== 'profile' && proposal?.intent === kind && proposal.edits.length
        ? proposal
        : undefined,
    ),
  )

  let completed = $state<string[]>(
    initial.filter((f) => ['name', 'location'].includes(f.name) && f.value).map((f) => f.name),
  )

  let version = $state(0)
  let choices = $derived.by(() => {
    void version
    return steps(fields, kind, hasPhoto)
  })
  let aiHere = $derived(ai && kind !== 'clarify')
  let editLanguage = $state(untrack(() => resume?.language ?? language))
  let previous = $state(false)
  const story = field('story')
  const canEditStory = $derived(kind === 'profile' && !!story && (!current || current === story))
  const integrate = 'Soll ich den Vorschlag in die bestehende Geschichte einarbeiten?'
  const retryAddition = $derived.by(() => {
    if (!followup || !canEditStory || answer) return ''
    if (followup === integrate)
      return 'Arbeite den letzten Vorschlag natürlich in die Geschichte ein.'
    const last = lines.findLast((line) => line.role === 'user' && !line.local)
    return last && requestsAddition(last.text) ? last.text : ''
  })

  // A routing proposal was generated before the editor confirmed which cat to edit.
  onMount(() => {
    if (
      resume ||
      kind !== 'profile' ||
      proposal?.intent !== kind ||
      !proposal.edits.length ||
      !aiHere
    )
      return
    const request = lines.findLast((line) => line.role === 'user' && !line.local)
    if (!request || sensitive(request.text)) return
    answer = request.text
    submitAnswer(true)
  })

  let requestController: AbortController | undefined
  let media = $state(''),
    video = $state(false)
  onDestroy(() => {
    requestController?.abort()
    if (media) URL.revokeObjectURL(media)
  })
  function select(next?: Entry) {
    followup = failed = ''
    current = next
    answer = problem = ''
    previous = false
    list = false
    advanced = false
  }
  function advance() {
    const next = choices.find(
      (f) => !completed.includes(f.name) && (!editing || !f.checkValidity() || f.name === 'rights'),
    )
    select(next)
  }
  function record(f: Entry) {
    if (f.name === 'listed' && f instanceof HTMLInputElement && !f.checked && field('available')) {
      assign(field('available')!, 'no')
      completed.push('available')
    }
    completed.push(f.name)
    const local = !allowed[kind].includes(f.name)
    lines.push(
      { role: 'assistant', text: label(f) + ' · ' + question(f), local },
      {
        role: 'user',
        text:
          f.type === 'file'
            ? valueOf(f)
              ? 'Datei hinzugefügt'
              : 'Ohne Anhang'
            : valueOf(f) || 'Ohne Angabe',
        local,
      },
    )
    lines.push(receipt(label(f).slice(0, 160), valueOf(f) ? 'Angabe übernommen.' : 'Übersprungen.'))
    dirty()
    version++
    advance()
  }
  function set(f: Entry, value: string) {
    if (f.hasAttribute('data-choice')) {
      const known = findOption(options[f.name === 'location' ? 'location' : 'personality'], value)
      if (!known) {
        problem = 'Bitte wähle eine vorhandene Option oder füge sie über die Liste hinzu.'
        return
      }
      value = known
    }
    const old = f.value
    if (!(f instanceof HTMLSelectElement) && f.maxLength > 0 && value.length > f.maxLength) {
      problem = 'Bitte kürzen. Maximal ' + f.maxLength + ' Zeichen.'
      return
    }
    assign(f, value)
    if (!f.checkValidity() || (value && !f.value && f.type !== 'checkbox')) {
      problem = f.validationMessage || 'Bitte Eingabe prüfen.'
      assign(f, old)
      return
    }
    record(f)
  }
  function attach(input: HTMLInputElement) {
    const f = field(input.name)
    const file = input.files?.[0]
    if (!file || !(f instanceof HTMLInputElement)) return
    f.files = input.files
    f.dispatchEvent(new Event('change', { bubbles: true }))
    if (media) URL.revokeObjectURL(media)
    media = URL.createObjectURL(file)
    video = file.type.startsWith('video/')
    if (f.name !== 'photo') completed.push('photo')
    record(f)
  }
  function labelFor(key: string) {
    const input = field(key)
    return input ? label(input) : key
  }
  function accept() {
    if (!offer) return
    const edits = offer.edits.map((e) => ({
      input: field(e.field),
      value: e.value,
    }))
    for (const { input, value } of edits) {
      if (
        !input ||
        input instanceof HTMLSelectElement ||
        !allowed[kind].includes(input.name) ||
        (input.maxLength > 0 && input.maxLength < value.length)
      ) {
        problem = 'Der Vorschlag passt nicht in diese Felder. Bitte anpassen.'
        return
      }
    }
    const missingChoice = edits.find(
      ({ input, value }) =>
        input?.hasAttribute('data-choice') &&
        value &&
        !findOption(options[input.name === 'location' ? 'location' : 'personality'], value),
    )
    archiveOffer()
    lines.push(
      receipt('Vorschlag übernommen', 'Du kannst die Angaben vor dem Speichern noch ändern.'),
    )
    for (const { input, value } of edits) {
      if (!input) continue
      assign(input, value)
      completed.push(input.name)
    }
    offer = undefined
    version++
    dirty()
    if (missingChoice?.input) {
      select(missingChoice.input)
      problem = 'Diese Angabe ist neu. Wähle eine Option oder speichere sie dauerhaft.'
    } else advance()
  }
  function archiveOffer() {
    if (!offer) return
    lines.push({
      role: 'assistant',
      text: ['Vorschlag', ...offer.edits.map((e) => labelFor(e.field) + ' · ' + e.value)].join(
        '\n',
      ),
    })
  }
  let followup = $state('')
  let failed = $state('')
  untrack(() => {
    if (!resume) return
    current = resume.current ? field(resume.current) : undefined
    answer = resume.answer
    completed = [...resume.completed]
    list = resume.list
    advanced = resume.advanced
    offer = resume.offer
    failed = resume.failed
    followup = resume.followup
    // Older chats can be paused at a rights question for a text-only draft.
    if (current?.name === 'rights' && !initial.includes(current)) advance()
    // Older chats stored a stand-alone sentence, never a full replacement.
    if (kind === 'profile' && resume.appendStory && offer) {
      archiveOffer()
      offer = undefined
      current = story
      followup = integrate
      lines.push({ role: 'assistant', text: followup, local: true })
    }
    const attached = fields.find((f) => f instanceof HTMLInputElement && f.files?.length)
    const file = attached instanceof HTMLInputElement && attached.files?.[0]
    if (file) {
      media = URL.createObjectURL(file)
      video = file.type.startsWith('video/')
    }
  })
  export function snapshot(): Progress {
    void version
    const last = lines.at(-1)
    return {
      current: current?.name,
      answer: waiting && last?.role === 'user' ? last.text : answer,
      completed: [...completed],
      list,
      gallery,
      hiding,
      advanced,
      language: editLanguage,
      offer,
      followup,
      failed,
    }
  }

  async function generate(retry = false) {
    const instruction = answer.trim()
    const focus = offer
      ? offer.edits.length === 1 &&
        offer.edits[0].field === current?.name &&
        !['name', 'location'].includes(current.name)
        ? offer.edits[0].field
        : ''
      : (keys.find((k) => k === current?.name && allowed[kind].includes(k)) ?? '')
    const source = (previous || kind === 'newCat') && current && focus ? current.value : ''
    const profile =
      kind === 'profile'
        ? profileContext.safeParse({
            name: field('name')?.value ?? '',
            location: field('location')?.value ?? '',
            sex: field('sex')?.value ?? 'unknown',
            headline: field('headline')?.value ?? '',
            personality: field('personality')?.value ?? '',
            story: story?.value ?? '',
            caption: field('caption')?.value ?? '',
          })
        : undefined
    if (profile && !profile.success) {
      problem =
        'Bitte prüfe die Profiltexte auf persönliche Angaben oder Links. Du kannst sie unter „Felder im Detail“ bearbeiten.'
      return
    }
    if (offer && !followup) archiveOffer()
    else if (current && focus && !followup && kind !== 'profile')
      lines.push({ role: 'assistant', text: label(current) + ' · ' + question(current) })
    const history = contextOf(lines)
    if (!retry) lines.push({ role: 'user', text: instruction })
    answer = problem = followup = failed = ''
    waiting = true
    dirty()
    requestController = new AbortController()
    try {
      const result = await askOpenAI(
        {
          scope: kind,
          language,
          instruction,
          history,
          focus,
          previous: source,
          consent: true,
          profile: profile?.data,
        },
        requestController.signal,
      )
      if (requestController.signal.aborted) return
      previous = false
      if (result.edits.length) {
        const unchanged =
          offer?.edits.filter((old) => !result.edits.some((edit) => edit.field === old.field)) ?? []
        offer = { ...result, edits: [...unchanged, ...result.edits] }
      } else {
        if (result.question === unavailable) {
          followup = ''
          lines.push({ role: 'assistant', local: true, text: unavailable })
          return
        }
        followup = result.question || 'Was soll ich am Text ändern?'
        lines.push({ role: 'assistant', text: followup })
      }
    } catch (e) {
      failed = instruction
      problem = e instanceof Error && e.name !== 'AbortError' ? e.message : 'Anfrage abgebrochen.'
    } finally {
      waiting = false
    }
  }
  let changes = $state(0)
  onMount(() => {
    const refresh = () => changes++
    form.addEventListener('input', refresh)
    return () => form.removeEventListener('input', refresh)
  })
  const snippetFields = $derived.by(() => {
    void changes
    if (kind === 'clarify' || targeted.length || path.startsWith('/seiten/arbeit')) return
    const locale = list ? editLanguage : language
    const prefix = locale === language ? '' : locale + '-'
    const get = (key: string) => field(prefix + key)?.value.trim() ?? ''
    const heading =
      kind === 'profile' || kind === 'newCat'
        ? [field('name')?.value || messages[locale].colony, field('location')?.value]
            .filter(Boolean)
            .join(' · ')
        : get(kind === 'page' ? 'field0' : 'title')
    const key = kind === 'page' ? 'field1' : kind === 'campaign' ? 'purpose' : 'story'
    return { heading, body: get(key), key, locale } as const
  })
  async function improve() {
    const source = snippetFields
    if (!aiHere || !source || waiting || busy || source.locale !== language) return
    const { opening, rest } = splitLead(source.body, language)
    const input = leadInput.safeParse({
      scope: kind,
      language,
      heading: source.heading,
      opening,
      consent: true,
    })
    if (!input.success) {
      problem =
        'Prüfe Titel und ersten Satz auf persönliche Angaben, Links und Länge. Der Entwurf bleibt unverändert.'
      return
    }
    problem = failed = ''
    lines.push({
      role: 'user',
      text: 'Schlage einen klareren Einstieg für die Suche vor.',
      local: true,
    })
    waiting = true
    dirty()
    requestController = new AbortController()
    try {
      const res = await fetch('/api/admin/dialog', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input.data),
        signal: requestController.signal,
      })
      if (!res.ok) throw Error()
      const result = leadResult.parse(await res.json())
      if (requestController.signal.aborted) return
      if (result.opening === opening) {
        lines.push(receipt('Einstieg geprüft', 'Der erste Satz kann so bleiben.'))
        return
      }
      const value = result.opening + rest
      const entry = field(source.key)
      if (
        !entry ||
        entry.value.trim() !== source.body ||
        entry instanceof HTMLSelectElement ||
        (entry.maxLength > 0 && value.length > entry.maxLength)
      )
        throw Error()
      offer = {
        intent: kind,
        subject: '',
        section: '',
        question: '',
        edits: [{ field: source.key, value }],
      }
    } catch {
      problem = 'Kein Vorschlag übernommen. Du kannst direkt weiterarbeiten.'
    } finally {
      waiting = false
      dirty()
    }
  }
  let editor = $state<InlineFields>()
  let galleryFieldName = $state('')
  function openGallery(name = '') {
    galleryFieldName = name
    gallery = true
    current = undefined
    dirty()
  }
  async function editField(item: Entry) {
    editLanguage = fieldLanguage(item.name)
    list = true
    if (supportsGallery && galleryField(item.name)) return openGallery(item.name)
    gallery = false
    await tick()
    editor?.revealField(item)
  }
  function save() {
    if (waiting || busy || !navigator.onLine) {
      problem = 'Zum Speichern brauchst du eine Verbindung.'
      return
    }
    const missing = fields.find((f) => !f.checkValidity())
    if (missing) {
      if (list || gallery) {
        void editField(missing)
      } else select(missing)
      problem = label(missing) + ' · ' + missing.validationMessage
      return
    }
    form.requestSubmit()
  }
  function send(e: SubmitEvent) {
    e.preventDefault()
    submitAnswer()
  }
  function submitAnswer(retry = false) {
    if (!answer.trim() || waiting || busy) return
    const input = answer.trim()
    if (asksForHelp(input)) {
      answer = ''
      showCapabilities(input)
      return
    }
    if (unsupportedRequest(input)) {
      lines.push(
        { role: 'user', text: input, local: true },
        { role: 'assistant', text: unavailable, local: true },
      )
      answer = ''
      dirty()
      return
    }
    const removal = visibility && profileRemoval(input)
    if (removal) {
      lines.push({ role: 'user', text: input, local: true })
      answer = ''
      if (removal === 'delete')
        lines.push({
          role: 'assistant',
          text: 'Eine endgültige Löschung ist nur ohne Patenschaften und Zahlungsvorgänge möglich.',
          local: true,
        })
      hiding = true
      dirty()
      return
    }
    hiding = false
    if (supportsGallery && !offer && galleryRequest(input)) {
      lines.push({ role: 'user', text: input, local: true })
      answer = problem = followup = ''
      gallery = true
      dirty()
      return
    }
    if (gallery) {
      gallery = false
      current = undefined
      list = true
    }
    if (canEditStory && !offer && requestsAddition(input)) {
      current = story
      list = false
    }
    if (
      kind === 'profile' &&
      (offer || (current === story && (aiHere || requestsAddition(input)))) &&
      (!aiHere || !navigator.onLine || sensitive(input))
    ) {
      problem =
        'Der Vorschlag konnte nicht erstellt werden. Prüfe Verbindung und persönliche Angaben. Die Geschichte bleibt unverändert.'
      return
    }
    if (!offer && current && ['name', 'location'].includes(current.name)) {
      const value = input
        .replace(
          current.name === 'name'
            ? /^(?:(?:die katze|der kater|er|sie) (?:hei(?:ss|ß)t|nennt sich)|name:)\s+/i
            : /^(?:in|standort:|(?:er|sie) (?:lebt|ist|wohnt) in)\s+/i,
          '',
        )
        .trim()
      set(current, value)
      return
    }
    if (
      aiHere &&
      (offer ||
        !current ||
        allowed[kind].includes(current.name) ||
        ['file', 'checkbox', 'select-one'].includes(current.type)) &&
      !sensitive(input) &&
      navigator.onLine
    ) {
      void generate(retry)
    } else if (current && !offer && !['file', 'checkbox', 'select-one'].includes(current.type))
      set(current, input)
    else {
      list = true
      problem = 'Bitte wähle eine Angabe für die direkte Eingabe ohne KI.'
    }
  }
</script>

{#snippet preview()}
  {#if !path.startsWith('/posteingang')}<Spelling
      {form}
      language={list ? editLanguage : language}
      {busy}
      onapply={() => {
        version++
        dirty()
      }}
    />{/if}
  {#if snippetFields}
    <SearchPreview
      heading={snippetFields.heading}
      body={snippetFields.body}
      language={snippetFields.locale}
      propose={aiHere && !busy && snippetFields.locale === language ? improve : undefined}
    />
  {/if}
{/snippet}
<div class="thread">
  <div class="messages" {@attach followChat}>
    <div class="bubble intro">
      <strong>{title}</strong>
      <p>
        {kind === 'page'
          ? 'Wir ändern den Text in der gewählten Sprache. Änderungen am deutschen Original setzen Übersetzungen zurück.'
          : path.startsWith('/entwuerfe/')
            ? form.dataset.timelineOnly === 'true'
              ? 'Keine aktiven Paten. Nach deiner Freigabe sehen künftige Paten das Update in der privaten Timeline. Es wird keine E-Mail verschickt.'
              : 'Das Update erscheint nach deiner Freigabe in der privaten Timeline. Wähle alle Paten oder eine Person. E-Mails gehen nur an Paten, die das wünschen.'
            : path.startsWith('/posteingang')
              ? 'Deine Antwort bleibt privat. Prüfe vor dem Senden den Empfänger.'
              : kind === 'clarify'
                ? 'Ich begleite dich Schritt für Schritt.'
                : 'Erst Vorschau, dann deine Freigabe.'}
      </p>
    </div>
    {#if conversation}<MessageBubbles locale={language} {...conversation} />{/if}
    <TaskHistory {lines} />
    {#if media && !gallery && !(list && supportsGallery)}{#if video}<video
          src={media}
          muted
          controls
          playsinline
        ></video>{:else}<img src={media} alt="Ausgewähltes Foto" />{/if}{/if}
    {#if duplicates.length}<p role="status">
        Bitte Identität prüfen. Gleicher Name im Bestand · {#each duplicates as c (c.id)}{c.location}<IdHint
            value={c.id}
            label="Katze"
          />{/each}
      </p>{/if}
    {#if notice}<p role="alert">{notice}</p>{/if}
    {#if waiting}<Thinking />
      <button class="pill" onclick={() => requestController?.abort()}>Antwort stoppen</button>
    {:else if hiding}
      <section class="summary kaiWidget" aria-label="Profil ausblenden">
        {#if profileRemoval(lines.findLast((l) => l.role === 'user')?.text ?? '') === 'delete'}
          <a class="pill" href="?step=delete">Löschung prüfen</a>
        {/if}
        <h3>{hideProfile}</h3>
        <p>
          Nach deiner Freigabe ist das Profil nicht mehr öffentlich sichtbar. Neue Patenschaften
          sind dann nicht mehr möglich. Bestehende Patenschaften und die Profildaten bleiben
          erhalten.
        </p>
        <button
          disabled={busy}
          onclick={() => {
            assign(field('listed')!, 'no')
            assign(field('available')!, 'no')
            hiding = false
            lines.push(receipt('Sichtbarkeit', 'Ausblenden zur Prüfung vorbereitet.'))
            dirty()
            save()
          }}>Ausblenden als Entwurf prüfen</button
        >
        <button
          class="pill"
          disabled={busy}
          onclick={() => {
            hiding = false
            dirty()
          }}>Abbrechen</button
        >
      </section>
    {:else if offer}
      <div class="bubble proposal">
        <strong>Vorschlag · noch nicht übernommen</strong>
        {#each offer.edits as edit (edit.field)}
          {#if field(edit.field)?.value}
            <b>{labelFor(edit.field)}</b>
            <StoryChanges
              before={field(edit.field)?.value ?? ''}
              after={edit.value}
              compact={edit.field !== 'story'}
            />
          {:else}
            <p><b>{labelFor(edit.field)}</b><br />{edit.value}</p>
          {/if}
        {/each}
        <p>Übernehmen oder im Chat weiter verfeinern?</p>
      </div>
      <button onclick={accept}>Vorschlag übernehmen</button>
      <button
        class="pill"
        onclick={() => {
          archiveOffer()
          lines.push({ role: 'user', text: 'Vorschlag verworfen' })
          offer = undefined
          problem = ''
        }}>Verwerfen</button
      >
    {:else if followup}
      {#if retryAddition}
        <button
          onclick={() => {
            answer = retryAddition
            submitAnswer(true)
          }}
          >{followup === integrate ? 'In Geschichte einarbeiten' : 'Ergänzung vorschlagen'}</button
        >
      {/if}
      <button class="pill" onclick={() => select(current)}>Zurück zur Eingabe</button>
    {:else if current}
      {#key current}
        <section class="questionWidget kaiWidget" aria-label={label(current)}>
          <div class="bubble" aria-live="polite">
            <small
              >{#if choices.includes(current) && choices.length > 1}Frage {choices.indexOf(
                  current,
                ) + 1} von {choices.length} ·
              {/if}{label(current)}</small
            ><b>{question(current)}</b>
            {#if valueOf(current) && !['checkbox', 'file', 'select-one'].includes(current.type)}
              <p>{valueOf(current)}</p>{/if}
          </div>
          {#if current.hasAttribute('data-choice')}
            <ProfilePicker field={current} selected={() => current && record(current)} />
          {:else if current instanceof HTMLSelectElement}
            {#each [...current.options] as opt, i (i)}<button
                class="pill"
                disabled={opt.disabled}
                onclick={() => current && set(current, opt.value)}>{opt.textContent}</button
              >{/each}
          {:else if current.type === 'checkbox'}
            <button class="pill" onclick={() => current && set(current, 'yes')}>Ja</button>
            {#if !current.required}<button
                class="pill"
                onclick={() => current && set(current, 'no')}>Nein</button
              >{/if}
          {:else if current.type === 'file'}
            {#each fields.filter((f) => f === current || (current?.name === 'photo' && ['camera', 'video'].includes(f.name))) as mediaInput (mediaInput.name)}
              {#if mediaInput instanceof HTMLInputElement}
                <label class="upload"
                  >{label(mediaInput)}<input
                    aria-label={label(mediaInput)}
                    type="file"
                    name={mediaInput.name}
                    accept={mediaInput.accept}
                    capture={mediaInput.name === 'camera' ? 'environment' : undefined}
                    onchange={(e) => attach(e.currentTarget)}
                  /></label
                >
              {/if}{/each}
          {/if}
          {#if current.name === 'name' && kind === 'newCat' && field('colony')}
            <button
              class="pill"
              onclick={() => {
                assign(field('colony')!, 'yes')
                record(current!)
              }}>Mitfutter-Katze ohne Namen</button
            >
          {/if}
          {#if (!current.required && !(current.name === 'story' && kind !== 'campaign') && !['alt', 'transcript', 'de-videoAlt'].includes(current.name) && !(kind === 'newCat' && current.name === 'name')) || (current.value.trim() && current.checkValidity())}
            {#if current.type !== 'checkbox'}<button
                class={valueOf(current) ? 'pill' : 'skipQuestion'}
                onclick={() => current && record(current)}
                >{valueOf(current) ? 'So lassen' : 'Überspringen'}</button
              >{/if}
          {/if}
        </section>
      {/key}
    {:else if gallery}
      <GalleryUpload
        bind:language={editLanguage}
        focusField={galleryFieldName}
        {form}
        {busy}
        submit={save}
        back={() => {
          gallery = false
          list = true
          current = undefined
          dirty()
        }}
      />
    {:else if list}
      {#if manage.length || visibility}
        <details class="manage">
          <summary>Eintrag verwalten</summary>
          {#if visibility && field('listed') instanceof HTMLInputElement && (field('listed') as HTMLInputElement).checked}
            <button type="button" class="pill" onclick={() => (hiding = true)}
              >Profil ausblenden</button
            >
          {/if}
          {#each manage as action (action.path)}
            <a href={action.path}>{action.label}</a>
          {/each}
          <small>Du prüfst die Folgen und bestätigst den Schritt separat.</small>
        </details>
      {/if}
      <InlineFields
        bind:this={editor}
        addPhoto={supportsGallery ? () => openGallery() : undefined}
        {preview}
        {fields}
        {targeted}
        {original}
        bind:language={editLanguage}
        submit={save}
        {busy}
      />
    {:else}
      <section class="summary" aria-label="Zusammenfassung">
        <div class="intro">
          <h3>Deine Zusammenfassung</h3>
          {#if path.startsWith('/posteingang')}
            <p>Nur für diese Unterhaltung. Prüfe deine Antwort vor dem Senden.</p>
          {:else}
            <p>Prüfe deine Angaben. Mit „Ändern“ kannst du sie anpassen.</p>
            {#if ai && automatic && language === 'de' && (kind !== 'clarify' || (path.startsWith('/entwuerfe/') && field('recipient')?.value === 'shared') || path.endsWith('/seite'))}
              <p class="translation">
                <strong>Übersetzungen</strong>OpenAI bereitet beim Speichern Deutsch (Schweiz),
                Englisch und Griechisch vor. Prüfe alle Fassungen vor der Freigabe.
              </p>
            {/if}
            <p>Erst deine Freigabe veröffentlicht den Entwurf.</p>
          {/if}
        </div>
        {#each choices.filter((item) => item.type !== 'file' || valueOf(item)) as item (item.name)}
          <button onclick={() => editField(item)}
            ><span
              ><b>{label(item)}</b><span data-copy={item.name}
                >{valueOf(item) || 'Ohne Angabe'}</span
              ></span
            ><em>Ändern</em></button
          >
        {/each}
      </section>
      {@render preview()}
      <button disabled={busy} onclick={save}
        >{path.startsWith('/posteingang')
          ? 'Antwort prüfen'
          : 'Entwurf speichern und prüfen'}</button
      >{/if}
    {#if problem}<p role="alert">{problem}</p>{/if}
    {#if failed}<button
        class="pill"
        onclick={() => {
          answer = failed
          failed = problem = ''
        }}>Nachricht bearbeiten</button
      >
      {#if current && !offer && kind !== 'profile' && allowed[kind].includes(current.name)}<button
          class="pill"
          onclick={() => current && set(current, failed)}>Text direkt übernehmen</button
        >{/if}{/if}
  </div>
  <div class="foot">
    {#if aiHere && kind !== 'profile' && kind !== 'newCat' && !offer && current && !['name', 'location'].includes(current.name) && allowed[kind].includes(current.name) && current.value}<label
        class="choice"
        ><input type="checkbox" bind:checked={previous} />Aktuellen Wortlaut an OpenAI mitsenden</label
      >{/if}
    {#if !gallery && (aiHere || offer || !current || !['file', 'checkbox', 'select-one'].includes(current.type))}
      <form onsubmit={send}>
        {#if current?.type === 'date'}<input type="date" aria-label="Datum" bind:value={answer} />
        {:else}<textarea
            aria-label="Deine Antwort im Chat"
            placeholder={offer
              ? 'Was soll ich anpassen?'
              : current
                ? 'Deine Antwort …'
                : 'Welche Angabe möchtest du ändern?'}
            rows={list ? 1 : 2}
            bind:value={answer}
            readonly={waiting}
            onkeydown={enter}
            maxlength={aiHere ? 2400 : 8000}
            oninput={dirty}
          ></textarea>{/if}
        <button aria-label="Antwort übernehmen" disabled={!answer.trim() || waiting || busy}
          ><Icon name="up" /></button
        >
      </form>
    {/if}
    <div class="tools">
      {#if current && !offer && !followup && !gallery && !hiding && choices.length > 1}
        <button
          type="button"
          class="plain"
          disabled={waiting || busy || !!answer.trim()}
          onclick={() => {
            current = undefined
            list = true
            problem = ''
            dirty()
          }}>Alle Angaben bearbeiten</button
        >
      {/if}
      <button class="plain" disabled={waiting} onclick={details}>Felder im Detail</button>
    </div>
  </div>
</div>

<style>
  .manage {
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
    padding: 0 12px;
    background: white;
    font-size: var(--kh-size-label);
  }
  .manage summary,
  .manage a {
    cursor: pointer;
    font-weight: 800;
    line-height: 1.4;
    padding-block: 12px;
  }
  .manage a {
    display: block;
    text-decoration: underline;
    color: var(--kh-palette-berry);
  }
  .manage small {
    display: block;
    padding-bottom: 10px;
  }

  .questionWidget .bubble {
    max-width: 100%;
    border: none;
    padding: 0;
    margin: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .messages > :is(.summary, .bubble, .questionWidget, button) {
      animation: appear 0.24s ease-out;
    }
    @keyframes appear {
      from {
        opacity: 0.3;
        transform: translateY(6px);
      }
    }
  }
  .summary {
    border: 1px solid var(--kh-border-divider);
    border-radius: 20px;
    overflow: hidden;
    background: white;
    margin: 10px 0 14px;
  }
  .summary .intro {
    background: var(--kh-palette-mist);
    padding: 16px;
  }
  .summary .intro p {
    white-space: normal;
    line-height: 1.5;
    margin: 8px 0 0;
  }
  .translation {
    border-block: 1px solid var(--kh-border-divider);
    padding-block: 10px;
  }
  .translation strong {
    display: block;
    margin-bottom: 3px;
  }
  button.skipQuestion,
  button.skipQuestion:hover {
    border: 0;
    background: transparent;
    box-shadow: none;
    padding: 0 6px;
    font-size: var(--kh-size-small);
    color: var(--kh-text-accent);
    width: auto;
  }
  button.skipQuestion:hover {
    text-decoration: underline;
  }
  .summary h3 {
    margin: 0;
    font: inherit;
    font-weight: 850;
    font-size: var(--kh-size-lead);
  }
  .summary p {
    margin: 6px 0 0;
    font-size: var(--kh-size-small);
  }
  .summary button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: left;
    width: 100%;
    border-radius: 0;
    border-bottom: 1px solid var(--kh-border-divider);
    color: inherit;
    background: white;
    box-shadow: none;
    padding: 9px 14px;
    gap: 12px;
    font-weight: 500;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .summary button:hover {
    background: var(--kh-palette-paper);
  }
  .summary b {
    display: block;
    font-size: var(--kh-size-small);
  }
  .summary em {
    font-size: var(--kh-size-small);
    font-family: inherit;
    font-style: normal;
    color: var(--kh-palette-pine);
    text-decoration: underline;
  }
  .thread {
    display: flex;
    flex-direction: column;
    min-height: 0;
    height: 100%;
    font-size: var(--kh-size-body);
  }
  .messages {
    flex: 1;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 8px 14px;
    min-height: 0;
  }
  .bubble {
    width: fit-content;
    max-width: var(--message-width, 84%);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    border-radius: 17px 17px 17px 4px;
    background: white;
    border: 1px solid var(--kh-border-divider);
    padding: 12px 15px;
    margin: 6px 0 14px;
  }
  .intro {
    padding-block: 9px;
  }
  .intro p {
    margin: 2px 0 0;
    font-size: var(--kh-size-small);
    line-height: 1.4;
  }
  p {
    margin: 0.5em 0;
    white-space: pre-wrap;
  }
  small {
    display: block;
    font-size: var(--kh-size-small);
    font-weight: 650;
  }
  button {
    min-height: 44px;
    font-size: var(--kh-size-label);
    line-height: 1.3;
  }
  .pill,
  .plain {
    background: white;
    color: var(--kh-palette-pine);
    border: 1px solid var(--kh-border-divider);
    box-shadow: none;
    min-height: 44px;
    max-width: calc(100% - 4px);
    line-height: 1.35;
    overflow-wrap: anywhere;
    padding: 8px 13px;
    width: auto;
    margin: 4px 2px;
  }
  .pill:hover {
    background: var(--kh-palette-mist);
  }
  img,
  video {
    display: block;
    width: 100%;
    max-height: 200px;
    object-fit: contain;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0 12px;
  }
  .tools .plain {
    font-size: var(--kh-size-small);
  }
  .foot {
    padding: 8px 12px 0;
    border-top: 1px solid var(--kh-border-divider);
    max-height: 45%;
    overflow: auto;
  }
  form {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0 0 6px;
  }
  form button {
    width: auto;
    padding: 10px;
    flex-shrink: 0;
  }
  textarea,
  input[type='date'] {
    flex: 1;
    min-width: 0;
    padding: 9px;
    resize: vertical;
    font: inherit;
  }
  .plain {
    background: transparent;
    color: var(--kh-palette-rose);
    padding: 0;
    border: 0;
    margin: 0;
  }
  .upload {
    display: block;
    padding: 10px;
    background: white;
    margin: 6px 0;
    border-radius: 12px;
  }
</style>
