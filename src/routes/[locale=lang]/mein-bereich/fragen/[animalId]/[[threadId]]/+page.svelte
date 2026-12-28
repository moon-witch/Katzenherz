<script lang="ts">
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import Conversation from '$lib/components/account/Conversation.svelte'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import { when } from '$lib/giving'
  let { data, form } = $props()
  let t = $derived(questions[data.locale]),
    base = $derived(data.prefix + '/mein-bereich'),
    path = $derived(base + '/fragen/' + (data.animal ?? 'kontakt'))
  let busy = $state(false)
</script>

<svelte:window onpageshow={() => (busy = false)} />
<div class="finance">
  <a href={base + '/fragen'}>← {t.list}</a>
  <h1>
    {#if data.topic}{association[data.locale].nav.kontakt}
      <em>{association[data.locale].form[data.topic]}</em>{:else}{t.title}
      <em>{data.cat.name ?? messages[data.locale].colony}</em>{/if}
  </h1>
  <p class="member-lead"><Icon name="lock" size={17} />{t.privacy} · {data.cat.location}</p>
  <Conversation cat={data.cat} entries={data.entries} locale={data.locale}>
    {#if form}<p role="alert">{form.invalid ? t.invalid : t.stale}</p>{/if}
    {#if data.closed}<p role="status">{t.closed}</p>
    {:else if data.thread || data.cat.eligible}
      <form class="paper" method="POST" aria-busy={busy} onsubmit={() => (busy = true)}>
        <input name="key" type="hidden" value={data.key} />
        <label
          >{t.label}<textarea name="message" rows="4" maxlength="4000" required></textarea></label
        >
        <button disabled={busy}>{t.send} →</button>
      </form>
    {/if}
    {#snippet aside()}
      {#if data.animal}<a class="member-link" href={base + '/katzen/' + data.animal}
          ><Icon name="paw" />{t.back}<Icon name="arrow" /></a
        >
      {:else}<a class="member-link" href={data.prefix + '/kontakt'}>{t.new}<Icon name="arrow" /></a
        >{/if}
      {#if data.thread && data.cat.eligible}<a href={path}>{t.new}</a>{/if}
      {#each data.items as item (item.id)}
        {#if item.id !== data.thread}<a href={path + '/' + item.id}
            >{when(data.locale, item.updated)} · {item.closed
              ? t.closed
              : item.answered
                ? t.answered
                : t.open}</a
          >{/if}
      {/each}
    {/snippet}
  </Conversation>
</div>

<style>
  .member-lead {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
  }
  textarea {
    margin-top: 8px;
  }
</style>
