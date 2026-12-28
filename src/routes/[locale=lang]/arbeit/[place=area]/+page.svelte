<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { association } from '$lib/association'
  import { journal } from '$lib/homeJournal'
  import { caregiverStories } from '$lib/caregivers'
  import { reveal } from '$lib/motion/reveal'
  import { searchSuffix } from '$lib/navigation/browse'
  import Icon from '$lib/Icon.svelte'
  let { data } = $props()
  const l = $derived(data.locale)
  const copy = $derived(association[l][data.place])
  const crete = $derived(data.place === 'chania')
  const person = $derived(crete ? 'Piroska' : 'Dora')
  const photo = $derived(crete ? '/photos/piroska-tabby.jpg' : '/photos/dora-aizac.webp')
  const alt = $derived(crete ? journal[l].piroska : journal[l].dora)
  const story = $derived(caregiverStories[l][data.place])
  const discover = $derived(
    l === 'en'
      ? 'Meet the cats of ' + data.city
      : l === 'el'
        ? crete
          ? 'Γνώρισε τις γάτες στα Χανιά'
          : 'Γνώρισε τις γάτες στο Περιστέρι'
        : 'Katzen aus ' + data.city + ' entdecken',
  )
  const intro = $derived(
    l === 'en'
      ? crete
        ? 'Every day, Piroska finds time for the street cats of Chania. Alongside her job, she cares for around 200 cats on her adopted island of Crete.'
        : 'Dora rented a flat in Peristeri near Athens and turned it into a home for around 50 cats. For some, it is the first safe place they have known.'
      : l === 'el'
        ? crete
          ? 'Στα Χανιά, η Πιρόσκα βρίσκει κάθε μέρα χρόνο για τις αδέσποτες γάτες. Παράλληλα με τη δουλειά της, φροντίζει περίπου 200 γάτες στην Κρήτη.'
          : 'Στο Περιστέρι η Ντόρα νοίκιασε ένα διαμέρισμα και το έκανε σπίτι για περίπου 50 γάτες. Για κάποιες είναι το πρώτο τους ασφαλές καταφύγιο.'
        : crete
          ? 'Auf Kreta hat Piroska ein Zuhause gefunden. In Chania sorgt sie jeden Tag dafür, dass auch die Katzen, die auf der Strasse leben, jemanden haben, der nach ihnen schaut.'
          : 'In Peristeri bei Athen hat Dora eine Wohnung für rund 50 Katzen gemietet. Manche kommen für ein paar Wochen, andere dürfen bei ihr alt werden.',
  )
</script>

<SearchHead heading={copy[4] + ' · ' + copy[0]} {photo} {alt} body={intro} />
<article {@attach reveal('.chapter,.discover')}>
  <a class="back" href={(data.prefix || '/') + '#arbeit'}>← {association[l].nav.arbeit}</a>
  <div class="portrait">
    <figure>
      <img src={photo} {alt} fetchpriority="high" />
      <figcaption>{person} <Icon name="heart" size={20} /></figcaption>
    </figure>
    <div>
      <span><Icon name="pin" size={18} />{copy[4]}</span>
      <h1>{copy[0]}</h1>
      <p>{intro}</p>
    </div>
  </div>
  <div class="story">
    {#each story as chapter (chapter[0])}
      <section class="chapter">
        <h2>{chapter[0]}</h2>
        {#each chapter.slice(1) as paragraph (paragraph)}<p>{paragraph}</p>{/each}
      </section>
    {/each}
    <div class="discover">
      <a class="action" href={data.prefix + '/katzen' + searchSuffix({ location: data.location })}
        ><Icon name="paw" size={20} />{discover} <Icon name="arrow" size={18} /></a
      >
    </div>
  </div>
</article>

<style>
  article {
    max-width: 1080px;
    margin: auto;
    overflow-wrap: anywhere;
  }
  .back,
  span,
  figcaption {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--kh-text-accent);
    font-weight: 750;
  }
  .back {
    margin: 0 0 16px;
    min-height: 44px;
    padding: 8px 16px;
    border-radius: 999px;
    background: var(--kh-palette-paper);
    border: 1px solid var(--kh-palette-sand);
    transition: background-color 200ms ease;
  }
  .back:is(:hover, :focus-visible) {
    background: var(--kh-palette-cream);
  }
  .portrait {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    gap: 7%;
    align-items: center;
    padding: clamp(28px, 5vw, 68px);
    border-radius: 34px;
    background: var(--kh-palette-cream);
  }
  figure {
    grid-column: 2;
    grid-row: 1;
    margin: 0;
    padding: 10px 10px 4px;
    box-shadow: var(--kh-shadow-print);
    background: white;
    transform: rotate(3deg);
    border-radius: 6px;
    text-align: center;
    position: relative;
  }
  figure:before {
    content: '';
    position: absolute;
    top: -8px;
    left: 34%;
    width: 32%;
    height: 25px;
    transform: rotate(-7deg);
    background: #e8c98bae;
  }
  img {
    display: block;
    width: 100%;
    aspect-ratio: 1.18;
    object-fit: cover;
    object-position: 50% 32%;
    border-radius: 3px;
  }
  figcaption {
    font: 600 1.8rem/1.45 var(--kh-family-hand);
  }
  h1,
  h2 {
    font: 500 clamp(40px, 5vw, 66px)/1.07 var(--kh-family-display);
    letter-spacing: -0.04em;
    text-wrap: balance;
    margin: 14px 0;
  }
  p {
    line-height: 1.72;
    font-size: clamp(1.05rem, 1.35vw, 1.2rem);
    margin: 12px 0 0;
  }
  .story {
    max-width: 65ch;
    margin: auto;
  }
  .chapter {
    margin-top: clamp(36px, 5vw, 66px);
  }
  h2 {
    font-size: clamp(29px, 3vw, 40px);
  }
  .discover {
    margin: 44px auto 24px;
    text-align: center;
  }
  .discover a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: fit-content;
    max-width: 100%;
    padding: 14px 24px;
  }
  @media (max-width: 720px) {
    .portrait {
      grid-template-columns: 1fr;
      gap: 26px;
      padding: 28px 20px;
    }
    figure {
      grid-area: 1/1;
      max-width: 300px;
      justify-self: center;
      width: 92%;
    }
    img {
      aspect-ratio: 1.5;
    }
    .discover a {
      padding: 12px 16px;
    }
  }
</style>
