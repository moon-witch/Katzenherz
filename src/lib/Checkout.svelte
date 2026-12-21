<script lang="ts">
  import { impact } from './impact'
  import type { offers } from './server/giving'
  import { giving, money, when } from './giving'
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
<div class="purchase">
  <section>
    {#if cat}
      {#if cat.photo}<img src={mediaURL(cat.photo)} alt={cat.alt ?? ''} lang={cat.language} />{/if}
      <h2>{cat.name || messages[data.locale].colony} · {cat.location}</h2>
      <strong>{gallery[data.locale].monthly}</strong>
      <p>{gallery[data.locale].impact}</p>
    {:else if campaign}
      <h2>{campaign.title}</h2>
      <p lang="de">{campaign.purpose}</p>
      <progress aria-label={t.goal} max={campaign.target} value={campaign.total}></progress>
      <p>{money(data.locale, campaign.total)} · {t.goal} {money(data.locale, campaign.target)}</p>
      <p>{t.by} {when(data.locale, campaign.closes)}</p>
      <a href={base + '/spenden'}>{t.association} →</a>
    {:else}
      <h2>{t.association}</h2>
      {#each data.campaigns as item (item.id)}<a href={base + '/aktionen/' + item.slug}
          >{item.title} →</a
        >{/each}
    {/if}
  </section>
  <div>
    <h1>{cat ? t.title : t.donation}</h1>
    <p>{t.local}</p>
    {#if campaign && !campaign.open}<p>{t.closed}</p>{:else}
      <form method="POST" class="paper">
        {#if !cat && data.member}<p>{impact[data.locale].saved}</p>{/if}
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
  </div>
</div>

<style>
  .purchase {
    display: grid;
    grid-template-columns: 42% 1fr;
    gap: 7%;
    align-items: start;
    max-width: 1020px;
    margin: 2rem auto;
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
  progress {
    width: 100%;
    accent-color: var(--kh-palette-rose);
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
