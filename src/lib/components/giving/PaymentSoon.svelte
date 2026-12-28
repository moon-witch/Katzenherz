<script lang="ts">
  import type { Locale } from '$lib/i18n'
  let {
    locale,
    kind,
  }: { locale: Locale; kind: 'gift' | 'monthly' | 'donation' | 'resume' | 'switch' } = $props()
  const id = $props.id()
  const copy = $derived(
    locale === 'en'
      ? {
          hint: 'Payments will be available soon.',
          gift: 'Pay for the gift',
          monthly: 'Start sponsorship',
          donation: 'Donate now',
          resume: 'Pay now and resume sponsorship',
          switch: 'Switch to online payments',
        }
      : locale === 'el'
        ? {
            hint: 'Οι πληρωμές θα είναι σύντομα διαθέσιμες.',
            gift: 'Πληρωμή δώρου',
            monthly: 'Έναρξη αναδοχής',
            donation: 'Κάνε δωρεά τώρα',
            resume: 'Πληρωμή και συνέχιση αναδοχής',
            switch: 'Μετάβαση σε ηλεκτρονικές πληρωμές',
          }
        : {
            hint: 'Wir schalten die Zahlungen bald frei.',
            gift: 'Geschenk bezahlen',
            monthly: 'Patenschaft abschliessen',
            donation: 'Jetzt spenden',
            resume: 'Jetzt bezahlen und Patenschaft fortsetzen',
            switch: 'Auf Onlinezahlung umstellen',
          },
  )
  let visible = $state(false)
  let button: HTMLButtonElement
  function leave(e: Event) {
    if (e.target instanceof Node && !button.contains(e.target)) visible = false
  }
</script>

<svelte:window
  onpointerdown={leave}
  onkeydown={(e) => {
    if (e.key === 'Escape') visible = false
  }}
/>
<div class="payment-soon">
  <!-- A non-submit button keeps the availability explanation reachable by keyboard and touch. -->
  <button
    type="button"
    bind:this={button}
    aria-disabled="true"
    aria-describedby={id}
    onpointerenter={() => (visible = true)}
    onpointerleave={(e) => {
      if (e.pointerType === 'mouse') visible = false
    }}
    onfocus={() => (visible = true)}
    onblur={() => (visible = false)}
    onclick={() => (visible = true)}>{copy[kind]} →</button
  >
  <span {id} role="tooltip" class={{ visible }}>{copy.hint}</span>
</div>

<style>
  .payment-soon {
    position: relative;
    min-width: 0;
    width: 100%;
  }
  button,
  button:hover,
  button:active {
    width: 100%;
    margin: 0;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.35;
    box-shadow: none;
    background: #86475a;
    color: white;
    cursor: help;
    transform: none;
  }
  span {
    position: absolute;
    z-index: 5;
    pointer-events: none;
    bottom: calc(100% + 9px);
    left: 50%;
    width: max-content;
    max-width: 100%;
    padding: 10px 14px;
    border-radius: 14px;
    background: var(--kh-palette-pine);
    color: white;
    line-height: 1.4;
    text-align: center;
    font-weight: 700;
    font-size: var(--kh-size-label);
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 4px);
  }
  span:after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -5px;
    width: 10px;
    height: 10px;
    background: inherit;
    transform: translateX(-50%) rotate(45deg);
  }
  .visible {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0);
  }
  @media (prefers-reduced-motion: no-preference) {
    span {
      transition:
        opacity 0.18s,
        transform 0.18s,
        visibility 0.18s;
    }
  }
</style>
