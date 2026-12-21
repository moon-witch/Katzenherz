<script lang="ts">
  import Postcard from './Postcard.svelte'
  import Story from './Story.svelte'
  import Campaign from './Campaign.svelte'
  import { impact } from './impact'
  import type { offers } from './server/giving'
  import { giving } from './giving'
  import { messages, gallery, type Locale } from './i18n'
  import { mediaURL } from './profile'
  let {
    data,
    invalid,
  }: {
    data: Awaited<ReturnType<typeof offers>> & { locale: Locale; member?: boolean }
    invalid?: boolean
  } = $props()
  let t = $derived(giving[data.locale]),
    cat = $derived(data.cat),
    campaign = $derived(data.campaign)
  let base = $derived('/' + data.locale)
</script>

{#if cat}<a class="back" href={base + '/katzen/' + cat.id}
    >← {cat.name ?? messages[data.locale].colony}</a
  >{/if}
<div class={{ purchase: true, fundraiser: !!campaign, monthly: !!cat, guest: !cat && !campaign }}>
  <section>
    {#if cat}
      {#if cat.photo}<div class="portrait">
          <Postcard
            variant="poster"
            city={cat.location}
            src={mediaURL(cat.photo)}
            language={cat.language}
            alt={cat.alt ?? ''}
            caption={cat.name || messages[data.locale].colony}
          />
        </div>{/if}
      <div>
        {#if !cat.photo}<strong>{cat.name || messages[data.locale].colony} · {cat.location}</strong
          >{/if}
        <h2>{gallery[data.locale].monthly}</h2>
        <p>{gallery[data.locale].impact}</p>
      </div>
    {:else if campaign}
      <div class="split">
        {#if !campaign.image && !data.reports[0]}<Postcard
            variant="poster"
            scene="team"
          />{:else if !campaign.image && data.reports[0]}<Story
            item={data.reports[0]}
            locale={data.locale}
            card
          />{/if}
        <Campaign {campaign} locale={data.locale} detail />
      </div>
    {:else}
      <h1>
        {#if data.locale.startsWith('de')}Deine <em>Spende</em>{:else}{t.donation}{/if}
      </h1>
      <p>{t.association} · {t.donation}</p>
      <Postcard scene="team" />
      {#each data.campaigns as item (item.id)}<a href={base + '/aktionen/' + item.slug}
          >{data.locale === 'de'
            ? item.title
            : (item.translations?.[data.locale]?.title ?? item.title)} →</a
        >{/each}
    {/if}
    {#if !cat}<p>
        <a href={base + '/aktionen'}
          >{impact[data.locale].campaigns} &amp; {impact[data.locale].results} →</a
        >
      </p>{/if}
  </section>
  <div id="donation">
    {#if campaign}
      {#if campaign.open}<h2>{t.donation}</h2>{/if}
    {:else if cat}<h1>{t.title}</h1>{/if}
    <p>{t.local}</p>
    {#if !campaign || campaign.open}
      <form method="POST" class={{ paper: !cat }}>
        {#if !cat && !campaign}<strong>{t.association}</strong>{/if}
        {#if !cat && data.member}<p>{impact[data.locale].saved}</p>{/if}
        {#if campaign?.revision}<input
            type="hidden"
            name="revision"
            value={campaign.revision}
          />{/if}
        <input type="hidden" name="key" value={data.key} />
        {#if cat}<input type="hidden" name="rappen" value="1500" />{:else}<label
            >{t.amount}<input
              required
              name="amount"
              inputmode="decimal"
              placeholder="30.00"
            /></label
          >{/if}
        <fieldset>
          <legend>{t.method}</legend>
          {#each ['PayPal', 'TWINT'] as method (method)}<label class="choice"
              ><input required type="radio" name="method" value={method} />{method}</label
            >{/each}
        </fieldset>
        {#if cat}<div class="total"><strong>{t.amount}</strong>CHF 15</div>
          <label class="choice consent"
            ><input type="checkbox" required name="consent" value="yes" />{t.consent}</label
          >{/if}
        {#if invalid}<p role="alert">{t.invalid}</p>{/if}
        <button>{t.submit} →</button>
      </form>{/if}
    {#if campaign}
      <a href={base + '/spenden'}>{t.association} →</a>
      {#each data.reports.slice(campaign.image ? 0 : 1) as item (item.entry)}<Story
          {item}
          locale={data.locale}
          card
        />{/each}
    {/if}
  </div>
</div>

<style>
  .purchase {
    display: grid;
    grid-template-columns: 42% minmax(0, 1fr);
    gap: 8%;
    align-items: start;
    max-width: var(--kh-layout-checkout);
    margin: 0 auto;
  }
  .purchase.fundraiser {
    display: block;
    max-width: none;
  }
  .fundraiser section {
    text-align: left;
    padding: 5% 6%;
  }
  .fundraiser .split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
  }
  .fundraiser #donation {
    max-width: 680px;
    margin: 1.5rem auto;
  }
  .fundraiser #donation > a {
    color: var(--kh-palette-rose);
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
  .guest {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--kh-layout-gap);
    max-width: none;
  }
  .guest section {
    background: none;
    text-align: left;
    padding: 0;
  }
  .guest a {
    display: flex;
    color: var(--kh-text-accent);
  }
  .total {
    display: flex;
    justify-content: space-between;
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
    font-size: 21px;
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
    .portrait {
      width: 30%;
      flex: none;
      margin: 0;
    }
    .portrait :global(figcaption) {
      font-size: 16px;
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
      font-size: 1.5rem;
    }
  }
</style>
