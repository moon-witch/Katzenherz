<script lang="ts">
  import { gallery, type Locale } from './i18n'
  import Icon from './Icon.svelte'
  import Postcard from './Postcard.svelte'
  import './motion/postcards.css'

  let { locale }: { locale: Locale } = $props()
  const photos = [
    { scene: 'amber', name: 'Amber' },
    { scene: 'onkel', name: 'Onkel' },
    { scene: 'cali', name: 'Cali' },
  ] as const
  let front = $state(0)
  let direction = $state(0)
  let start: number | undefined
  let swiped = false
  function turn(step: number) {
    direction = step
    front = (front + step + photos.length) % photos.length
  }
  function navigate(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      turn(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }
</script>

<div class="photos">
  {#each photos as photo, i (photo.scene)}
    <div
      aria-hidden="true"
      class={[
        'photo turn-card',
        ['top', 'right', 'left'][(i - front + photos.length) % photos.length],
        i === front && (direction ? 'draw-card' : 'settle-print'),
      ]}
      style:--direction={direction}
    >
      <Postcard scene={photo.scene} caption={photo.name} city="" />
    </div>
  {/each}
  <span class="sr" role="status">{photos[front].name} · {front + 1} / {photos.length}</span>
  <button
    type="button"
    class="arrow"
    aria-label={gallery[locale].previous}
    onclick={() => turn(-1)}
    onkeydown={navigate}><Icon name="left" /></button
  >
  <button
    type="button"
    class="advance"
    aria-label={gallery[locale].next}
    onkeydown={navigate}
    onpointerdown={(event) => {
      swiped = false
      start = event.clientX
      event.currentTarget.setPointerCapture(event.pointerId)
    }}
    onpointerup={(event) => {
      if (start === undefined) return
      const distance = event.clientX - start
      start = undefined
      swiped = Math.abs(distance) > 32
      if (swiped) turn(distance > 0 ? -1 : 1)
    }}
    onpointercancel={() => (start = undefined)}
    onclick={(event) => {
      if (!event.detail || !swiped) turn(1)
    }}
  >
    <span class="arrow"><Icon name="arrow" /></span>
  </button>
</div>

<style>
  .photos {
    position: relative;
    isolation: isolate;
    display: grid;
    padding-block: 6%;
    user-select: none;
  }
  .photo {
    grid-area: 1/1;
    width: 76%;
    justify-self: center;
    pointer-events: none;
  }
  .photo :global(figure.print) {
    width: 100%;
    margin: 0;
  }
  .left {
    transform: translateX(-15%) rotate(-10deg) scale(0.93);
  }
  .right {
    transform: translateX(15%) rotate(14deg) scale(0.93);
  }
  .top {
    position: relative;
    z-index: 1;
  }
  .top::before {
    content: '';
    position: absolute;
    inset: -3% 35% auto;
    height: 8%;
    background: #e4c69caa;
    rotate: 4deg;
    z-index: 1;
  }

  .arrow {
    display: grid;
    place-items: center;
    background: var(--kh-surface-photo);
    color: var(--kh-text-primary);
    width: 44px;
    height: 44px;
    min-height: 44px;
    border-radius: 50%;
    box-shadow: var(--kh-shadow-floating);
    padding: 0;
  }
  button.arrow {
    position: absolute;
    z-index: 3;
    top: calc(50% - 22px);
    left: -2%;
  }
  button.advance {
    display: flex;
    align-items: center;
    position: absolute;
    inset: 0 -2% 0 6%;
    width: auto;
    padding: 0;
    justify-content: flex-end;
    background: transparent;
    touch-action: pan-y pinch-zoom;
    z-index: 2;
  }
  .advance:hover .arrow,
  button.arrow:hover {
    color: var(--kh-text-accent);
  }
  .sr {
    position: absolute;
    clip-path: inset(50%);
  }
  @media (scripting: none) {
    button.advance,
    button.arrow {
      display: none;
    }
  }
</style>
