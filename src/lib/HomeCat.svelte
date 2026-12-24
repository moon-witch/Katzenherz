<script lang="ts">
  import { wander } from './motion/wander'
  import './motion/tabby.css'
  import type { Locale } from './i18n'
  import { onDestroy } from 'svelte'

  let { locale }: { locale: Locale } = $props()
  const voices = {
    de: ['Miau!', 'Katze miauen lassen'],
    'de-CH': ['Miau!', 'Katze miauen lassen'],
    en: ['Meow!', 'Make the cat meow'],
    el: ['Νιάου!', 'Άκου τη γάτα να νιαουρίζει'],
  }
  let sound: HTMLAudioElement | undefined
  let response = $state(0)
  function meow() {
    response++
    sound ??= new Audio('/meow.mp3')
    sound.currentTime = 0
    // The speech bubble still works when the browser blocks audio playback.
    void sound.play().catch(() => {})
  }
  onDestroy(() => sound?.pause())
</script>

<div class="tabby-stage">
  <button
    type="button"
    class="tabby"
    aria-label={voices[locale][1]}
    {@attach wander}
    onpointerdown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
    onclick={meow}
  >
    <span class="tabby-art" aria-hidden="true">
      <!-- Allow for the tail stroke, lifted ears and moving paws at full stride. -->
      <svg
        viewBox="-6 -6 120 80"
        fill="#1d1e24"
        stroke="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <ellipse class="shade" cx="55" cy="67" rx="34" ry="2.2" fill="#25252d22" />
        <g class="kitten">
          <g class="body">
            <g class="tail">
              <path d="M32 46C9 44 24 11 13 10C8 9 10 17 6 16C2 15 4 4 13 4C32 4 15 36 34 39Z" />
              <path d="M11 6C22 3 19 19 20 24C18 16 21 6 11 6" fill="#43434b" />
            </g>
            <g fill="#101116">
              <path class="step b" d="M38 43Q43 48 43 54L46 62Q52 63 50 66H43Q41 66 40 62L34 50Z" />
              <path class="step a" d="M69 41L77 44L78 62Q84 63 82 66H75Q73 66 73 63Z" />
            </g>
            <path
              d="M26 50C24 39 32 31 43 32C59 34 64 32 66 23L80 28C79 40 76 51 65 52C55 53 51 47 41 50L34 55Z"
            />
            <path d="M30 40Q35 31 47 34Q57 36 62 32C53 39 39 30 30 40" fill="#393a42" />
            <path
              class="step a"
              d="M26 45Q28 52 24 57L23 65Q23 68 26 68H33Q34 64 28 63L30 59Q42 55 42 45Z"
            />
            <path class="step b" d="M60 46L61 65Q61 68 64 68H71Q72 64 66 63L70 45Z" />
            <path d="M65 32Q70 38 79 38" stroke="#ad8054" stroke-width="1.5" fill="none" />
            <path d="M75 39C72 36 69 40 75 44C81 40 78 36 75 39" fill="#e4bd78" />
          </g>
          <!-- The haunch supports the sleeping cat, with its chin on its forepaws. -->
          <g class="resting">
            <g class="flank">
              <path
                d="M17 51C17 35 29 24 46 24C62 24 76 35 79 49Q84 65 62 66H36C23 66 17 61 17 51Z"
              />
              <path d="M22 43C25 29 44 20 60 30C43 24 29 31 22 43Z" fill="#393a42" />
              <path d="M24 59C17 44 30 33 43 39Q54 44 50 56Q48 62 36 63Z" fill="#26272f" />
              <path
                d="M43 40Q57 47 47 58Q56 56 60 59C53 65 35 64 30 61C53 61 54 48 43 40"
                fill="#111217"
              />
            </g>
            <path d="M53 51Q58 60 71 60C78 60 79 66 73 67H57Q49 65 53 51" fill="#30313a" />
            <path d="M75 59Q89 55 89 63Q89 67 83 67H72Q78 64 75 59" fill="#25262e" />
            <path d="M77 63L76 66M82 63L81 66" stroke="#111217" stroke-width="1.3" />
          </g>
          <g class="sitting">
            <path d="M37 64Q31 51 46 42Q55 37 55 25L76 30Q83 40 77 50L78 62Q85 63 82 67H42Z" />
            <path d="M38 61C34 48 53 39 58 54Q61 63 54 65H41" fill="#30313a" />
            <path d="M59 44L61 64Q62 68 70 66L67 62L69 48" fill="#101116" />
            <path d="M47 64C24 68 29 48 16 54" fill="none" stroke="#1d1e24" stroke-width="7" />
            <path d="M56 34Q66 41 78 35" fill="none" stroke="#ad8054" stroke-width="1.5" />
            <path d="M69 39C66 36 63 40 69 44C75 40 72 36 69 39" fill="#e4bd78" />
          </g>
          <g class="peek-chest">
            <path d="M56 59Q57 40 68 33L69 28H88L89 33Q100 40 101 59Z" />
            <path d="M65 32Q78 46 92 32Q79 55 65 32" fill="#111217" />
            <path d="M60 51Q60 41 68 36Q63 43 60 51M97 51Q96 41 89 36Q94 43 97 51" fill="#393a42" />
            <path d="M67 36Q78 45 90 36" stroke="#ad8054" stroke-width="1.5" fill="none" />
            <path d="M78 42C75 39 72 43 78 47C84 43 81 39 78 42" fill="#e4bd78" />
          </g>
          <g class="head">
            <path
              d="M61 21Q59 13 60 4Q60 2 62 4L72 12Q78 10 84 12L94 3Q96 1 95 5L94 21C97 29 85 36 79 36C72 36 58 30 61 21Z"
            />
            <path d="M63 16L62 7L69 13ZM87 13L93 6L92 16Z" fill="#805d65" />
            <g class="eyes" fill="#e6cf8c">
              <path d="M66 21Q72 19 75 25Q68 27 66 21ZM82 25Q85 19 91 21Q89 27 82 25Z" />
              {#each [71, 86] as x (x)}
                <ellipse cx={x} cy="23" rx="1.25" ry="2.6" fill="#13141a" />
                <circle cx={x - 1} cy="22" r=".65" fill="#fffbed" />
              {/each}
            </g>
            <path
              class="closed"
              stroke="#c6b78f"
              d="M67 23Q71 26 75 24M82 24Q86 26 90 23"
              fill="none"
              stroke-width="1.4"
            />
            <path d="M76.5 28Q78.5 27 80.5 28L78.5 30Z" fill="#c49894" />
            <path
              d="M67 28Q59 26 53 27M68 30Q60 30 55 33M90 28Q98 26 104 27M89 30Q97 30 102 33"
              stroke="#55545a"
              stroke-width="1.1"
              fill="none"
            />
          </g>
          <g class="resting">
            <path
              class="curled-tail"
              d="M23 44C13 63 36 66 49 64S66 59 72 62"
              fill="none"
              stroke="#121319"
              stroke-width="9"
              pathLength="1"
            />
            <path
              class="curled-tail"
              d="M22 44C14 61 35 64 49 62S66 57 72 61"
              fill="none"
              stroke="#32333d"
              stroke-width="4"
              pathLength="1"
            />
          </g>
          <g class="mittens">
            {#each [61, 96] as x (x)}
              <g transform={`translate(${x} 52)`}>
                <rect x="-7" y="-7" width="14" height="14" rx="6" fill="#30313a" />
                <path d="M-2 3V6M2 3V6" stroke="#111217" stroke-width="1.4" />
              </g>
            {/each}
          </g>
          <path
            class="dream"
            d="M80 14h6l-6 6h6m4-15h8l-8 8h8"
            stroke="#a3344c"
            stroke-width="1.8"
            fill="none"
          />
        </g>
      </svg>
    </span>
    {#if response}
      {#key response}
        <span class="meow" aria-hidden="true">{voices[locale][0]}</span>
      {/key}
    {/if}
  </button>
</div>
