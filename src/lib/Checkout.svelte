<script lang="ts">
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

<a href={cat ? base + '/katzen/' + cat.id : base}>← {cat?.name ?? 'KatzenHerz'}</a>
<div class={{ purchase: true, fundraiser: !!campaign }}>
  <section>
    {#if cat}
      {#if cat.photo}<img src={mediaURL(cat.photo)} alt={cat.alt ?? ''} lang={cat.language} />{/if}
      <h2>{cat.name || messages[data.locale].colony} · {cat.location}</h2>
      <strong>{gallery[data.locale].monthly}</strong>
      <p>{gallery[data.locale].impact}</p>
    {:else if campaign}
      <div class={{ split: campaign.image || data.reports.length > 0 }}>
        {#if !campaign.image && data.reports[0]}<Story
            item={data.reports[0]}
            locale={data.locale}
            card
          />{/if}
        <Campaign {campaign} locale={data.locale} detail />
      </div>
    {:else}
      <h2>{t.association}</h2>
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
    {:else}<h1>{cat ? t.title : t.donation}</h1>{/if}
    <p>{t.local}</p>
    {#if !campaign || campaign.open}
      <form method="POST" class="paper">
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
        {#if cat}<label class="choice"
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
    gap: 7%;
    align-items: start;
    max-width: 1020px;
    margin: 2rem auto;
  }
  .purchase.fundraiser {
    display: block;
    max-width: 1180px;
  }
  .fundraiser section {
    text-align: left;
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
  img {
    width: 90%;
    aspect-ratio: 1.2;
    object-fit: cover;
    border: 10px solid white;
    transform: rotate(-3deg);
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
    img {
      width: 30%;
      float: left;
      margin-right: 1rem;
      border-width: 5px;
    }
    h2 {
      font-size: 1.5rem;
    }
  }
</style>
