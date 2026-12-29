<script lang="ts">
  import { placeName } from '$lib/places'
  import { memberCopy } from '$lib/account/member'
  import Icon from '$lib/Icon.svelte'
  import Invitation from './Invitation.svelte'
  import { routePrefix } from '$lib/routePrefix'
  import { coverage } from '$lib/account/coverage'
  import { mediaURL } from '$lib/profile'
  import { dates, gifts } from '$lib/donations/gifts'
  import type { sponsorships } from '$lib/server/payments/giving'
  import { giving } from '$lib/giving'
  import { messages, type Locale } from '$lib/i18n'
  let {
    data,
  }: {
    data: Awaited<ReturnType<typeof sponsorships>> & {
      locale: Locale
      unreadUpdates: { animal: string }[]
    }
  } = $props()
  let a = $derived(memberCopy[data.locale]),
    t = $derived(giving[data.locale]),
    base = $derived(routePrefix() + '/mein-bereich')
  const timeline = $derived(data.locale === 'el' ? 'Χρονολόγιο' : 'Timeline')
  function duration(months: number, days: number) {
    const units = (amount: number, unit: string) =>
      new Intl.NumberFormat(data.locale, { style: 'unit', unit, unitDisplay: 'long' }).format(
        amount,
      )
    const en = data.locale === 'en',
      el = data.locale === 'el'
    if (!months && !days)
      return en ? 'Together from today ♡' : el ? 'Μαζί από σήμερα ♡' : 'Pate seit heute ♡'
    if (months > 0 && months % 12 === 0 && !days)
      return (
        (en ? 'Together for ' : el ? 'Μαζί εδώ και ' : 'Gemeinsam seit ') +
        (en || el
          ? units(months / 12, 'year')
          : months === 12
            ? 'einem Jahr'
            : months / 12 + ' Jahren') +
        ' ♡'
      )
    const de = !en && !el
    return (
      (en ? 'Sponsor for ' : el ? 'Αναδοχή εδώ και ' : 'Pate seit ') +
      [
        months && (de ? months + (months === 1 ? ' Monat' : ' Monaten') : units(months, 'month')),
        days && (de ? days + (days === 1 ? ' Tag' : ' Tagen') : units(days, 'day')),
      ]
        .filter(Boolean)
        .join(en ? ' and ' : el ? ' και ' : ' und ')
    )
  }
</script>

<h1>
  {#if data.locale.startsWith('de')}Meine <em>Patenschaften</em>{:else}{t.plans}{/if}
</h1>
{#if !data.cats.length && !data.received.length}
  <Invitation
    image="/photos/amber.webp"
    alt="Amber"
    title={a.start}
    text={a.plans}
    href={routePrefix() + '/patenschaft'}
    label={t.sponsor}
  />
{/if}
{#if data.cats.length}<div class="animals">
    {#each data.cats as cat (cat.id)}
      <a class="paper" href={base + '/katzen/' + cat.id}>
        {#if cat.photo}<img
            src={mediaURL(cat.photo, false, 480)}
            alt={cat.alt ?? ''}
            lang={cat.language}
          />{/if}
        <strong
          >{cat.name ?? messages[data.locale].colony}
          {#if data.unreadUpdates.some((update) => update.animal === cat.id)}<span class="fresh"
              >{data.locale === 'en' ? 'New' : data.locale === 'el' ? 'Νέο' : 'Neu'}</span
            >{/if}
          <small><Icon name="pin" size={15} />{placeName(cat.location, data.locale)}</small></strong
        >
        <span
          >{cat.active
            ? duration(cat.months, cat.days)
            : cat.startDay && cat.endDay
              ? (data.locale === 'en'
                  ? 'Former sponsor from ' + cat.startDay + ' to '
                  : data.locale === 'el'
                    ? 'Ανάδοχος από ' + cat.startDay + ' έως '
                    : 'Ehemaliger Pate vom ' + cat.startDay + ' bis ') + cat.endDay
              : coverage[data.locale].history}</span
        >
        {#if cat.teaser}<span class="teaser"
            >{#if cat.published}<small
                >{new Date(cat.published).toLocaleDateString(data.locale, {
                  timeZone: 'Europe/Zurich',
                })} ·
              </small>{/if}{cat.teaser}{cat.teaser.length === 125 ? '…' : ''}</span
          >{/if}
        <b>{timeline} <Icon name="arrow" size={18} /></b>
      </a>
    {/each}
  </div>{/if}
{#each data.received as gift (gift)}
  <section class="paper">
    <h2>{gift.name ?? messages[data.locale].colony} · {placeName(gift.location, data.locale)}</h2>
    <p>{gifts[data.locale].received} · {dates(data.locale, gift.start, gift.months)}</p>
    <p>
      {gift.expired
        ? gifts[data.locale].expired
        : gift.started
          ? t.active
          : coverage[data.locale].upcoming}
    </p>
    {#if gift.continuation}
      <p>
        <a class="action" href={routePrefix() + gift.continuation}
          >{gift.continuation.startsWith('/patenschaft/') ? t.sponsor : t.plans}</a
        >
      </p>
    {/if}
    {#if gift.started}<a href={base + '/katzen/' + gift.animal}>{timeline}</a>{:else}<p>
        {gifts[data.locale].notice}
      </p>{/if}
  </section>
{/each}

<style>
  .animals a .fresh {
    font: 700 0.82rem var(--kh-family-body, sans-serif);
    border-radius: 1em;
    background: #fae3e1;
    padding: 3px 9px;
    vertical-align: middle;
  }
  .animals {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
    gap: 16px;
    margin-bottom: 1.5rem;
  }
  @media (max-width: 760px) {
    .animals {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .animals strong small {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 5px;
    color: var(--kh-text-secondary);
    font: 500 var(--kh-size-small)/1.5 system-ui;
  }
  .animals a b {
    margin-top: auto;
    align-self: end;
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--kh-text-accent);
    font-size: var(--kh-size-body);
  }
  .animals a span {
    font-size: var(--kh-size-body);
    color: var(--kh-text-secondary);
  }
  .animals .teaser {
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-weight: 450;
    line-height: 1.45;
  }
  .animals a:only-child {
    display: grid;
    grid-column: 1/-1;

    grid-template-columns: min(32%, 185px) minmax(0, 1fr);
    align-items: center;
    column-gap: 20px;
  }
  .animals a:only-child img {
    grid-row: 1/5;
    aspect-ratio: 1;
    transform: rotate(-2deg);
  }
  .animals a:only-child:not(:has(img)) {
    grid-template-columns: 1fr;
  }
  .animals a {
    box-shadow: var(--kh-shadow-print);
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-content: start;
    padding: 14px;
  }
  .animals img {
    width: 100%;
    aspect-ratio: 1.4;
    border-radius: 10px;
    object-fit: cover;
  }
  .animals strong {
    width: 100%;
    text-align: left;
    justify-self: start;
    align-self: flex-start;
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    color: var(--kh-palette-rose);
  }
  section {
    margin-bottom: 1rem;
  }
  section a {
    display: flex;
    width: fit-content;
  }
</style>
