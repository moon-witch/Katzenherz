<script lang="ts">
  import { messageGuard } from '$lib/account/messageGuard'
  import { certificateHelp } from '$lib/account/documents'
  let year = $state<number | null>(null)
  import { album } from '$lib/album'
  import { placeName } from '$lib/places'
  import { goto } from '$app/navigation'
  import { deserialize } from '$app/forms'
  import { page } from '$app/state'
  import { inbox } from '$lib/account/inbox'
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import { messages } from '$lib/i18n'
  import { questions } from '$lib/account/questions'
  import { when } from '$lib/giving'
  let { data } = $props()
  let dialog: HTMLDialogElement
  import ThreadList from '$lib/components/account/ThreadList.svelte'
  let busy = $state(false),
    problem = $state(false),
    token = $state(''),
    body = $state(''),
    topic = $state('3')
  let labels = $derived(association[data.locale].form)
  let title = $derived(
    data.locale === 'en' ? 'New message' : data.locale === 'el' ? 'Νέο μήνυμα' : 'Neue Nachricht',
  )
  let initialText = $state('')
  const mayDiscard = messageGuard(
    () => data.locale,
    () => !!dialog?.open && !!body.trim() && body !== initialText,
  )
  async function dismiss() {
    if (!busy && (await mayDiscard(dialog.querySelector('button')!))) {
      dialog.close()
      body = token = ''
    }
  }
  function open(requested?: number, transfer?: string) {
    year = typeof requested === 'number' ? requested : null
    token = ''
    const text = requested ? certificateHelp(data.locale, requested).body : (transfer ?? '')
    body = text
    initialText = text
    problem = false
    topic = requested ? '5' : transfer ? '4' : '3'
    dialog.showModal()
  }
  $effect(() => {
    const target = page.url.searchParams.get('compose')
    const value = page.url.searchParams.get('year') ?? ''
    if (target === 'transfer' && data.transfer) {
      const cat =
        (data.transfer.name ?? messages[data.locale].colony) +
        ' · ' +
        placeName(data.transfer.location, data.locale)
      open(
        undefined,
        data.locale === 'en'
          ? `Hi Pascale, I have a question about my sponsorship (${cat}).\n\n`
          : data.locale === 'el'
            ? `Γεια σου Pascale, έχω μια ερώτηση για την αναδοχή μου (${cat}).\n\n`
            : `Liebe Pascale, ich habe eine Frage zu meiner Patenschaft (${cat}).\n\n`,
      )
    } else if (target === 'team')
      open(
        /^\d{4}$/.test(value) && Number(value) >= 1900 && Number(value) <= new Date().getFullYear()
          ? Number(value)
          : undefined,
      )
  })
  async function send(e: SubmitEvent) {
    e.preventDefault()
    if (busy) return
    busy = true
    problem = false
    try {
      const payload = new FormData(e.currentTarget as HTMLFormElement)
      const res = await fetch(data.prefix + '/kontakt', {
        method: 'POST',
        body: payload,
        headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
      })
      const result = deserialize(await res.text())
      if ((result.type === 'success' && result.data?.thread) || result.type === 'redirect')
        dialog.close()
      if (result.type === 'redirect') await goto(result.location, { invalidateAll: true })
      else if (result.type === 'success' && result.data?.state === 'preview')
        token = String(result.data.token)
      else if (result.type === 'success' && result.data?.thread)
        await goto(base + '/fragen/kontakt/' + result.data.thread, { invalidateAll: true })
      else throw Error()
    } catch {
      problem = true
      token = ''
    } finally {
      busy = false
    }
  }
  let t = $derived(questions[data.locale]),
    base = $derived(data.prefix + '/mein-bereich')
</script>

<h1>
  {#if data.locale.startsWith('de')}Deine <em>Nachrichten</em>{:else}{data.locale === 'en'
      ? 'Messages'
      : 'Μηνύματα'}{/if}
</h1>
<p class="member-lead">{inbox[data.locale].intro}</p>
<div class="member-columns">
  <div>
    {#each [false, true] as sponsored (sponsored)}
      <section class="paper">
        <h2>
          {sponsored
            ? data.locale === 'en'
              ? 'Sponsorships'
              : data.locale === 'el'
                ? 'Αναδοχές'
                : 'Patenschaften'
            : data.locale === 'en'
              ? 'General questions'
              : data.locale === 'el'
                ? 'Γενικές ερωτήσεις'
                : 'Allgemeine Fragen'}
        </h2>
        <ThreadList>
          {#each data.items.filter((item) => !!item.animal === sponsored) as item (item.id)}
            <a
              class={['member-link', { unread: item.unread }]}
              href={item.animal
                ? base + '/katzen/' + item.animal + '?thread=' + item.id + '#thread-' + item.id
                : base + '/fragen/kontakt/' + item.id}
            >
              <Icon name="chat" /><span
                >{item.certificateYear
                  ? certificateHelp(data.locale, item.certificateYear).title
                  : item.topic
                    ? association[data.locale].form[item.topic]
                    : (item.name ?? messages[data.locale].colony) +
                      ' · ' +
                      placeName(item.location ?? '', data.locale)}
                <small
                  >{item.closed ? t.closed : item.answered ? t.answered : t.open} · {when(
                    data.locale,
                    item.updated,
                  )}</small
                ><small class="preview">{item.preview}</small></span
              ><Icon name="arrow" /></a
            >
          {:else}<p>{t.empty}</p>{/each}
        </ThreadList>
      </section>
    {/each}
  </div>
  <aside>
    <div class="paper sage">
      <h2>{title}</h2>
      <button class="member-link" onclick={() => open()}
        ><Icon name="mail" />{inbox[data.locale].write}<Icon name="arrow" /></button
      >
      {#each data.cats as cat (cat.id)}
        <a class="member-link" href={base + '/katzen/' + cat.id + '?compose=1#updates'}
          ><Icon name="paw" />{cat.name ?? messages[data.locale].colony} · {placeName(
            cat.location,
            data.locale,
          )}<Icon name="arrow" /></a
        >
      {/each}
    </div>
  </aside>
</div>

<dialog
  bind:this={dialog}
  aria-label={title}
  oncancel={(e) => {
    e.preventDefault()
    void dismiss()
  }}
>
  <form onsubmit={send} method="post">
    <div class="heading">
      <h2>{title}</h2>
      <button type="button" disabled={busy} aria-label={album[data.locale].close} onclick={dismiss}
        >×</button
      >
    </div>
    <input type="hidden" name="email" value={data.person.email} />
    <input type="hidden" name="name" value={data.person.name || data.person.email.split('@')[0]} />
    <input type="hidden" name="step" value={token ? 'send' : 'preview'} />
    <input type="hidden" name="token" value={token} />
    {#if year}<strong>{certificateHelp(data.locale, year).title}</strong><input
        type="hidden"
        name="certificateYear"
        value={year}
      /><input type="hidden" name="topic" value="5" />
    {:else if token}<strong>{labels[Number(topic)]}</strong><input
        type="hidden"
        name="topic"
        value={topic}
      />
    {:else}<label
        >{labels[2]}<select name="topic" bind:value={topic}
          >{#each ['3', '4', '5'] as option (option)}<option value={option}
              >{labels[Number(option)]}</option
            >{/each}</select
        ></label
      >{/if}
    <label
      >{labels[6]}<textarea
        name="message"
        rows="6"
        required
        maxlength="2000"
        readonly={!!token}
        bind:value={body}
      ></textarea></label
    >
    <small>{labels[7]}</small>
    {#if problem}<p role="alert">{labels[13]}</p>{/if}
    <div class="workflow-actions">
      {#if token}<button type="button" disabled={busy} onclick={() => (token = '')}
          >{labels[9]}</button
        >{/if}
      <button disabled={busy || !body.trim()}>{labels[token ? 10 : 8]} →</button>
    </div>
  </form>
</dialog>

<style>
  .preview {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    display: block;
    max-width: min(45vw, 22rem);
  }
  section + section {
    margin-top: 18px;
  }
  button.member-link {
    background: none;
    width: 100%;
    text-align: left;
  }
  dialog {
    border: 0;
    border-radius: 26px;
    padding: clamp(16px, 4vw, 32px);
    width: min(92vw, 510px);
    color: inherit;
    background: var(--kh-surface-raised);
  }
  @media (prefers-reduced-motion: no-preference) {
    dialog[open] {
      animation: compose-in 0.24s ease-out;
    }
  }
  @keyframes compose-in {
    from {
      opacity: 0;
      transform: translateY(9px);
    }
  }
  dialog::backdrop {
    background: #19332966;
  }
  dialog form {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
  .heading button {
    width: 44px;
    height: 44px;
  }
  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h2 {
    margin: 0;
  }
  textarea,
  select {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 10px;
    font: inherit;
    color: inherit;
    border: 1px solid var(--kh-border-divider);
    border-radius: 14px;
  }
  .member-link + .member-link {
    border-top: 1px solid var(--kh-border-divider);
    border-radius: 0;
  }
  section p {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--kh-size-body);
    color: var(--kh-text-secondary);
  }
</style>
