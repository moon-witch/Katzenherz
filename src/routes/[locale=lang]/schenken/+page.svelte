<script lang="ts">
  import PaymentSoon from '$lib/components/giving/PaymentSoon.svelte'
  import GiftCat from '$lib/components/giving/GiftCat.svelte'
  import CertificateArt from '$lib/components/giving/CertificateArt.svelte'
  import { designs, defaultDesign, gifts, giftPrice, type Design } from '$lib/donations/gifts'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { helpCopy } from '$lib/helpCopy'
  import GiftCard from '$lib/components/giving/GiftCard.svelte'
  import { giving, price, money } from '$lib/giving'
  import { messages } from '$lib/i18n'
  import { untrack } from 'svelte'
  let design = $state<Design>(defaultDesign)
  let { data, form } = $props()
  let t = $derived(gifts[data.locale]),
    g = $derived(giving[data.locale])
  const gift = $derived(helpCopy[data.locale].benefits[2])
  let animal = $state(untrack(() => data.selected ?? data.cats[0]?.id)),
    start = $state(untrack(() => data.today)),
    months = $state(untrack(() => data.months)),
    sender = $state(''),
    recipient = $state(''),
    message = $state(''),
    mode = $state('personal')
  const sections = $derived(
    data.locale === 'el'
      ? ['Γάτα και διάρκεια', 'Η κάρτα σου', 'Παράδοση']
      : data.locale === 'en'
        ? ['Cat and duration', 'Your gift card', 'Delivery']
        : ['Patenkatze und Laufzeit', 'Deine Geschenkurkunde', 'Übergabe'],
  )
  let cat = $derived(data.cats.find((c) => c.id === animal))
</script>

<svelte:head><title>{t.give} · KatzenHerz</title></svelte:head>

<h1>
  {#if data.locale.startsWith('de')}Ein Geschenk mit <em>Herz</em>{:else}{t.title}{/if}
</h1>
<p style="max-width: 62ch">{gift.impact}</p>
{#if form?.invalid}<p role="alert">{g.invalid}</p>{/if}
{#if cat}
  <form
    method="POST"
    class="split"
    onsubmit={(e) => {
      if (!data.simulation || !data.methods.length) e.preventDefault()
    }}
  >
    <div class="paper">
      <p>{gift.experience}</p>
      <input type="hidden" name="currency" value={data.currency} /><input
        type="hidden"
        name="key"
        value={data.key}
      />
      <FormSection
        title={sections[0]}
        detail={(cat.name ?? messages[data.locale].colony) + ' · ' + months + ' ' + t.months}
      >
        <GiftCat cats={data.cats} locale={data.locale} bind:animal />
        <label
          >{t.term}<select name="months" bind:value={months}
            >{#each [3, 6, 12] as n (n)}<option value={n}
                >{n} {t.months} · {price(giftPrice(n) / 100, data.currency)}</option
              >{/each}</select
          ></label
        >
        <label
          >{t.start}<input
            name="start"
            type="date"
            required
            min={data.today}
            bind:value={start}
          /></label
        >
      </FormSection><FormSection
        title={sections[1]}
        detail={recipient.trim() ? t.to + ' ' + recipient.trim() : ''}
        ><label>{t.from}<input name="sender" maxlength="64" required bind:value={sender} /></label>
        <label
          >{t.to}<input name="recipient" maxlength="64" required bind:value={recipient} /></label
        >
        <label
          >{t.message}<textarea name="message" maxlength="400" rows="3" bind:value={message}
          ></textarea></label
        >
      </FormSection><FormSection
        title={sections[2]}
        detail={mode === 'scheduled' ? t.scheduled : t.personal}
        ><label class="choice"
          ><input name="mode" type="radio" value="personal" bind:group={mode} />{t.share}</label
        >
        <label class="choice"
          ><input
            name="mode"
            type="radio"
            value="scheduled"
            bind:group={mode}
          />{t.scheduled}</label
        >
        {#if mode === 'scheduled'}<label class="workflow-enter"
            >{messages[data.locale].email}<input name="address" type="email" required /></label
          >{/if}
      </FormSection>
    </div>
    <div class="preview">
      <fieldset class="designs">
        <legend>{t.design}</legend>
        <div>
          {#each designs as style (style)}
            <label class={{ chosen: style === design }}>
              <input name="design" type="radio" value={style} bind:group={design} />
              <svg aria-hidden="true" viewBox="0 0 800 590" width="100%">
                <CertificateArt design={style} height={1080} photo={cat.photo} />
              </svg>
              <span>{t.styles[style]}</span>
            </label>
          {/each}
        </div>
      </fieldset>
      <GiftCard
        card={{ ...cat, design, months, start, sender, recipient, message }}
        locale={data.locale}
      />
      <p>{gift.more}</p>
    </div>
    <div class="paper">
      {#if data.methods.length}<label
          >{g.method}<select name="method"
            >{#each data.methods as provider (provider)}<option>{provider}</option>{/each}</select
          ></label
        >
      {/if}<input type="hidden" name="rappen" value={giftPrice(months)} />
      <label class="choice"
        ><input name="consent" type="checkbox" required />{t.once} · {money(
          data.locale,
          giftPrice(months),
          data.currency,
        )}</label
      >
      {#if data.simulation && data.methods.length}<button>{g.submit} →</button>{:else}<PaymentSoon
          locale={data.locale}
          kind="gift"
        />{/if}
    </div>
  </form>
{:else}<p>{g.closed}</p>{/if}

<style>
  .designs {
    border: 0;
    padding: 0;
    min-width: 0;
    margin: 0 auto 16px;
    max-width: 560px;
  }
  legend {
    font-weight: 800;
    margin-bottom: 8px;
  }
  .designs div {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(5px, 1vw, 12px);
  }
  .designs label {
    position: relative;
    display: grid;
    align-content: start;
    gap: 4px;
    cursor: pointer;
    min-width: 0;
    border: 2px solid var(--kh-border-divider);
    border-radius: 16px;
    overflow: hidden;
    background: white;
    text-align: center;
    padding: 0 0 6px;
    font-size: clamp(0.81rem, 2vw, 1rem);
    font-weight: 800;
    line-height: 1.35;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
  }
  .designs label.chosen,
  .designs label:hover {
    border-color: var(--kh-palette-berry);
    color: var(--kh-palette-berry);
  }
  .designs label:focus-within {
    box-shadow: 0 0 0 3px var(--kh-palette-fern);
  }
  .designs input {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 18px;
    height: 18px;
    min-height: 0;
    margin: 0;
    accent-color: var(--kh-palette-berry);
  }
  .designs svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: hidden;
  }

  .paper {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .paper p,
  .preview p {
    margin: 0;
    line-height: 1.55;
  }
  .preview {
    overflow-wrap: anywhere;
  }
  @media (min-width: 761px) {
    .preview {
      grid-row: 1/3;
      grid-column: 1;
    }
    .split {
      grid-template-rows: auto 1fr;
    }
  }
  .split {
    row-gap: 16px;
    align-items: start;
  }
  .split > * {
    min-width: 0;
    width: 100%;
  }
  textarea {
    width: 100%;
    display: block;
    font: inherit;
    border-radius: 12px;
    padding: 10px;
  }
</style>
