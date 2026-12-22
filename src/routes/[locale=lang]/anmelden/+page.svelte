<script lang="ts">
  import { journey } from '$lib/journey'
  import { gallery } from '$lib/i18n'
  import { gifts } from '$lib/gifts'
  import { giving } from '$lib/giving'
  import { mediaURL } from '$lib/profile'
  import Postcard from '$lib/Postcard.svelte'
  import { pendingDrafts, discardDrafts, lockCapture } from '$lib/offline/drafts'
  import Passkey from '$lib/Passkey.svelte'
  import { page } from '$app/state'
  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  let t = $derived(messages[data.locale])
  let j = $derived(journey[data.locale]),
    cat = $derived(data.cat)
  let heading = $derived(
    {
      gift: j.gift,
      sponsor: giving[data.locale].sponsor,
      claim: gifts[data.locale].redeem,
      save: t.saved,
      saved: t.saved,
      answer: t.login,
      account: t.login,
    }[data.intent],
  )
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

<svelte:head><title>{heading} · {t.verify} · KatzenHerz</title></svelte:head>
<div class={{ split: true, context: data.intent !== 'account' }}>
  <div class="moment">
    {#if cat?.photo}<img
        src={mediaURL(cat.photo)}
        alt={cat.alt ?? ''}
      />{:else if data.intent === 'account'}<Postcard scene="team" />{/if}
  </div>
  <section>
    <h1>{heading}</h1>
    {#if cat}<strong>{cat.name ?? t.colony} · {cat.location}</strong>{/if}
    {#if data.intent === 'sponsor'}<p>
        {gallery[data.locale].monthly} · {j.updates}. {j.free}
      </p>{:else if data.intent === 'gift'}<p>
        {j.terms}
        {j.free}
      </p>{:else if data.intent === 'claim'}<p>{gifts[data.locale].notice}</p>{/if}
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
  .moment img {
    width: 100%;
    max-height: 520px;
    object-fit: cover;
    border: 10px solid white;
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-3deg);
  }
  .context:not(:has(img)) {
    display: block;
    max-width: 600px;
    margin: auto;
  }
  @media (max-width: 760px) {
    .context .moment {
      order: 0;
    }
    .moment img {
      height: 130px;
      width: 160px;
      border-width: 5px;
    }
    .context {
      gap: 12px;
    }
    .context p {
      margin: 8px 0;
    }
  }
  h1 {
    text-wrap: balance;
    font-size: clamp(32px, 4vw, 58px);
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
