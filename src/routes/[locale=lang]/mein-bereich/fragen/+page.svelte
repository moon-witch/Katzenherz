<script lang="ts">
  import { goto } from '$app/navigation'
  import { deserialize } from '$app/forms'
  import { page } from '$app/state'
  import { inbox } from '$lib/account/inbox'
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import { messages } from '$lib/i18n'
  import { questions } from '$lib/account/questions'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let dialog: HTMLDialogElement
  let animal = $state('')
  let busy = $state(false),
    problem = $state(false),
    token = $state(''),
    body = $state(''),
    topic = $state('3')
  let labels = $derived(association[data.locale].form)
  let title = $derived(
    data.locale === 'en' ? 'New message' : data.locale === 'el' ? 'Νέο μήνυμα' : 'Neue Nachricht',
  )
  function open(id = '') {
    animal = id
    token = ''
    body = ''
    problem = false
    topic = '3'
    dialog.showModal()
  }
  $effect(() => {
    const target = page.url.searchParams.get('compose')
    if (target === 'team' || data.cats.some((cat) => cat.id === target))
      open(target === 'team' ? '' : target!)
  })
  async function send(e: SubmitEvent) {
    e.preventDefault()
    if (busy) return
    busy = true
    problem = false
    try {
      const payload = new FormData(e.currentTarget as HTMLFormElement)
      const res = await fetch(animal ? base + '/fragen/' + animal : data.prefix + '/kontakt', {
        method: 'POST',
        body: payload,
        headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
      })
      const result = deserialize(await res.text())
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
    <section class="paper">
      <h2>{t.list}</h2>
      <p><Icon name="lock" size={17} />{t.privacy}</p>
      <div class="threads">
        {#each data.items as item (item.id)}
          <a
            class={['member-link', { unread: item.unread }]}
            href={base + '/fragen/' + (item.animal ?? 'kontakt') + '/' + item.id}
          >
            <Icon name="chat" /><span
              >{item.topic
                ? inbox[data.locale].contact + ' · ' + association[data.locale].form[item.topic]
                : (item.name ?? messages[data.locale].colony) + ' · ' + item.location}<small
                >{item.closed ? t.closed : item.answered ? t.answered : t.open} · {when(
                  data.locale,
                  item.updated,
                )}</small
              ></span
            ><Icon name="arrow" />
          </a>
        {:else}<p>{t.empty}</p>{/each}
      </div>
    </section>
  </div>
  <aside>
    <div class="paper sage">
      <h2>{title}</h2>
      <button class="member-link" onclick={() => open()}
        ><Icon name="mail" />{inbox[data.locale].write}<Icon name="arrow" /></button
      >
      {#each data.cats as cat (cat.id)}
        <button class="member-link" onclick={() => open(cat.id)}
          ><Icon name="paw" />{cat.name ?? messages[data.locale].colony} · {cat.location}<Icon
            name="arrow"
          /></button
        >
      {/each}
    </div>
    <a class="member-link" href={base + '/benachrichtigungen'}
      ><Icon name="settings" />{giving[data.locale].preferences}<Icon name="arrow" /></a
    >
  </aside>
</div>

<dialog
  bind:this={dialog}
  aria-label={title}
  oncancel={(e) => {
    if (busy) e.preventDefault()
  }}
>
  <form onsubmit={send} method="post">
    <div class="heading">
      <h2>{title}</h2>
      <button
        type="button"
        disabled={busy}
        aria-label={data.locale === 'en'
          ? 'Close'
          : data.locale === 'el'
            ? 'Κλείσιμο'
            : 'Schliessen'}
        onclick={() => dialog.close()}>×</button
      >
    </div>
    {#if animal}<strong
        >{t.title}
        {data.cats.find((c) => c.id === animal)?.name ?? messages[data.locale].colony}</strong
      >
      <input type="hidden" name="key" value={data.key} />
    {:else}
      <input type="hidden" name="email" value={data.person.email} />
      <input
        type="hidden"
        name="name"
        value={data.person.name || data.person.email.split('@')[0]}
      />
      <input type="hidden" name="step" value={token ? 'send' : 'preview'} />
      <input type="hidden" name="token" value={token} />
      {#if token}<strong>{labels[Number(topic)]}</strong><input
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
    {/if}
    <label
      >{animal ? t.label : labels[6]}<textarea
        name="message"
        rows="6"
        required
        maxlength={animal ? 4000 : 2000}
        readonly={!!token}
        bind:value={body}
      ></textarea></label
    >
    {#if !animal}<small>{labels[7]}</small>{/if}
    {#if problem}<p role="alert">{labels[13]}</p>{/if}
    <div class="workflow-actions">
      {#if token}<button type="button" disabled={busy} onclick={() => (token = '')}
          >{labels[9]}</button
        >{/if}
      <button disabled={busy || !body.trim()}>{animal ? t.send : labels[token ? 10 : 8]} →</button>
    </div>
  </form>
</dialog>

<style>
  .threads {
    overscroll-behavior: contain;
    max-height: 22.5rem;
    overflow: auto;
  }
  .threads a {
    box-sizing: border-box;
    height: 4.5rem;
  }
  .threads span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }
  .threads .unread {
    background: var(--kh-surface-private);
    font-weight: 800;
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
    font-size: 1rem;
    color: var(--kh-text-secondary);
  }
</style>
