<script lang="ts">
  import { messageGuard } from '$lib/account/messageGuard'
  import ResolveAnswer from '$lib/components/account/ResolveAnswer.svelte'
  import { placeName } from '$lib/places'
  import { enhance } from '$app/forms'
  import { goto, invalidateAll } from '$app/navigation'
  import { page } from '$app/state'
  import { getContext, tick } from 'svelte'
  import { slide } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import { mediaURL } from '$lib/profile'
  import Update from '$lib/components/account/Update.svelte'
  import { questions } from '$lib/account/questions'
  import { coverage } from '$lib/account/coverage'
  import { messages } from '$lib/i18n'
  import { giving, when } from '$lib/giving'
  import { disclosure } from '$lib/motion/disclosure'
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
  const l = $derived(data.locale),
    q = $derived(questions[l]),
    cat = $derived(data.cat),
    base = $derived(data.prefix + '/mein-bereich'),
    path = $derived(base + '/katzen/' + cat.id)
  const words = $derived(
    l === 'en'
      ? [
          'Time with',
          'Sponsor since',
          'All',
          'Messages',
          'Updates',
          'Send a new message',
          'Message',
          'Update',
          'No reply yet from the team',
          'Edit',
          'Edit history',
          'Save',
          'Cancel',
          'Newer',
          'Older',
          'No entries yet',
        ]
      : l === 'el'
        ? [
            'Μαζί με',
            'Ανάδοχος από',
            'Όλα',
            'Μηνύματα',
            'Νέα',
            'Νέο μήνυμα',
            'Μήνυμα',
            'Νέα',
            'Δεν υπάρχει ακόμη απάντηση',
            'Επεξεργασία',
            'Ιστορικό αλλαγών',
            'Αποθήκευση',
            'Ακύρωση',
            'Νεότερα',
            'Παλαιότερα',
            'Δεν υπάρχουν καταχωρίσεις',
          ]
        : [
            'Zeit mit',
            'Pate seit',
            'Alle',
            'Nachrichten',
            'Updates',
            'Neue Nachricht senden',
            'Nachricht',
            'Update',
            'Noch keine Antwort vom Team',
            'Bearbeiten',
            'Änderungsverlauf',
            'Speichern',
            'Abbrechen',
            'Neuere',
            'Ältere',
            'Noch keine Einträge',
          ],
  )
  let composing = $derived(page.url.searchParams.has('compose') && cat.ask)
  let editing = $state(''),
    busy = $state(false)

  let composer = $state<HTMLTextAreaElement>()
  const mayDiscard = messageGuard(
    () => l,
    () =>
      !!composer?.isConnected &&
      !!composer.value.trim() &&
      composer.value !==
        (composer.form?.querySelector<HTMLInputElement>('[name=original]')?.value ?? ''),
  )
  async function switchComposer(
    anchor: HTMLElement,
    mode: 'new' | 'edit' | 'reply' | 'close',
    id = '',
  ) {
    if (busy || !(await mayDiscard(anchor))) return
    composing = mode === 'new'
    replying = mode === 'reply' ? id : ''
    editing = mode === 'edit' ? id : ''
    await tick()
    if (mode !== 'close') composer?.focus({ preventScroll: true })
  }
  let replying = $state('')
  function feedback(node: HTMLFormElement) {
    const action = enhance(node)
    return () => action.destroy()
  }
  function submit(node: HTMLFormElement) {
    const action = enhance(node, ({ cancel, formData }) => {
      if (busy) return cancel()
      busy = true
      return async ({ result, update }) => {
        try {
          if (result.type === 'success') {
            editing = ''
            if (formData.has('thread')) {
              replying = ''
              await update()
              return
            }
            if (!formData.has('edit')) {
              if (composer) composer.value = ''
              composing = false
              await tick()

              await goto(path, { invalidateAll: true, noScroll: true, replaceState: true })
              return
            }
          }
          await update({ reset: false })
        } finally {
          busy = false
        }
      }
    })
    return () => action.destroy()
  }
  const postSeen = getContext<(id: string) => void>('postSeen')
  function readPost(post: string) {
    return (node: HTMLElement) => {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        void fetch(path, {
          method: 'POST',
          body: new URLSearchParams({ post }),
          headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
        })
          .then((r) => (r.ok ? postSeen(post) : undefined))
          .catch(() => {})
      })
      observer.observe(node)
      return () => observer.disconnect()
    }
  }
  function seen(thread: string, version: string) {
    return (node: HTMLElement) => {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        const body = new FormData()
        body.set('read', version)
        void fetch(base + '/fragen/' + cat.id + '/' + thread, {
          method: 'POST',
          body,
          headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
        })
          .then((r) => (r.ok ? invalidateAll() : undefined))
          .catch(() => {})
      })
      observer.observe(node)
      return () => observer.disconnect()
    }
  }
</script>

<div class="finance timeline">
  <a class="back-link" href={base + '/patenschaften'}>{giving[l].plans}</a>
  <header>
    {#if cat.photo}<img
        src={mediaURL(cat.photo, false, 480)}
        alt={cat.alt ?? ''}
        lang={cat.language}
      />{/if}
    <div>
      <h1>{words[0]} <em>{cat.name ?? messages[l].colony}</em></h1>
      {#if cat.startDay}<strong>{words[1]} {cat.startDay}</strong>{/if}
      <small>{placeName(cat.location, l)}</small>
    </div>
  </header>
  {#if !cat.active}<p>{coverage[l].ended}</p>{/if}
  <div id="updates">
    <nav>
      {#each ['all', 'messages', 'updates'] as type, i (type)}
        <a
          data-sveltekit-noscroll
          href={path + (i ? '?type=' + type : '')}
          aria-current={!data.focus && data.filter === type ? 'page' : undefined}>{words[2 + i]}</a
        >
      {/each}
    </nav>
    {#if cat.active && cat.months > 0 && cat.months % 12 === 0 && cat.days === 0}
      <p class="milestone">
        {l === 'en'
          ? 'Happy anniversary!'
          : l === 'el'
            ? 'Χρόνια πολλά!'
            : 'Alles Liebe zum Jahrestag!'} ♡ {cat.name ?? messages[l].colony}
      </p>
    {/if}
    {#if cat.ask}
      <div class="composer">
        {#if composing}
          <form
            method="POST"
            {@attach submit}
            transition:slide={{ duration: prefersReducedMotion.current ? 0 : 280 }}
          >
            <input type="hidden" name="key" value={data.key} />
            <label
              >{words[5]}<textarea
                bind:this={composer}
                name="message"
                rows="4"
                required
                maxlength="4000"
              ></textarea></label
            >
            <button disabled={busy}>{q.send} →</button><button
              type="button"
              class="plain"
              disabled={busy}
              onclick={(event) => switchComposer(event.currentTarget, 'close')}>{words[12]}</button
            >
          </form>
        {:else}<button
            class="plain"
            transition:slide={{ duration: prefersReducedMotion.current ? 0 : 280 }}
            onclick={(event) => switchComposer(event.currentTarget, 'new')}>{words[5]}</button
          >{/if}
      </div>
    {/if}
    {#if form && 'invalid' in form && !('resolved' in form)}<p role="alert">
        {form.invalid ? q.invalid : q.stale}
      </p>{/if}
    {#each data.items as item (item.id)}
      <section class={['moment', { message: !item.post }]} id={'thread-' + item.id}>
        <time datetime={item.stamp}
          >{new Intl.DateTimeFormat(l, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            timeZone: 'Europe/Zurich',
          }).format(new Date(item.stamp))}</time
        >
        <div class="line">
          <i><Icon name={item.post ? 'paw' : 'chat'} size={17} /></i>
          <h2>{item.post ? words[7] : words[6]}</h2>
          {#if item.post}<div {@attach item.seen ? undefined : readPost(item.id)}>
              <Update post={item.post} locale={l} timeline />
            </div>
            <form class="thanks" method="POST" {@attach feedback}>
              <input type="hidden" name="post" value={item.id} /><input
                type="hidden"
                name="reaction"
                value={item.heart ? 'no' : 'yes'}
              /><button aria-pressed={item.heart}
                >{item.heart ? '♥' : '♡'}
                {l === 'en' ? 'Thank you' : l === 'el' ? 'Ευχαριστώ' : 'Danke'}</button
              >
            </form>
          {:else}
            <div class="paper exchange">
              {#each item.entries as entry, i (entry.id)}
                <div
                  class={['note', { reply: entry.answer }]}
                  {@attach item.unread && entry.answer && i === item.lastReply
                    ? seen(item.id, item.version)
                    : undefined}
                >
                  <strong>{entry.answer ? 'KatzenHerz' : q.you}</strong>
                  {#if entry.editable && editing === entry.id}
                    <form method="POST" {@attach submit}>
                      <input type="hidden" name="edit" value={entry.id} /><input
                        type="hidden"
                        name="original"
                        value={entry.body}
                      />
                      <textarea
                        bind:this={composer}
                        name="message"
                        aria-label={words[9]}
                        value={entry.body}
                        required
                        maxlength="4000"
                        rows="4"
                      ></textarea>
                      <button disabled={busy}>{words[11]}</button><button
                        type="button"
                        class="plain"
                        disabled={busy}
                        onclick={(event) => switchComposer(event.currentTarget, 'close')}
                        >{words[12]}</button
                      >
                    </form>
                  {:else}
                    <p dir="auto">{entry.body}</p>
                    {#if entry.editable}<button
                        class="plain"
                        onclick={(event) => switchComposer(event.currentTarget, 'edit', entry.id)}
                        ><Icon name="pen" size={15} />{words[9]}</button
                      >{/if}
                    {#if entry.edits.length}<details {@attach disclosure}>
                        <summary>{words[10]} ({entry.edits.length})</summary>
                        <div>
                          {#each entry.edits as edit (edit.edited)}<small
                              >{when(l, edit.edited)}</small
                            >
                            <p>{edit.previous}</p>{/each}
                        </div>
                      </details>{/if}
                  {/if}
                </div>
              {/each}
              {#if !item.entries.at(-1)?.answer}<small>{words[8]}</small>{/if}
              {#if item.closed}<small>{q.closed}</small>{:else}
                {#if replying === item.id}
                  <form
                    method="POST"
                    {@attach submit}
                    transition:slide={{ duration: prefersReducedMotion.current ? 0 : 180 }}
                  >
                    <input name="key" type="hidden" value={data.key} /><input
                      name="thread"
                      type="hidden"
                      value={item.id}
                    />
                    <textarea
                      bind:this={composer}
                      name="message"
                      aria-label={q.send}
                      maxlength="4000"
                      required
                      rows="3"
                    ></textarea>
                    <button disabled={busy}>{q.send} →</button><button
                      type="button"
                      onclick={(event) => switchComposer(event.currentTarget, 'close')}
                      >{l === 'en' ? 'Cancel' : l === 'el' ? 'Άκυρο' : 'Abbrechen'}</button
                    >
                  </form>
                {:else}<button
                    class="respond"
                    onclick={(event) => switchComposer(event.currentTarget, 'reply', item.id)}
                    >{l === 'en' ? 'Reply' : l === 'el' ? 'Απάντηση' : 'Antworten'}</button
                  >{#if item.entries.at(-1)?.answer}<ResolveAnswer
                      thread={item.id}
                      answer={item.version}
                      locale={l}
                    />{/if}{/if}
                <a class="follow" href={base + '/fragen/' + cat.id + '/' + item.id}
                  >{l.startsWith('de')
                    ? 'Gespräch öffnen'
                    : l === 'en'
                      ? 'Open conversation'
                      : 'Άνοιγμα συνομιλίας'} →</a
                >{/if}
            </div>
          {/if}
        </div>
      </section>
    {:else}<p>{words[15]}</p>{/each}
    {#if !data.older && data.filter === 'all' && !data.focus && cat.startDay}
      <p class="milestone">
        ♡ {cat.startDay} · {l === 'en'
          ? 'Your journey together began'
          : l === 'el'
            ? 'Η αρχή της αναδοχής σας'
            : 'Der Beginn eurer gemeinsamen Zeit'}
      </p>{/if}
  </div>
  <nav>
    {#if data.newer}<a
        rel="prev"
        href={path + '?type=' + data.filter + '&newer=' + data.newer + '#updates'}>← {words[13]}</a
      >{/if}
    {#if data.older}<a
        rel="next"
        href={path + '?type=' + data.filter + '&older=' + data.older + '#updates'}>{words[14]} →</a
      >{/if}
  </nav>
</div>

<style>
  .milestone,
  .thanks button {
    background: var(--kh-palette-petal);
    border-radius: 2rem;
    padding: 0.6rem 1rem;
    color: var(--kh-text-accent);
    text-align: center;
  }
  .thanks {
    display: flex;
    justify-content: flex-end;
  }
  .thanks [aria-pressed='true'] {
    background: var(--kh-text-accent);
    color: white;
  }
  header,
  nav {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  header {
    margin: 24px 0;
    gap: 24px;
  }
  header img {
    width: clamp(74px, 13vw, 132px);
    aspect-ratio: 1;
    object-fit: cover;
    border: 5px solid white;
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-4deg);
    border-radius: 10px;
  }
  header div {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .timeline header h1 {
    margin: 0 0 6px;
  }
  small,
  .follow {
    display: block;
    color: var(--kh-text-secondary);
    font-size: var(--kh-size-label);
  }
  .follow {
    margin-top: 12px;
  }
  nav {
    gap: 4px;
  }
  nav a,
  .timeline button.plain {
    padding: 9px 12px;
    color: var(--kh-text-accent);
    background: none;
    width: auto;
    font-size: var(--kh-size-label);
    min-height: 40px;
  }
  nav a[aria-current],
  nav a:hover,
  .timeline .plain:hover {
    background: var(--kh-surface-private);
    border-radius: 24px;
  }
  .composer {
    margin: 14px 0 26px;
  }
  form {
    padding-block: 12px;
  }
  textarea {
    display: block;
    width: 100%;
    margin-block: 10px;
  }
  .moment {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 24px;
    overflow-wrap: anywhere;
  }
  time {
    font-size: var(--kh-size-small);
    font-weight: 700;
    color: var(--kh-text-secondary);
    padding-top: 6px;
    text-align: right;
  }
  .line {
    position: relative;
    padding: 0 0 26px 32px;
    border-left: 2px solid var(--kh-border-divider);
    min-width: 0;
  }
  .moment:last-of-type .line {
    border-color: transparent;
  }
  i {
    position: absolute;
    top: 0;
    left: -18px;
    border-radius: 50%;
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    background: var(--kh-surface-private);
    color: var(--kh-palette-pine);
  }
  .message i {
    background: var(--kh-palette-cream);
    color: var(--kh-text-accent);
  }
  .timeline h2 {
    font-size: var(--kh-size-entry);
    line-height: 34px;
    margin: 0 0 12px;
  }
  .timeline .exchange {
    background: var(--kh-palette-paper);
    border: 1px solid var(--kh-palette-sand);
    padding: clamp(14px, 2.4vw, 24px);
    border-radius: 24px;
    display: grid;
    gap: 12px;
    box-shadow: none;
  }
  .note {
    background: white;
    padding: 14px 18px;
    border-radius: 18px 18px 4px 18px;
    justify-self: end;
    width: fit-content;
    min-width: 0;
    max-width: 94%;
    box-shadow: 0 2px 9px #45240808;
  }
  .note:has(form) {
    width: 100%;
    max-width: 100%;
  }
  .note.reply {
    background: var(--kh-surface-private);
    justify-self: start;
    border-radius: 18px 18px 18px 4px;
  }
  .exchange > small {
    color: var(--kh-text-secondary);
  }
  .exchange .respond {
    justify-self: start;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    padding: 0.5rem 1rem;
    border-radius: 2rem;
  }
  .exchange .follow {
    justify-self: start;
    font-size: var(--kh-size-label);
  }
  .note strong {
    font-size: var(--kh-size-small);
  }
  .note p {
    white-space: pre-wrap;
    margin: 6px 0;
  }
  .reply strong {
    color: var(--kh-text-accent);
  }
  .note details,
  .timeline .note button.plain {
    font-size: var(--kh-size-small);
    display: inline-block;
    padding: 6px;
    vertical-align: top;
  }
  .note details[open] {
    display: block;
  }
  @media (max-width: 600px) {
    .moment {
      grid-template-columns: 4.7rem minmax(0, 1fr);
      gap: 18px;
    }
    time {
      line-height: 1.45;
      overflow-wrap: normal;
      word-break: normal;
      font-size: var(--kh-size-small);
    }
    .line {
      padding-left: 17px;
    }
    .note {
      max-width: 100%;
      padding: 12px;
    }
    .timeline .paper {
      padding: 14px;
    }
    nav a {
      font-size: var(--kh-size-small);
      padding: 8px;
    }
  }
</style>
