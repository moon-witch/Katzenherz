<script lang="ts">
  import Postcard from '$lib/Postcard.svelte'
  import { pendingDrafts, discardDrafts, lockCapture } from '$lib/offline/drafts'
  import Passkey from '$lib/Passkey.svelte'
  import { page } from '$app/state'
  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  let t = $derived(messages[data.locale])
  let busy = $state(false)
  async function signOut(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    if (!data.draftOwner) return
    event.preventDefault()
    if (busy) return
    const owner = data.draftOwner
    const target = event.currentTarget
    busy = true
    try {
      if (await pendingDrafts(owner)) {
        if (!confirm(t.discard)) {
          busy = false
          return
        }
        await discardDrafts(owner)
      }
      await lockCapture()
    } catch {
      if (!confirm(t.storageError)) {
        busy = false
        return
      }
    }
    if (event.submitter?.getAttribute('name') === 'everywhere') {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = 'everywhere'
      target.append(input)
    }
    target.submit()
  }
</script>

<div class="split">
  <div class="moment"><Postcard scene="dora" /></div>
  <section>
    <h1>{t.welcome} <em>KatzenHerz</em></h1>
    {#if data.pending || data.member || data.editor}
      {#if data.enrolId}<p>{t.pending}</p>
        <Passkey id={data.enrolId} locale={data.locale} />{/if}
      <form method="POST" onsubmit={signOut}>
        <input type="hidden" name="signout" value="yes" />
        <button name="logout" disabled={busy}>{t.logout}</button>
        {#if !data.pending}<button name="everywhere" disabled={busy}>{t.everywhere}</button>{/if}
      </form>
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
            value={form?.email}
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

<style>
  h1 {
    text-wrap: balance;
    max-width: 10ch;
  }
  p {
    font-size: var(--kh-size-lead);
    margin-bottom: 32px;
  }
  @media (max-width: 760px) {
    .moment {
      order: 2;
    }
    p {
      font-size: 1rem;
      margin-bottom: 16px;
    }
  }
</style>
