<svelte:options namespace="svg" />

<script lang="ts">
  import type { Design } from '$lib/donations/gifts'
  import { mediaURL } from '$lib/profile'
  let { design, height, photo }: { design: Design; height: number; photo: string | null } = $props()
  const uid = $props.id()
  const src = $derived(photo ? mediaURL(photo) : '/icons/gift-cat.svg')
</script>

{#snippet leaf()}
  <path d="M0 0 Q-38 -19 -15 -63 Q13 -40 0 0" fill="#70967e" />
  <path d="M0 0 L-13 -50" stroke="#fdf9ed" stroke-width="2" />
{/snippet}
{#snippet heart(x: number, y: number, size: number, angle: number, color: string)}
  <path
    transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + size + ')'}
    fill={color}
    d="M0 23C-4 18 -31 2 -20 -12Q-10 -25 0 -11Q12 -26 22 -12C33 2 6 20 0 23Z"
  />
{/snippet}
{#snippet flower()}
  {#each [0, 60, 120, 180, 240, 300] as angle (angle)}
    <ellipse cy="-23" rx="13" ry="20" fill="#fffdf3" transform={'rotate(' + angle + ')'} />
  {/each}
  <circle r="13" fill="#f3af43" />
{/snippet}
{#if design === 'formal'}
  <rect width="800" {height} fill="#fcf9ef" />
  {#each [19, 28] as inset (inset)}
    <rect
      x={inset}
      y={inset}
      width={800 - inset * 2}
      height={height - inset * 2}
      fill="none"
      stroke="#b48b47"
      stroke-width={inset === 19 ? 4 : 1.6}
    />
  {/each}
  {#each [0, 1] as bottom (bottom)}
    {#each [0, 1] as right (right)}
      <g
        transform={'translate(' +
          (right ? 800 : 0) +
          ' ' +
          (bottom ? height : 0) +
          ') scale(' +
          (right ? -1 : 1) +
          ' ' +
          (bottom ? -1 : 1) +
          ')'}
      >
        <path
          d="M28 144V84Q84 84 84 28H144 M44 172V100Q100 100 100 44H172"
          stroke="#284f42"
          stroke-width="3"
          fill="none"
        />
        <path d="M49 49L72 53 53 72Z" fill="#b48b47" />
        <circle cx="115" cy="51" r="5" fill="#b48b47" />
      </g>
    {/each}
  {/each}
  <defs><clipPath id={uid}><ellipse cx="400" cy="358" rx="192" ry="174" /></clipPath></defs>
  <ellipse cx="400" cy="358" rx="207" ry="189" fill="#f4eacd" stroke="#b48b47" stroke-width="3" />
  <ellipse
    cx="400"
    cy="358"
    rx="200"
    ry="182"
    fill="none"
    stroke="#80652d"
    stroke-dasharray="2 7"
    stroke-width="2"
  />
  <image
    href={src}
    x="208"
    y="184"
    width="384"
    height="348"
    preserveAspectRatio="xMidYMid slice"
    clip-path={'url(#' + uid + ')'}
  />
  {#each [-1, 1] as side (side)}
    <g transform={'translate(400 358) scale(' + side + ' 1)'}>
      <path d="M55 191Q294 151 244 -69" stroke="#a57e41" stroke-width="4" fill="none" />
      {#each [0, 1, 2, 3, 4, 5, 6] as n (n)}
        <g transform={'rotate(' + (-16 + n * 14) + ') translate(250 0) scale(.86)'}>
          <g transform="rotate(58)">{@render leaf()}</g>
          <g transform="scale(-.65 .68) rotate(26)">{@render leaf()}</g>
        </g>
      {/each}
    </g>
  {/each}
{:else if design === 'cute'}
  <rect width="800" {height} fill="#f7cbd0" />
  <rect x="28" y="28" width="744" height={height - 56} fill="#fff6ef" rx="85" />
  <rect
    x="44"
    y="44"
    width="712"
    height={height - 88}
    rx="73"
    fill="none"
    stroke="#cb7688"
    stroke-width="3"
    stroke-linecap="round"
    stroke-dasharray="5 11"
  />
  <defs><clipPath id={uid}><circle cx="400" cy="355" r="180" /></clipPath></defs>
  <circle cx="400" cy="355" r="199" fill="#eab2ae" />
  {#each Array(28).keys() as i (i)}
    <circle
      cx="400"
      cy="161"
      r="23"
      transform={'rotate(' + (i * 360) / 28 + ' 400 355)'}
      fill="#eab2ae"
    />
  {/each}
  <circle cx="400" cy="355" r="188" fill="white" />
  <image
    href={src}
    x="220"
    y="175"
    width="360"
    height="360"
    preserveAspectRatio="xMidYMid slice"
    clip-path={'url(#' + uid + ')'}
  />
  {@render heart(142, 232, 1.3, -22, '#bb4962')}
  {@render heart(177, 168, 0.64, 13, '#eda6ac')}
  {@render heart(649, 409, 0.8, 18, '#ce5c76')}
  {@render heart(680, 351, 0.52, -8, '#eda6ac')}
  {#each [[211, 478, 1.3], [145, 499, 0.64], [626, 213, 1], [671, 261, 0.55]] as f, i (i)}
    <g transform={'translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')'}>{@render flower()}</g>
  {/each}
  {#each [108, 692] as x (x)}
    <g
      transform={'translate(' + x + ' ' + (height - 95) + ') rotate(' + (x < 400 ? -25 : 25) + ')'}
      fill="#e4a8ae"
    >
      <path d="M-19 4Q0 -24 19 4Q36 28 0 21Q-36 28 -19 4" />
      {#each [-26, -9, 9, 26] as cx (cx)}<ellipse
          {cx}
          cy={Math.abs(cx) > 10 ? -9 : -23}
          rx="6"
          ry="10"
        />{/each}
    </g>
  {/each}
{:else}
  <rect width="800" {height} fill="#fdf5db" />
  <path d="M0 0H222Q201 130 0 214Z" fill="#ffb63e" />
  <path d="M800 0H582Q693 194 800 131Z" fill="#ed8270" />
  <path
    d={'M0 ' + (height - 86) + 'q78 -59 157 27t156 31t189 1t154 -19t144 -40v165H0Z'}
    fill="#6fb1a5"
  />
  <g transform="rotate(-5 400 359)">
    <rect x="176" y="173" width="470" height="377" fill="#24584f" rx="8" />
    <rect x="163" y="159" width="470" height="377" fill="#fff" rx="8" />
    <image
      href={src}
      x="179"
      y="175"
      width="438"
      height="341"
      preserveAspectRatio="xMidYMid slice"
    />
    <g transform="rotate(12 400 156)">
      <rect x="314" y="134" width="172" height="48" fill="#82c7bb" opacity=".9" />
      {#each Array(8).keys() as i (i)}
        <path d={'M' + (324 + i * 21) + ' 134l-10 48'} stroke="#daf0c9" stroke-width="6" />
      {/each}
    </g>
  </g>
  <g transform="translate(639 475) rotate(12)">
    {#each Array(12).keys() as i (i)}<rect
        x="-7"
        y="-99"
        width="14"
        height="29"
        rx="7"
        fill="#f0a025"
        transform={'rotate(' + i * 30 + ')'}
      />{/each}
    <circle r="56" fill="#ffbd45" />
    <path
      d="M-30 -8q8 -14 15 0M15 -8q8 -14 15 0M-16 13Q0 31 16 13"
      fill="none"
      stroke="#18534c"
      stroke-width="6"
      stroke-linecap="round"
    />
  </g>
  <path
    d="M44 366q67 -86 69 -32t-48 61t65 50M670 239l39 26 9 -47 41 22"
    fill="none"
    stroke="#389482"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="13"
  />
  {@render heart(166, 493, 1.7, -19, '#cf4455')}
  {@render heart(698, 148, 0.84, 25, '#253f41')}
  {#each [[114, 272], [182, 132], [717, 326], [110, 571], [723, 598]] as f, i (i)}
    <path
      transform={'translate(' + f[0] + ' ' + f[1] + ')'}
      fill={i % 2 ? '#e96156' : '#f1a22c'}
      d="M0 -26Q4 -4 23 0Q4 4 0 26Q-4 4 -23 0Q-4 -4 0 -26"
    />
  {/each}
{/if}
<svg
  x="299"
  y={design === 'playful' ? 13 : 43}
  width="202"
  height={design === 'formal' ? 114 : 85}
  viewBox="50 84 180 110"
>
  <image href="/logo.png" width="280" height="280" />
</svg>
