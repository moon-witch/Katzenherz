<script lang="ts">
  import { onMount } from 'svelte'
  import { money } from '$lib/giving'
  import type { Locale } from '$lib/i18n'
  import type { plot } from '$lib/donations/trend'
  type Day = {
    day: string
    paid: number
    refunded: number
    count: number
    paypal: number
    twint: number
  }
  let {
    days,
    locale,
    daily,
    earliest,
  }: {
    days: Day[]
    locale: Locale
    earliest?: string
    daily: import('svelte').Snippet<[string, (date: string) => void]>
  } = $props()
  let range = $state(30),
    node: HTMLDivElement,
    details: HTMLDivElement,
    chart = $state.raw<ReturnType<typeof plot>>()
  let visible = $derived(days.slice(-range))
  let index = $state(29)
  let picked = $state('')
  let selected = $derived(visible[index])
  function choose(day: string) {
    if (!day) return
    const age = days.length - days.findIndex((d) => d.day === day)
    if (age > days.length) {
      picked = day
      return
    }
    picked = ''
    if (age > range) range = age <= 30 ? 30 : 90
    index = range - age
  }
  let net = $derived(visible.map((d) => d.paid - d.refunded))
  let failed = $state(false)
  const date = (day: string) => day.slice(8) + '.' + day.slice(5, 7) + '.'
  onMount(() => {
    let gone = false
    import('$lib/donations/trend')
      .then(({ plot }) => {
        if (!gone)
          chart = plot(node, (i) => {
            if (visible[i]) {
              picked = ''
              index = i
              details.scrollIntoView({
                block: 'nearest',
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }
          })
      })
      .catch(() => (failed = true))
    return () => {
      gone = true
      chart?.dispose()
    }
  })
  $effect(() =>
    chart?.draw(
      visible.map((d) => date(d.day)),
      net.map((value) => value / 100),
      index,
    ),
  )
</script>

<section class="paper trend" aria-label="Beitragsverlauf">
  <header>
    <div>
      <h2>Gebuchte Beiträge</h2>
      <strong
        >{money(
          locale,
          net.reduce((a, b) => a + b, 0),
        )}</strong
      >
    </div>
    <div role="group" aria-label="Zeitraum">
      {#each [7, 30, 90] as n (n)}<button
          aria-pressed={range === n}
          onclick={() => {
            picked = ''
            range = n
            index = n - 1
          }}>{n} Tage</button
        >{/each}
    </div>
  </header>
  <p>Netto pro Tag in CHF · Zürich · Heute vorläufig</p>
  {#if failed}<p role="alert">Diagramm nicht verfügbar. Wähle unten einen Tag aus.</p>{/if}
  <div class="plot" hidden={failed} bind:this={node} aria-hidden="true"></div>
  <div class="detail" bind:this={details}>
    <div class="dates">
      <button aria-label="Vorheriger Tag" disabled={!index || !!picked} onclick={() => index--}
        >‹</button
      >
      <select
        aria-label="Tag auswählen"
        value={picked ? -1 : index}
        onchange={(e) => {
          picked = ''
          index = Number(e.currentTarget.value)
        }}
        >{#if picked}<option value={-1} disabled>{picked.split('-').reverse().join('.')}</option
          >{/if}{#each visible as d, i (d.day)}<option value={i}
            >{date(d.day)}{d.day.slice(0, 4)}</option
          >{/each}</select
      >
      <button
        aria-label="Nächster Tag"
        disabled={!!picked || index === range - 1}
        onclick={() => index++}>›</button
      >
    </div>
    <div aria-live="polite" aria-atomic="true">
      {#key picked || selected.day}
        {#if !picked}
          <div class="metrics">
            <h3>
              {money(locale, net[index])} · {selected.count}
              {selected.count === 1 ? 'Buchung' : 'Buchungen'}
            </h3>
            <dl>
              {#each [['Eingänge', selected.paid], ['Erstattungen', selected.refunded], ['PayPal netto', selected.paypal], ['TWINT netto', selected.twint]] as pair (pair[0])}<div
                >
                  <dt>{pair[0]}</dt>
                  <dd>{money(locale, Number(pair[1]))}</dd>
                </div>{/each}
            </dl>
          </div>{:else}<p>Dieser Tag liegt außerhalb des Diagramms.</p>{/if}
        {@render daily(picked || selected.day, choose)}{/key}
    </div>
    {#if earliest && earliest < days[0].day}
      <label
        >Frühere Abgleiche <input
          type="date"
          min={earliest}
          max={days.at(-1)?.day}
          value={picked || selected.day}
          onchange={(e) => choose(e.currentTarget.value)}
        /></label
      >
    {/if}
  </div>
</section>

<style>
  .trend {
    margin: 1rem 0;
    min-width: 0;
  }
  header,
  div[role='group'],
  .dates {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: wrap;
  }
  header {
    justify-content: space-between;
  }
  h2,
  h3,
  p,
  dl,
  dd {
    margin: 0;
  }
  strong {
    font-size: var(--kh-size-card);
  }
  .trend button {
    width: auto;
    border: 0;
    background: transparent;
    color: inherit;
    min-height: 44px;
    min-width: 44px;
    padding: 0.45rem 0.7rem;
    border-radius: 2rem;
    font-weight: 800;
    cursor: pointer;
    transition: background 0.22s;
  }
  button:hover {
    background: #e2e8dd;
  }
  button[aria-pressed='true'] {
    background: #263e34;
    color: white;
  }
  button:disabled {
    opacity: 0.45;
  }
  div[role='group'] {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    background: #faf4eb;
    padding: 3px;
    border-radius: 1.6rem;
    gap: 0;
  }
  p,
  dt {
    font-size: var(--kh-size-small);
  }
  p {
    margin-top: 0.7rem;
  }
  .plot {
    contain: inline-size;
    overflow: hidden;
    width: 100%;
    height: 230px;
    cursor: pointer;
  }
  .detail {
    scroll-margin-bottom: 90px;
    margin-top: 1rem;
    background: #eef1e8;
    border-radius: 18px;
    padding: 1rem;
  }
  .dates {
    display: grid;
    grid-template-columns: 44px minmax(0, 145px) 44px;
    justify-content: center;
    gap: 0;
  }
  .dates button {
    font-size: var(--kh-size-heading);
  }
  select {
    width: auto;
    min-width: 0;
    max-width: 100%;
    min-height: 44px;
  }
  .metrics {
    text-align: center;
  }
  h3 {
    margin: 0.75rem 0;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 125px), 1fr));
    gap: 0.65rem;
  }
  dd {
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  @media (prefers-reduced-motion: no-preference) {
    .metrics {
      animation: appear 0.32s ease-out;
    }
    @keyframes appear {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
  }
  @media (max-width: 480px) {
    .detail {
      padding: 0.65rem;
    }
    .trend {
      padding: 0.85rem;
    }
    .trend button {
      padding: 0.4rem 0.55rem;
    }
    .dates button {
      padding: 0;
    }
    dl {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
