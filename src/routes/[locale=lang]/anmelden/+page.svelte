<script lang="ts">
  import { placeName } from '$lib/places'
  import { helpCopy } from '$lib/helpCopy'
  import SponsorPortrait from '$lib/components/giving/SponsorPortrait.svelte'
  import { priceText } from '$lib/giving'
  import SponsorSteps from '$lib/components/giving/SponsorSteps.svelte'
  import { directCopy } from '$lib/direct'
  import { giving, price, money } from '$lib/giving'
  import { giftPrice } from '$lib/donations/gifts'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import { journey } from '$lib/journey'
  import { gallery } from '$lib/i18n'
  import { gifts } from '$lib/donations/gifts'
  import AccountEntry from '$lib/components/account/AccountEntry.svelte'
  import { entryCopy } from '$lib/account/entry'
  import { mediaURL } from '$lib/profile'
  import Icon from '$lib/Icon.svelte'
  import { access } from '$lib/account/access'
  import { pendingDrafts, discardDrafts, lockCapture } from '$lib/offline/drafts'
  import Passkey from '$lib/components/account/Passkey.svelte'

  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  let t = $derived(messages[data.locale])
  let j = $derived(journey[data.locale]),
    cat = $derived(data.cat)
  let name = $derived(cat?.name ?? t.colony)
  let copy = $derived(entryCopy(data.locale, name, placeName(cat?.location ?? '', data.locale)))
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
  let a = $derived(access[data.locale])
  let heading = $derived(
    data.pending || data.editor
      ? a.staff
      : data.member
        ? a.account
        : {
            gift: j.gift,
            sponsor: j.support(name),
            claim: gifts[data.locale].redeem,
            save: copy.save,
            saved: copy.saved,
            answer: t.login,
            account: data.donation ? giving[data.locale].donation : copy.account,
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
<div class="access">
  <div class="moment">
    {#if cat && data.intent === 'sponsor' && data.monthly}
      <SponsorPortrait {cat} locale={data.locale} />
    {:else}
      <figure>
        <img
          src={cat?.photo ? mediaURL(cat.photo, false, 480) : '/photos/pirate.webp'}
          width="480"
          height="540"
          lang={cat?.language}
          alt={cat?.photo ? (cat.alt ?? '') : ''}
        />
        <figcaption>
          {cat?.photo ? name + ' · ' + placeName(cat.location, data.locale) : a.welcome}
          <Icon name="heart" size={24} />
        </figcaption>
      </figure>
    {/if}
  </div>
  <section>
    <h1>{heading}</h1>
    {#if cat && !cat.photo}<strong>{name} · {placeName(cat.location, data.locale)}</strong>{/if}
    {#if data.intent === 'sponsor'}<p>
        {data.monthly
          ? money(data.locale, data.monthly, data.currency) + ' ' + directCopy(data.locale).month
          : priceText(gallery[data.locale].monthly, data.currency)}. {copy.updates}
        {j.free}
      </p>{:else if data.intent === 'gift'}<p>
        {helpCopy[data.locale].benefits[2].impact}
      </p>
      <p>
        {#if data.months}{data.months}
          {gifts[data.locale].months} · {price(
            giftPrice(Number(data.months)) / 100,
            data.currency,
          )}. {gifts[data.locale].once}{:else}{priceText(j.terms, data.currency)}{/if}
        {j.free}
      </p>{:else if data.intent === 'claim'}<p>{gifts[data.locale].notice}</p>{/if}
    {#if data.pending || data.member || data.editor}
      {#if data.enrolId}<p>{t.pending}</p>
        <Passkey id={data.enrolId} locale={data.locale} />{/if}
      <form class="session paper" method="POST" onsubmit={signOut}>
        {#if !data.pending}<a
            class="action"
            href={data.prefix + (data.editor ? '/admin' : '/mein-bereich')}
            >{data.editor ? a.staff : a.account} <Icon name="arrow" /></a
          >{/if}
        <input type="hidden" name="signout" value="yes" />
        <button name="logout" disabled={busy}>{t.logout}</button>
        {#if !data.pending}<button name="everywhere" disabled={busy}>{t.everywhere}</button>{/if}
      </form>
    {:else}
      {#if data.intent === 'account'}<p>{data.donation ? a.donate : copy.area}</p>
      {:else if data.intent === 'saved'}<p>{copy.devices}</p>
      {:else if data.intent === 'save'}<p>{copy.why}</p>
      {:else if data.intent === 'answer'}<p>{copy.answer}</p>{/if}

      {#key data.intent + (cat?.id ?? '') + (data.donation ?? '')}<AccountEntry
          locale={data.locale}
          {copy}
          {form}
          {back}
        />{/key}
    {/if}
  </section>
</div>

<style>
  .access {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.15fr);
    gap: clamp(34px, 6vw, 88px);
    max-width: 1040px;
    margin: clamp(8px, 2vw, 28px) auto;
    align-items: start;
  }
  .moment {
    margin-top: clamp(40px, 6vw, 88px);
  }
  figure {
    margin: 0 auto;
    max-width: 380px;
    background: var(--kh-surface-photo);
    padding: 11px 11px 0;
    border-radius: var(--kh-radius-print);
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-3deg);
  }
  img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 8/9;
    object-fit: cover;
    object-position: 50% 32%;
    border-radius: 5px;
  }
  figcaption {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 10px;
    padding: 18px 4px;
    text-align: center;
    font: 600 var(--kh-size-caption)/1.08 var(--kh-family-hand);
    color: var(--kh-text-accent);
    text-wrap: balance;
  }
  figcaption:lang(el) {
    font: 400 var(--kh-size-heading)/1.2 var(--kh-family-display);
  }
  h1 {
    text-wrap: balance;
    font-size: var(--kh-size-account);
    margin: 0 0 12px;
  }
  p {
    font-size: var(--kh-size-reading);
    margin: 0 0 22px;
    line-height: 1.5;
    text-wrap: pretty;
  }
  .session {
    gap: 8px;
    margin-top: 22px;
  }
  .session .action {
    gap: 10px;
  }
  .session button {
    background: transparent;
    color: var(--kh-text-accent);
    font-size: var(--kh-size-body);
  }
  .session button:hover {
    background: var(--kh-surface-selected);
  }
  @media (max-width: 760px) {
    .access {
      grid-template-columns: minmax(0, 1fr);
      gap: 20px;
      max-width: 510px;
      margin-top: 0;
    }
    .moment {
      margin: 0;
    }
    figure {
      display: flex;
      align-items: center;
      justify-content: center;
      transform: none;
      padding: 0;
      background: none;
      box-shadow: none;
    }
    img {
      width: clamp(78px, 24vw, 112px);
      aspect-ratio: 1;
      border: 4px solid white;
      box-shadow: var(--kh-shadow-print);
      transform: rotate(-5deg);
    }
    figcaption {
      padding: 8px 0 8px 14px;
      max-width: 220px;
      transform: rotate(-2deg);
      font-size: var(--kh-size-caption);
    }
    h1 {
      margin-bottom: 8px;
    }
    p {
      margin-bottom: 16px;
    }
  }
</style>
