<script lang="ts">
  import { gifts, dates, type Card } from '$lib/donations/gifts'
  import { messages, type Locale } from '$lib/i18n'
  import { rows, downloadCard } from '$lib/donations/certificate'
  import CertificateArt from './CertificateArt.svelte'
  let {
    card,
    locale,
    download = false,
  }: { card: Card; locale: Locale; download?: boolean } = $props()
  const t = $derived(gifts[locale])
  const name = $derived(card.name ?? messages[locale].colony)
  const range = $derived(dates(locale, card.start, card.months))
  const formal = $derived(card.design === 'formal')
  const accent = $derived(formal ? '#244f43' : card.design === 'cute' ? '#ad3650' : '#14685f')
  const family = $derived(
    formal ? 'Georgia,serif' : card.design === 'cute' ? 'Caveat, cursive' : 'Nunito,sans-serif',
  )
  const names = $derived(rows(name, 16))
  const recipients = $derived(
    rows(card.recipient.trim() ? t.to + ' ' + card.recipient : t.title, 28),
  )
  const note = $derived(rows(card.message, 36))
  const senders = $derived(rows(card.sender.trim() ? t.from + ' ' + card.sender : '', 32))
  const thanks = $derived(rows(t.thanks, 42))
  const titleY = $derived(625 + names.length * 90)
  const toY = $derived(titleY + 58)
  const noteY = $derived(toY + recipients.length * 50 + 6)
  const fromY = $derived(noteY + note.length * 42 + 6)
  const divider = $derived(fromY + senders.length * 44 + 4)
  const height = $derived(divider + thanks.length * 37 + 221)
  // Only compress lines that actually exceed the printable area, including after font loading.
  function fit(text: string, font: string, size: number, width: number, weight: number) {
    return (node: SVGTextElement) => {
      function measure() {
        if (!node.isConnected || node.textContent !== text) return
        node.removeAttribute('textLength')
        if (node.getComputedTextLength() > width) node.setAttribute('textLength', String(width))
      }
      measure()
      void document.fonts.load(weight + ' ' + size + 'px ' + font, text).then(measure, measure)
    }
  }
  let svg: SVGSVGElement
  let saving = $state(false),
    failed = $state(false)
  async function save() {
    saving = true
    failed = false
    try {
      await downloadCard(svg)
    } catch {
      failed = true
    } finally {
      saving = false
    }
  }
  function printCard() {
    svg.classList.add('selected-card')
    try {
      window.print()
    } finally {
      svg.classList.remove('selected-card')
    }
  }
</script>

{#snippet line(
  text: string,
  y: number,
  size: number,
  width: number,
  weight = 650,
  color = '#273e37',
  font = 'Nunito,sans-serif',
)}
  <text
    x="400"
    {y}
    fill={color}
    font-family={font}
    font-size={size}
    font-weight={weight}
    {@attach fit(text, font, size, width, weight)}
    lengthAdjust="spacingAndGlyphs">{text}</text
  >
{/snippet}
<svg
  class="giftcard"
  data-design={card.design}
  bind:this={svg}
  role="img"
  aria-label={[
    t.received,
    name,
    range,
    card.recipient,
    card.message,
    card.sender,
    t.thanks,
    t.team,
  ].join(' · ')}
  width="800"
  {height}
  viewBox={'0 0 800 ' + height}
>
  <CertificateArt design={card.design} {height} photo={card.photo} />
  <g text-anchor="middle">
    {#each names as row, i (i)}
      {@render line(
        row,
        684 + i * 90,
        card.design === 'cute' ? 100 : 82,
        620,
        formal ? 500 : 800,
        accent,
        family,
      )}
    {/each}
    {@render line(t.received, titleY + 17, 30, 640, 800, accent)}
    {#each recipients as row, i (i)}
      {@render line(row, toY + 19 + i * 50, 42, 642, 800, '#a3314c')}
    {/each}
    {#each note as row, i (i)}
      {@render line(row, noteY + 13 + i * 42, 32, 656, 550)}
    {/each}
    {#each senders as row, i (i)}
      {@render line(row, fromY + 14 + i * 44, 36, 642, 800, accent)}
    {/each}
    <path
      d={'M156 ' + divider + 'h218m52 0h218'}
      stroke={formal ? '#aa853e' : accent}
      stroke-width="2"
      stroke-dasharray={formal ? 'none' : '6 5'}
    />
    <path
      transform={'translate(400 ' + divider + ')'}
      d="M0 10C-38 -11 -6 -21 0 -7C6 -21 38 -11 0 10Z"
      fill="#af3852"
    />
    {@render line(range, divider + 51, 30, 620, 800, accent)}
    {#each thanks as row, i (i)}
      {@render line(row, divider + 102 + i * 37, 28, 626, 550)}
    {/each}
    {@render line(t.team, height - 105, 32, 512, 800, accent)}
  </g>
</svg>
{#if download}
  <button type="button" disabled={saving} onclick={save}>{t.download}</button>
  <button type="button" onclick={printCard}>{t.print}</button>
  {#if failed}<p role="alert">{t.retry}</p>{/if}
{/if}

<style>
  .giftcard {
    display: block;
    width: 100%;
    height: auto;
    max-width: 560px;
    margin: 0 auto 1rem;
    border-radius: 12px;
    box-shadow: var(--kh-shadow-print);
  }
  button {
    margin: 6px 0;
  }
  @media print {
    :global(
      body:has(.selected-card) *:not(:has(.selected-card), .selected-card, .selected-card *)
    ) {
      display: none !important;
    }
    :global(body:has(.selected-card) *:has(.selected-card)) {
      display: contents !important;
    }
    .giftcard:global(.selected-card) {
      display: block;
      max-height: 95vh;
      max-width: 100%;
      width: 100%;
      box-shadow: none;
      print-color-adjust: exact;
    }
  }
</style>
