<script lang="ts">
  import type { Locale } from '$lib/i18n'
  import { review } from '$lib/review2026'
  import '$lib/motion/paperCorner.css'
  let {
    locale,
    base,
    home,
    office,
    onclick,
  }: {
    locale: Locale
    base: string
    home: boolean
    office: boolean
    onclick: (event: MouseEvent) => void
  } = $props()
  const title = $derived(review[locale].title)
</script>

<a
  class={['year-note', { compact: !home, office }]}
  {onclick}
  href={base + '/jahresrueckblick-2026'}
  aria-label={title}
>
  <span class="paper-corner" aria-hidden="true">
    <svg viewBox="0 0 140 140" fill="none">
      <defs>
        <linearGradient id="corner-paper" x2="1" y2="1">
          <stop stop-color="var(--kh-palette-blush)" />
          <stop offset=".37" stop-color="var(--kh-palette-powder)" />
          <stop offset=".48" stop-color="var(--kh-palette-petal)" />
          <stop offset=".51" stop-color="var(--kh-palette-blush)" />
        </linearGradient>
      </defs>
      <path d="M0 0H130Q77 77 0 130Z" fill="url(#corner-paper)" />
      <path
        d="M1 122Q72 72 122 1"
        stroke="currentColor"
        stroke-opacity=".48"
        stroke-dasharray="3 4"
        stroke-linecap="round"
      />
      <g
        transform="translate(18 18) rotate(-36)"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M0 7C-2 5-10-1-7-5Q-4-9 0-3C2-9 8-8 7-3Q6 1 0 7Z" stroke-width="1.8" />
        <path d="M-11 0l-3-1M11 0l3-1" stroke-width="1.5" />
      </g>
    </svg>
    <span class="label"><strong>2026</strong>{title.replace('2026', '').trim()}</span>
  </span>
</a>
<span class="paper-back" aria-hidden="true"></span>

<style>
  .year-note {
    --edge: clamp(134px, 10.5vw, 158px);
    position: fixed;
    top: 0;
    left: 0;
    z-index: calc(var(--kh-layer-dock) + 1);
    width: var(--edge);
    height: var(--edge);
    clip-path: polygon(0 0, 110% 0, 0 110%);
    color: var(--kh-palette-rose);
    font-size: calc(var(--edge) * 0.105);
    font-weight: 800;
    line-height: 1.15;
    text-decoration: none;
  }
  .year-note.compact {
    --edge: clamp(96px, 9vw, 128px);
  }
  /* The editor header scrolls with the document. Keep the corner clear of its navigation. */
  @media (max-width: 1500px) {
    .year-note.office {
      position: absolute;
    }
  }
  @media print {
    .year-note {
      display: none;
    }
  }
  .paper-corner {
    position: absolute;
    inset: 0;
    filter: drop-shadow(2px 3px 3px #64331e25);
  }
  svg {
    display: block;
    width: 100%;
  }
  .label {
    position: absolute;
    left: 32%;
    top: 32%;
    transform: translate(-50%, -50%) rotate(-45deg);
    white-space: nowrap;
    text-align: center;
    color: var(--kh-palette-wine);
  }
  strong {
    display: block;
    font: 700 1.8em/1 var(--kh-family-hand);
    color: var(--kh-palette-rose);
  }
  .year-note:focus-visible .label {
    outline: 2px solid currentColor;
    border-radius: 6px;
  }
  @media (max-width: 1500px) {
    .year-note {
      transition: translate var(--bar-duration) ease-out;
    }
    :global(html[data-header-hidden]) .year-note:not(:focus-visible) {
      translate: -55% -55%;
    }
  }
  @media (max-width: 540px) {
    .year-note {
      --edge: 120px;
    }
  }
</style>
