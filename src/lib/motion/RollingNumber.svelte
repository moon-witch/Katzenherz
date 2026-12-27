<script lang="ts">
  let { value }: { value: number } = $props()
  function roll(node: HTMLElement) {
    if (!('IntersectionObserver' in window)) {
      node.classList.add('ready')
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      node.classList.add('ready')
    })
    observer.observe(node)
    return () => observer.disconnect()
  }
</script>

<span class="number" {@attach roll}>
  <span class="value">{value}</span>
  <span class="wheels" aria-hidden="true">
    {#each String(value) as digit, i (i)}
      <span class="wheel" style:animation-delay={i * 85 + 'ms'}>
        {#each Array.from({ length: (Number(digit) || 10) + 1 }, (_, n) => n % 10) as n, row (row)}
          <span>{n}</span>
        {/each}
      </span>
    {/each}
  </span>
</span>

<style>
  .number {
    display: inline-block;
    position: relative;
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
  }
  .wheels {
    display: none;
  }
  @media screen and (scripting: enabled) and (prefers-reduced-motion: no-preference) {
    .value {
      opacity: 0;
    }
    .wheels {
      display: flex;
      position: absolute;
      inset: 0;
      overflow: hidden;
      align-items: flex-start;
    }
    .wheel {
      flex: 1;
      text-align: center;
    }
    .wheel span {
      display: block;
      height: 1.15em;
    }
    .number:global(.ready) .wheel {
      animation-name: roll;
      animation-timing-function: cubic-bezier(0.22, 0.6, 0.27, 1);
      animation-duration: 1.25s;
      animation-fill-mode: both;
    }
    :global(html.turning-page) .number:global(.ready) .wheel {
      animation-play-state: paused;
    }
    @keyframes roll {
      from {
        transform: translateY(0);
      }
      to {
        transform: translateY(calc(-100% + 1.15em));
      }
    }
  }
</style>
