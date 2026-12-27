<script lang="ts">
  import { gifts, dates, type Card } from '$lib/donations/gifts'
  import { mediaURL } from '$lib/profile'
  import { messages, type Locale } from '$lib/i18n'
  let {
    card,
    locale,
    download = false,
  }: { card: Card; locale: Locale; download?: boolean } = $props()
  let t = $derived(gifts[locale]),
    name = $derived(card.name ?? messages[locale].colony),
    range = $derived(dates(locale, card.start, card.months))
  let photo: HTMLImageElement | undefined = $state()
  let sheet: HTMLDivElement
  function printCard() {
    sheet.classList.add('selected-card')
    window.print()
    sheet.classList.remove('selected-card')
  }
  async function save() {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 3200
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#f6e8d2'
    ctx.fillRect(0, 0, 1200, canvas.height)
    let y = 104
    ctx.textAlign = 'center'
    function line(text: string, size = 42, color = '#17382e') {
      ctx.fillStyle = color
      ctx.font = '700 ' + size + 'px Nunito, sans-serif'
      ctx.fillText(text, 600, y, 1030)
      y += size + 30
    }
    line('KatzenHerz', 62, '#aa304c')
    if (photo) await photo.decode().catch(() => undefined)
    if (photo?.naturalWidth) {
      const scale = Math.min(1050 / photo.naturalWidth, 620 / photo.naturalHeight)
      const w = photo.naturalWidth * scale,
        h = photo.naturalHeight * scale
      ctx.drawImage(photo, 600 - w / 2, y, w, h)
      y += h + 65
    }
    line(name, 52)
    line(t.to + ' ' + card.recipient, 56, '#aa304c')
    ctx.font = '600 40px Nunito, sans-serif'
    let row = ''
    for (const ch of card.message.replace(/\s+/gu, ' ')) {
      if (ctx.measureText(row + ch).width > 1020) {
        line(row, 40)
        row = ''
      }
      row += ch
    }
    line(row, 40)
    line(t.from + ' ' + card.sender, 48)
    line(range, 36)
    const link = document.createElement('a')
    link.download = 'KatzenHerz.png'
    const cropped = document.createElement('canvas')
    cropped.width = canvas.width
    cropped.height = y + 40
    cropped.getContext('2d')!.drawImage(canvas, 0, 0)
    link.href = cropped.toDataURL()
    link.click()
  }
</script>

<div class="giftcard" bind:this={sheet}>
  <figure>
    {#if card.photo}<img bind:this={photo} src={mediaURL(card.photo)} alt={name} />{:else}<span
        >♡</span
      >{/if}
    <figcaption>{name} ♡</figcaption>
  </figure>
  <h2>{t.to} {card.recipient}</h2>
  <p>{card.message}</p>
  <strong>{t.from} {card.sender}</strong>
  <footer>KatzenHerz · {range}</footer>
</div>
{#if download}
  <button onclick={save}>{t.download}</button>
  <button onclick={printCard}>{t.print}</button>
{/if}

<style>
  .giftcard {
    overflow-wrap: anywhere;
    text-align: center;
    background: var(--kh-surface-gift);
    border-radius: 12px;
    padding: 6% 9%;
    box-shadow: var(--kh-shadow-print);
    margin: 1rem 0;
  }
  h2 {
    font: 600 3rem/1 var(--kh-family-hand);
    color: var(--kh-text-accent);
  }
  strong {
    font: 600 27px/1 var(--kh-family-hand);
  }
  figure {
    background: white;
    transform: rotate(-4deg);
    padding: 12px;
    box-shadow: 0 6px 16px #45240824;
    margin: 1rem 4% 2rem;
    font:
      700 2rem Caveat,
      cursive;
  }
  img {
    width: 100%;
    display: block;
    aspect-ratio: 1.32;
    object-fit: cover;
  }
  span {
    display: block;
    color: var(--kh-palette-rose);
    font-size: 4rem;
  }
  p {
    white-space: pre-wrap;
  }
  footer {
    font-size: var(--kh-size-small);
    border-top: 1px dashed currentColor;
    padding-top: 1rem;
    margin-top: 1rem;
  }
  button {
    margin: 6px 0;
  }
  @media print {
    :global(body *) {
      visibility: hidden;
    }
    .giftcard:global(.selected-card),
    .giftcard:global(.selected-card) * {
      visibility: visible;
    }
    .giftcard:global(.selected-card) {
      position: absolute;
      inset: 0 auto auto 0;
      width: 100%;
      print-color-adjust: exact;
    }
  }
</style>
