<script lang="ts">
  import { onMount } from 'svelte'
  import { gifts } from '$lib/gifts'
  import { messages } from '$lib/i18n'
  import GiftCard from '$lib/GiftCard.svelte'
  let { data, form } = $props()
  let t = $derived(gifts[data.locale])
  let opener: HTMLFormElement
  onMount(() => {
    const code = location.hash.slice(1)
    if (!code) return
    window.history.replaceState(window.history.state, '', location.pathname)
    opener.querySelector('input')!.value = code
    opener.requestSubmit()
  })
</script>

<svelte:head
  ><meta name="robots" content="noindex,nofollow" /><meta
    name="referrer"
    content="same-origin"
  /></svelte:head
>
<form bind:this={opener} method="POST" action="?/open" style="display:none">
  <input name="code" type="hidden" />
</form>
{#if data.card}
  <div class="split">
    <GiftCard card={data.card} locale={data.locale} />
    <section>
      <h1>{data.locale.startsWith('de') ? 'Willkommen,' : t.to} <em>{data.card.recipient}</em></h1>
      <p>{t.notice}</p>
      {#if data.card.scheduled}<p>{t.wrong}</p>{/if}
      {#if form?.invalid}<p role="alert">{t.invalid}</p>{/if}
      {#if data.member}
        <form method="POST" action="?/accept">
          <button name="confirm" value="yes">{t.redeem} →</button>
        </form>
      {:else}
        <a class="action" href={'/' + data.locale + '/anmelden?claim=' + data.id}
          >{messages[data.locale].verify} →</a
        >
      {/if}
    </section>
  </div>
{:else}
  <h1>{t.open}</h1>
  <p>{t.invalid}</p>
{/if}
