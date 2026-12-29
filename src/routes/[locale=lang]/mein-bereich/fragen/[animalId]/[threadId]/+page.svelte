<script lang="ts">
  import { messageGuard } from '$lib/account/messageGuard'
  import { certificateHelp } from '$lib/account/documents'
  import ResolveAnswer from '$lib/components/account/ResolveAnswer.svelte'
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import Conversation from '$lib/components/account/Conversation.svelte'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import { invalidateAll } from '$app/navigation'
  let { data, form } = $props()
  let t = $derived(questions[data.locale]),
    base = $derived(data.prefix + '/mein-bereich')
  $effect(() => {
    const last = data.entries.at(-1)
    if (!last || !data.items.some((item) => item.id === data.thread && item.unread)) return
    const body = new FormData()
    body.set('read', last.id)
    void fetch(location.pathname, {
      method: 'POST',
      body,
      headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
    })
      .then((r) => {
        if (r.ok) return invalidateAll()
      })
      .catch(() => {})
  })
  let busy = $state(false),
    drafting = $state(false)
  messageGuard(
    () => data.locale,
    () => drafting && !busy,
  )
</script>

<svelte:window onpageshow={() => (busy = false)} />
<div class="finance">
  <a class="back-link" href={base + '/fragen'}>{t.list}</a>
  <h1>
    {#if data.topic}{association[data.locale].nav.kontakt}
      <em
        >{data.certificateYear
          ? certificateHelp(data.locale, data.certificateYear).title
          : association[data.locale].form[data.topic]}</em
      >{:else}{t.title}
      <em>{data.cat.name ?? messages[data.locale].colony}</em>{/if}
  </h1>
  <p class="member-lead"><Icon name="lock" size={17} />{t.privacy} · {data.cat.location}</p>
  <Conversation cat={data.cat} entries={data.entries} locale={data.locale}>
    {#if form && !('resolved' in form)}<p role="alert">{form.invalid ? t.invalid : t.stale}</p>{/if}
    {#if data.closed}<p role="status">{t.closed}</p>
    {:else}
      {#if data.entries.at(-1)?.answer}<ResolveAnswer
          disabled={drafting || busy}
          thread={data.thread}
          answer={data.entries[data.entries.length - 1].id}
          locale={data.locale}
        />{/if}
      <form class="reply" method="POST" aria-busy={busy} onsubmit={() => (busy = true)}>
        <input name="key" type="hidden" value={data.key} />
        <label
          >{t.label}<textarea
            oninput={(event) => (drafting = !!event.currentTarget.value.trim())}
            name="message"
            rows="4"
            maxlength="4000"
            required
          ></textarea></label
        >
        <button disabled={busy}>{t.send} →</button>
      </form>
    {/if}
  </Conversation>
</div>

<style>
  .reply {
    border-top: 1px solid var(--kh-border-divider);
    padding-top: 20px;
    display: grid;
    gap: 12px;
  }
  .reply button {
    justify-self: end;
  }
  .member-lead {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--kh-size-body);
  }
  textarea {
    margin-top: 8px;
  }
</style>
