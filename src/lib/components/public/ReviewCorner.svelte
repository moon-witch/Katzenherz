<script lang="ts">
  import type { Locale } from '$lib/i18n'
  import { review } from '$lib/review2026'
  import '$lib/motion/paperCorner.css'
  let { locale, base }: { locale: Locale; base: string } = $props()
  const title = $derived(review[locale].title)
</script>

<a class="year-note" href={base + '/jahresrueckblick-2026'} aria-label={title}>
  <span class="paper-corner">
    <span class="label"><strong>2026</strong>{title.replace('2026', '').trim()}</span>
  </span>
</a>
<span class="paper-back" aria-hidden="true"></span>

<style>
  .year-note {
    --edge: clamp(118px, 9vw, 146px);
    position: fixed;
    top: 0;
    left: 0;
    z-index: calc(var(--kh-layer-dock) + 1);
    width: var(--edge);
    height: var(--edge);
    clip-path: polygon(0 0, 100% 0, 0 100%);
    color: white;
    background: var(--kh-palette-blush);
    font-size: calc(var(--edge) * 0.115);
    font-weight: 800;
    line-height: 1.1;
    text-decoration: none;
  }
  .paper-corner {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      var(--kh-palette-berry),
      var(--kh-palette-rose) 39%,
      #c5546e 46%,
      var(--kh-palette-berry) 49%
    );
    clip-path: polygon(0 0, 100% 0, 0 100%);
  }
  .label {
    position: absolute;
    left: 31%;
    top: 31%;
    transform: translate(-50%, -50%) rotate(-45deg);
    white-space: nowrap;
    text-align: center;
  }
  strong {
    display: block;
    font: 600 1.65em/1 var(--kh-family-hand);
  }
  .year-note:focus-visible .label {
    outline: 2px solid currentColor;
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
      --edge: 104px;
    }
  }
</style>
