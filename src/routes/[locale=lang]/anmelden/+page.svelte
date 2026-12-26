<script lang="ts">
  import { priceText } from '$lib/giving'
  import SponsorSteps from '$lib/components/giving/SponsorSteps.svelte'
  import { directCopy } from '$lib/direct'
  import { giving, money } from '$lib/giving'
  import { giftPrice } from '$lib/donations/gifts'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import { journey } from '$lib/journey'
  import { gallery } from '$lib/i18n'
  import { gifts } from '$lib/donations/gifts'
  import AccountEntry from '$lib/components/account/AccountEntry.svelte'
  import { entryCopy } from '$lib/account/entry'
  import { mediaURL } from '$lib/profile'
  import Postcard from '$lib/Postcard.svelte'
  import { pendingDrafts, discardDrafts, lockCapture } from '$lib/offline/drafts'
  import Passkey from '$lib/components/account/Passkey.svelte'

  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  let t = $derived(messages[data.locale])
  let j = $derived(journey[data.locale]),
    cat = $derived(data.cat)
  let name = $derived(cat?.name ?? t.colony)
  let copy = $derived(entryCopy(data.locale, name, cat?.location ?? ''))
  let back = $derived(
    data.donation
      ? data.prefix + '/spenden?donation=' + data.donation
      : data.monthly && cat
        ? data.prefix +
          '/patenschaft/' +
          cat.id +
          '?auswahl=1&monthly=' +
          (data.monthly / 100).toFixed(2)
        : data.prefix +
            (cat
              ? '/katzen/' + cat.id + data.context
              : data.intent === 'saved'
                ? '/katzen'
                : data.intent === 'gift'
                  ? '/helfen'
                  : '') || '/',
  )
  let heading = $derived(
    {
      gift: j.gift,
      sponsor: j.support(name),
      claim: gifts[data.locale].redeem,
      save: copy.save,
      saved: copy.saved,
      answer: t.login,
      account: data.donation
        ? giving[data.locale].donation
        : data.member || data.pending || data.editor
          ? t.login
          : copy.account,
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
        if (!(await confirmAction(event.submitter ?? target, t.discard, t.logout, data.locale))) {
          busy = false
          return
        }
        await discardDrafts(owner)
      }
      await lockCapture()
    } catch {
      if (
        !(await confirmAction(event.submitter ?? target, t.storageError, t.logout, data.locale))
      ) {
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
{#if data.monthly && data.intent === 'sponsor' && cat}<SponsorSteps
    locale={data.locale}
    step={3}
    previous={back}
  />{/if}
<div class={{ split: true, context: data.intent !== 'account' }}>
  <div class="moment">
    {#if cat?.photo}<img
        src={mediaURL(cat.photo, false, 480)}
        width="480"
        height="360"
        lang={cat.language}
        alt={cat.alt ?? ''}
      />{:else if data.intent === 'account'}<Postcard scene="team" />{/if}
  </div>
  <section>
    <h1>{heading}</h1>
    {#if cat}<strong>{cat.name ?? t.colony} · {cat.location}</strong>{/if}
    {#if data.intent === 'sponsor'}<p>
        {data.monthly
          ? money(data.locale, data.monthly, data.currency) + ' ' + directCopy(data.locale).month
          : priceText(gallery[data.locale].monthly, data.currency)}. {copy.updates}
        {j.free}
      </p>{:else if data.intent === 'gift'}<p>
        {copy.gift}
        {#if data.months}{data.months}
          {gifts[data.locale].months} · {data.currency}
          {giftPrice(Number(data.months)) / 100}. {gifts[data.locale].once}{:else}{priceText(
            j.terms,
            data.currency,
          )}{/if}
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
      {#if data.intent === 'account'}<p>{copy.area}</p>
      {:else if data.intent === 'saved'}<p>{copy.devices}</p>
      {:else if data.intent === 'save'}<p>{copy.why}</p>
      {:else if data.intent === 'answer'}<p>{copy.answer}</p>{/if}
      {#if ['gift', 'sponsor', 'account'].includes(data.intent)}<p>{copy.free}</p>{/if}
      {#key data.intent + (cat?.id ?? '') + (data.donation ?? '') + data.donationLogin}<AccountEntry
          locale={data.locale}
          {copy}
          {form}
          {back}
          initialMode={data.donation ? (data.donationLogin ? 'login' : 'create') : undefined}
          first={['account', 'claim', 'answer'].includes(data.intent)}
        />{/key}
    {/if}
  </section>
</div>

<style>
  .moment img {
    width: 100%;
    max-width: 380px;
    height: auto;
    aspect-ratio: 4/3;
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
    margin: 10px 0 18px;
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
