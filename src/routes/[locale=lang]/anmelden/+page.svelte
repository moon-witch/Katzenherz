<script lang="ts">
  import Passkey from '$lib/Passkey.svelte'
  import { page } from '$app/state'
  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  let t = $derived(messages[data.locale])
</script>

<div class="split">
  <div class="print"><div class="photo">{t.photo}</div></div>
  <section>
    <h1>{t.welcome} <em>KatzenHerz</em></h1>
    {#if data.pending || data.member || data.editor}
      {#if data.enrolId}<p>{t.pending}</p>
        <Passkey id={data.enrolId} locale={data.locale} />{/if}
      <form method="POST"><button name="logout">{t.logout}</button></form>
    {:else}
      <p>{t.intro}</p>
      <form method="POST" class="paper">
        <label
          >{t.email}<input
            name="email"
            type="email"
            autocomplete="email"
            required
            readonly={!!form?.email}
            value={form?.email ?? ''}
          /></label
        >
        {#if form?.email}<label
            >{t.code}<input
              name="otp"
              autocomplete="one-time-code"
              inputmode="numeric"
              pattern={'[0-9]{6}'}
              required
            /></label
          >{/if}
        {#if form?.invalid}<p role="alert">{t.invalid}</p>{/if}
        <button>{form?.email ? t.verify : t.send} →</button>
        {#if form?.email}<a href={page.url.pathname + page.url.search} data-sveltekit-reload
            >{t.again}</a
          >{/if}
      </form>{/if}
  </section>
</div>
