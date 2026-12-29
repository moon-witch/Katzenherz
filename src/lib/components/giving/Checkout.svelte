<script lang="ts">
  import PaymentSoon from '$lib/components/giving/PaymentSoon.svelte'
  import { placeName } from '$lib/places'
  import { priceText } from '$lib/giving'
  import { directCopy } from '$lib/direct'
  import DonationTarget from './DonationTarget.svelte'
  import SponsorSteps from './SponsorSteps.svelte'
  import { supportFlow } from '$lib/supportFlow'

  import Monthly from './Monthly.svelte'
  import { routePrefix } from '$lib/routePrefix'
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels } from '$lib/search'
  import { journey, appeal } from '$lib/journey'
  import SponsorPortrait from './SponsorPortrait.svelte'
  import Postcard from '$lib/Postcard.svelte'
  import { goToHelp } from '$lib/motion/scroll'
  import CampaignStory from './CampaignStory.svelte'
  import Campaign from './Campaign.svelte'
  import { impact } from '$lib/impact'
  import type { offers } from '$lib/server/payments/giving'
  import { giving, price, money } from '$lib/giving'
  import { messages, gallery, type Locale } from '$lib/i18n'
  import { mediaURL } from '$lib/profile'
  let {
    data,
    invalid,
  }: {
    data: Awaited<ReturnType<typeof offers>> & {
      locale: Locale
      member?: boolean
      simulation: boolean
    }
    invalid?: boolean
  } = $props()
  let t = $derived(giving[data.locale]),
    cat = $derived(data.cat),
    campaign = $derived(data.campaign)
  const flow = $derived(supportFlow[data.locale])
  let base = $derived(routePrefix())
  const previous = $derived(
    base + '/patenschaft/' + cat?.id + '?auswahl=1&monthly=' + (data.initial / 100).toFixed(2),
  )

  let j = $derived(journey[data.locale])
  // The server orders open campaigns by featured status and then closing date.
  let choice = $derived(
      data.donation === 'verein' ? '' : (data.donation ?? data.campaigns[0]?.id ?? ''),
    ),
    selectedByDonor = $state(false),
    guest = $state(false),
    amount = $state(''),
    receiptEmail = $state(''),
    method = $state('')
  let target = $derived(campaign ?? data.campaigns.find((c) => c.id === choice))
  const account = $derived(base + '/anmelden?donation=' + (choice || 'verein'))

  const needsAccountChoice = $derived(!cat && !campaign && !data.member)
  const missing = $derived(!campaign && !!choice && !target)
  let allowed: string[] = $derived(
    cat ? data.methods.monthly : target ? data.methods.campaign : data.methods.donation,
  )
  let label = $derived(
    target
      ? appeal(target, data.locale).title
      : cat
        ? cat.name || messages[data.locale].colony
        : t.association,
  )
  let reviewed = $state('')
  let signature = $derived(
    JSON.stringify([
      data.currency,
      data.key,
      target?.id,
      target?.revision,
      amount,
      method,
      receiptEmail,
    ]),
  )
  export function capture() {
    // Reload can restore a snapshot after the featured campaign changes.
    // Only keep the previous target if the donor chose it or started a donation.
    const retain = selectedByDonor || guest || amount || method
    return { currency: data.currency, choice: retain ? choice : undefined, amount, method, guest }
  }
  export function restore(v: ReturnType<typeof capture>) {
    if (v.currency !== data.currency) return
    guest = v.guest
    if (v.choice !== undefined) {
      selectedByDonor = true
      choice = v.choice
    }
    amount = v.amount
    method = v.method
    reviewed = ''
  }
</script>

{#if campaign}
  <SearchHead
    heading={(campaign.open ? '' : t.closed + ' · ') + appeal(campaign, data.locale).title}
    body={appeal(campaign, data.locale).purpose}
    language={appeal(campaign, data.locale).lang}
    photo={appeal(campaign, data.locale).src}
    alt={appeal(campaign, data.locale).alt}
  />
{:else if !cat}
  <SearchHead
    heading={t.donation}
    body={data.campaigns.length ? labels(data.locale).giving : t.intro}
  />
{/if}

{#if cat && (data.selection || data.payment)}<SponsorSteps
    locale={data.locale}
    step={data.selection ? 2 : 3}
    {previous}
  />
{:else if cat}<a class="back-link back" href={base + '/katzen/' + cat.id}
    >{cat.name ?? messages[data.locale].colony}</a
  >{/if}
{#if campaign}<a
    class="back-link back campaigns-back"
    href={base + '/helfen#aktionen'}
    onclick={goToHelp}
    >{data.locale === 'en'
      ? 'All campaigns'
      : data.locale === 'el'
        ? 'Όλες οι δράσεις'
        : 'Alle Aktionen'}</a
  >{/if}
<div
  class={{
    purchase: true,
    fundraiser: !!campaign,
    ended: campaign && !campaign.open,
    monthly: !!cat,
    guest: !cat && !campaign,
  }}
>
  <section class={{ journey: cat && (data.selection || data.payment) }}>
    {#if cat}
      {#if data.selection || data.payment}<SponsorPortrait
          {cat}
          locale={data.locale}
        />{:else if cat.photo}<div class="portrait">
          <Postcard
            variant="poster"
            city={placeName(cat.location, data.locale)}
            src={mediaURL(cat.photo)}
            language={cat.language}
            alt={cat.alt ?? ''}
            caption={cat.name || messages[data.locale].colony}
          />
        </div>{/if}
      <div>
        {#if !cat.photo}<strong
            >{cat.name || messages[data.locale].colony} · {placeName(
              cat.location,
              data.locale,
            )}</strong
          >{/if}
        <h2>
          {data.payment
            ? money(data.locale, data.initial, data.currency) + ' ' + directCopy(data.locale).month
            : priceText(gallery[data.locale].monthly, data.currency)}
        </h2>
        <p>{gallery[data.locale].impact}</p>
      </div>
    {:else if campaign}
      <div class="campaign-intro">
        <Campaign {campaign} locale={data.locale} detail />
      </div>
    {:else}
      <h1>
        {#if data.locale.startsWith('de')}Deine <em>Spende</em>{:else}{t.donation}{/if}
      </h1>

      <p>{t.intro}</p>
      {#if data.unavailable}<p role="status">{j.failed}</p>{/if}
    {/if}
  </section>
  <div id="donation" role="region" tabindex="-1" aria-label={label}>
    {#if cat}<h1>{t.title}</h1>{/if}

    {#if !cat && !campaign}
      <DonationTarget
        locale={data.locale}
        campaigns={data.campaigns}
        bind:choice={
          () => choice,
          (value) => {
            selectedByDonor = true
            choice = value
            reviewed = ''
          }
        }
      />
    {/if}
    {#if missing}
      <p role="alert">{t.invalid}</p>
    {:else if needsAccountChoice && !guest}
      <div class="account paper">
        <p>{flow.account}</p>
        <a class="action" href={account}>{flow.proceed} →</a>

        <button class="without" type="button" onclick={() => (guest = true)}>{flow.guest}</button>
      </div>
    {:else if cat && data.selection}
      <form method="get" action={base + '/patenschaft/' + cat.id}>
        {#key data.initial}<Monthly
            currency={data.currency}
            locale={data.locale}
            initial={data.initial}
            stage="selection"
          />{/key}
        <button>{flow.next} →</button>
      </form>
    {:else if !campaign || campaign.open}
      <form
        method="POST"
        class={{ paper: !cat, 'workflow-enter': needsAccountChoice && guest }}
        oninput={() => (reviewed = '')}
        action={cat || campaign
          ? undefined
          : target
            ? appeal(target, data.locale, base).href
            : base + '/spenden'}
        onsubmit={(e) => {
          if (!data.simulation || !allowed.includes(method) || (!cat && reviewed !== signature)) {
            e.preventDefault()
            reviewed = signature
          }
        }}
      >
        {#if !cat && !campaign}<input type="hidden" name="beneficiary" value={choice} />{/if}
        {#if needsAccountChoice}<a href={account}>{flow.proceed} →</a>{/if}
        {#if campaign}<h2>
            {data.locale === 'en'
              ? 'Your donation'
              : data.locale === 'el'
                ? 'Η δωρεά σου'
                : 'Deine Spende'}
          </h2>{/if}
        {#if target}<input type="hidden" name="campaign" value={target.id} />{/if}
        {#if !cat && data.member}<p>{impact[data.locale].saved}</p>{/if}
        {#if target?.revision}<input type="hidden" name="revision" value={target.revision} />{/if}
        <input type="hidden" name="currency" value={data.currency} /><input
          type="hidden"
          name="key"
          value={data.key}
        />
        {#if cat}
          {#if data.payment}<a href={previous}>← {flow.change}</a>{/if}
          {#key data.key}<Monthly
              currency={data.currency}
              stage={data.payment ? 'payment' : 'all'}
              bankAmount={data.bankAmount}
              locale={data.locale}
              initial={data.initial}
            />{/key}{:else}<label
            >{priceText(t.amount, data.currency)}<input
              required
              name="amount"
              bind:value={amount}
              inputmode="decimal"
              placeholder="30.00"
            /></label
          >{/if}
        {#if !cat && !data.member}<label
            >{t.receiptEmail}<input
              name="receiptEmail"
              type="email"
              required
              maxlength="254"
              autocomplete="email"
              bind:value={receiptEmail}
            /></label
          >{/if}
        <p>{t.certificate}</p>
        {#if allowed.length}<fieldset>
            <legend>{t.method}</legend>
            {#each allowed as provider (provider)}<label class="choice"
                ><input
                  required
                  type="radio"
                  name="method"
                  bind:group={method}
                  value={provider}
                />{provider}</label
              >{/each}
          </fieldset>{/if}
        {#if cat && data.direct && data.simulation}<label class="choice consent"
            ><input type="checkbox" required name="transfer" value="yes" />{directCopy(data.locale)
              .confirm}</label
          >{/if}
        {#if invalid}<p role="alert">{t.invalid}</p>{/if}

        {#if !cat && allowed.includes(method) && amount}<p aria-live="polite">
            <strong>{label}</strong> · {price(amount, data.currency)} · {method}
          </p>{/if}
        {#if data.simulation && allowed.length}<button
            >{!cat && reviewed === signature
              ? label + ' · ' + price(amount, data.currency) + ' · ' + method
              : t.submit} →</button
          >{:else}<PaymentSoon locale={data.locale} kind={cat ? 'monthly' : 'donation'} />{/if}
      </form>{/if}
  </div>
</div>
{#if campaign}<CampaignStory {campaign} locale={data.locale} />{/if}

<style>
  .account {
    display: grid;
    gap: 14px;
    text-align: center;
    justify-items: center;
  }
  .account p {
    margin: 0;
    text-wrap: balance;
  }
  button.without {
    width: fit-content;
    background: transparent;
    color: var(--kh-text-accent);
    border: 1px solid currentColor;
    padding: 9px 16px;
    font-size: var(--kh-size-label);
    min-height: 44px;
  }
  button.without:hover {
    background: var(--kh-palette-petal);
  }

  #donation {
    scroll-margin: 20px;
    min-width: 0;
  }
  .purchase {
    display: grid;
    grid-template-columns: 42% minmax(0, 1fr);
    gap: 8%;
    align-items: start;
    max-width: var(--kh-layout-checkout);
    margin: 0 auto;
  }
  .purchase.fundraiser,
  .back.campaigns-back {
    max-width: 1120px;
    margin-inline: auto;
  }
  .campaigns-back {
    font-weight: 750;
    color: var(--kh-text-accent);
  }
  .purchase.fundraiser {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    gap: clamp(22px, 4vw, 60px);
    padding: clamp(22px, 4vw, 56px);
    background: var(--kh-palette-cream);
    border-radius: 30px;
    overflow-wrap: anywhere;
    align-items: center;
  }
  .fundraiser section {
    padding: 0;
    text-align: left;
    background: none;
    margin: 0;
    min-width: 0;
  }
  .campaign-intro :global(figure.poster) {
    width: min(82%, 340px);
    margin: 0 auto 26px;
    transform: rotate(-3deg);
  }
  .campaign-intro :global(figure.poster img) {
    aspect-ratio: 1.75;
    object-fit: cover;
  }
  .campaign-intro :global(h1) {
    font-size: var(--kh-size-page);
    margin: 0 0 16px;
  }
  .campaign-intro :global(.numbers > *) {
    white-space: normal;
  }
  @media (min-width: 761px) and (max-width: 850px) {
    .back.campaigns-back {
      max-width: 660px;
    }
  }
  .purchase.ended {
    grid-template-columns: 1fr;
    max-width: 860px;
  }
  .ended #donation {
    display: none;
  }
  .fundraiser #donation form {
    display: grid;
    gap: 14px;
    padding: clamp(16px, 2.1vw, 30px);
    margin: 0;
  }
  .fundraiser #donation :is(h2, p, fieldset) {
    margin: 0;
  }
  .fundraiser #donation h2 {
    font-size: var(--kh-size-compact-section);
  }
  .fundraiser #donation p {
    font-size: var(--kh-size-label);
    line-height: 1.45;
  }
  .fundraiser #donation .choice {
    margin: 4px 0;
  }
  @media (max-width: 850px) {
    .purchase.fundraiser {
      grid-template-columns: 1fr;
      max-width: 660px;
      margin-inline: auto;
      padding: 18px;
      gap: 12px;
    }
    .campaign-intro :global(figure.poster) {
      max-width: 280px;
    }
  }
  section {
    padding: 2rem;
    border-radius: 22px;
    background: var(--kh-palette-cream);
    text-align: center;
  }
  .back {
    display: flex;
    max-width: var(--kh-layout-checkout);
    margin: 0 auto 16px;
  }
  .purchase.guest {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--kh-space-24);
    max-width: 640px;
    margin-inline: auto;
  }
  .guest section {
    background: none;
    text-align: left;
    padding: 0;
  }
  .guest section p {
    margin: 0;
    max-width: 54ch;
  }

  .consent,
  .consent:has(input:checked) {
    background: none;
    border: none;
    padding: 0;
  }
  .monthly section {
    padding: 9% 12%;
    border-radius: 24px;
  }
  .portrait {
    margin-bottom: 38px;
  }
  .monthly h1 {
    font-size: var(--kh-size-account);
  }
  .monthly fieldset {
    margin: 0;
  }
  .monthly legend {
    font-size: var(--kh-size-heading);
  }
  .monthly .choice {
    margin-top: 12px;
  }
  fieldset {
    padding: 0;
    border: 0;
    min-width: 0;
  }
  legend {
    font-weight: 800;
  }
  @media (max-width: 760px) {
    #donation {
      scroll-margin: 20px;
      min-width: 0;
    }
    .purchase {
      display: block;
      margin: 0;
    }
    section {
      margin-bottom: 1.5rem;
      padding: 1rem;
      text-align: left;
    }
    .monthly section {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 18px 14px;
    }
    .monthly section.journey {
      display: grid;
      gap: 12px;
    }
    .journey p {
      margin: 6px 0 0;
    }
    .journey h2 {
      margin: 0;
    }
    .portrait {
      width: 30%;
      flex: none;
      margin: 0;
    }
    .portrait :global(figcaption) {
      font-size: var(--kh-size-body);
      padding: 4px;
    }
    .portrait :global(svg) {
      display: none;
    }
    .portrait :global(figure.poster) {
      padding: 4px;
    }
    .portrait :global(img) {
      aspect-ratio: 0.86;
    }
    .monthly h1 {
      font-size: var(--kh-size-page-phone);
    }
    h2 {
      font-size: var(--kh-size-entry);
    }
  }
</style>
