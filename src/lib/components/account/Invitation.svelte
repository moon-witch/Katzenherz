<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  let {
    image = '/photos/cali.webp',
    alt = 'Cali',
    title,
    text,
    href,
    label,
  }: {
    image?: string
    alt?: string
    title: string
    text: string
    href: string
    label: string
  } = $props()
</script>

<div class="invitation">
  <img src={image} {alt} width="400" height="500" />
  <div>
    <h2>{title}</h2>
    <p>{text}</p>
    <a class="action" {href}>{label} <Icon name="arrow" size={18} /></a>
  </div>
</div>

<style>
  .invitation {
    display: grid;
    grid-template-columns: 37% minmax(0, 1fr);
    align-items: center;
    gap: clamp(20px, 3vw, 40px);
    padding: clamp(20px, 3vw, 38px);
    background: var(--kh-surface-deck);
    border-radius: 26px;
    margin-bottom: 20px;
  }
  img {
    width: 100%;
    height: auto;
    aspect-ratio: 4/5;
    object-fit: cover;
    object-position: 50% 34%;
    border: 7px solid white;
    box-shadow: var(--kh-shadow-print);
    border-radius: 7px;
    transform: rotate(-4deg);
  }
  h2 {
    margin: 0;
  }
  a {
    width: fit-content;
    padding: 12px 20px;
    gap: 8px;
    font-size: var(--kh-size-body);
  }
  @container (max-width:550px) {
    .invitation {
      grid-template-columns: minmax(0, 1fr);
      padding: 24px;
    }
    img {
      width: 92%;
      margin: auto;
      aspect-ratio: 1.75;
      transform: rotate(-2deg);
    }
  }
</style>
