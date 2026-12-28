<script lang="ts">
  import { placeName } from '$lib/places'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { helpCopy } from '$lib/helpCopy'
  import { giftPrice } from '$lib/donations/gifts'
  import { journey } from '$lib/journey'
  import { gifts } from '$lib/donations/gifts'
  import GiftCard from '$lib/components/giving/GiftCard.svelte'
  import { giving, price, money } from '$lib/giving'
  import { messages } from '$lib/i18n'
  import { untrack } from 'svelte'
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
  <form method="POST" class="split">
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
        ><label
          >{t.cat}<select name="animal" bind:value={animal}
            >{#each data.cats as c (c.id)}<option value={c.id}
                >{c.name ?? messages[data.locale].colony} · {placeName(
                  c.location,
                  data.locale,
                )}</option
              >{/each}</select
          ></label
        >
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
      <GiftCard card={{ ...cat, months, start, sender, recipient, message }} locale={data.locale} />
      <p>{gift.more}</p>
    </div>
    <div class="paper">
      <label
        >{g.method}<select name="method"
          >{#each data.methods as provider (provider)}<option>{provider}</option>{/each}</select
        ></label
      >
      <input type="hidden" name="rappen" value={giftPrice(months)} />
      <label class="choice"
        ><input name="consent" type="checkbox" required />{t.once} · {money(
          data.locale,
          giftPrice(months),
          data.currency,
        )}</label
      >
      <small>{data.simulation ? g.local : journey[data.locale].review}</small>
      {#if data.simulation && !data.methods.length}<p>
          {g.paused}
        </p>{:else if data.simulation}<button>{g.submit} →</button>{:else}<strong
          >{journey[data.locale].review}</strong
        >{/if}
    </div>
  </form>
{:else}<p>{g.closed}</p>{/if}

<style>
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
