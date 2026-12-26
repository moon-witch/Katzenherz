<script lang="ts">
  import { slide } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import { tabStrip } from '$lib/navigation/tabMotion'
  import Icon from '$lib/Icon.svelte'
  import { giving } from '$lib/giving'
  import { gifts } from '$lib/donations/gifts'
  import { impact } from '$lib/impact'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import { page } from '$app/state'
  let { data, children } = $props()
  let locale = $derived(data.locale)
  let section = $derived(data.path.split('/')[2] ?? '')
  let tabs = $derived(
    locale === 'en'
      ? [giving[locale].overview, 'Sponsorships', 'Messages', 'Account', 'Welcome', 'back!']
      : locale === 'el'
        ? [giving[locale].overview, 'Αναδοχές', 'Μηνύματα', 'Λογαριασμός', 'Καλώς', 'ήρθες!']
        : [
            giving[locale].overview,
            'Patenschaften',
            'Nachrichten',
            'Account',
            'Schön, dass du',
            'da bist!',
          ],
  )
  const paths = ['', '/patenschaften', '/fragen', '/konto']
  const icons = ['home', 'heart', 'chat', 'person'] as const
  let current = $derived(
    !section || section === 'favoriten'
      ? 0
      : ['patenschaften', 'katzen', 'medien'].includes(section)
        ? 1
        : ['fragen', 'nachrichten', 'antwort'].includes(section)
          ? 2
          : 3,
  )
  const tabTitle = $derived.by(() => {
    const t = giving[locale]
    switch (section) {
      case 'favoriten':
        return messages[locale].saved
      case 'benachrichtigungen':
        return t.preferences
      case 'zahlungen':
        return page.params.agreementId ? t.history : t.billing
      case 'wirkung':
        return impact[locale].link
      case 'geschenke':
        return gifts[locale].mine
      case 'medien':
      case 'nachrichten':
        return t.updates
      case 'antwort':
        return questions[locale].answers
      case 'fragen':
      case 'katzen': {
        const cat = page.data.cat as { name: string | null; location: string } | undefined
        return cat
          ? [
              section === 'fragen' ? questions[locale].list : t.updates,
              cat.name ?? messages[locale].colony,
              cat.location,
            ].join(' · ')
          : tabs[current]
      }
      default:
        return tabs[current]
    }
  })
  let name = $derived(typeof page.data.displayName === 'string' ? page.data.displayName : '')
</script>

<svelte:head>
  {#if !page.error}<title>{tabTitle} · KatzenHerz</title>{/if}
</svelte:head>
<div class="member">
  {#if !section}<h1 transition:slide={{ duration: prefersReducedMotion.current ? 0 : 225 }}>
      {name ? (locale === 'el' ? 'Γεια σου,' : locale === 'en' ? 'Hello,' : 'Hallo,') : tabs[4]}
      <em>{name ? name + '!' : tabs[5]}</em>
    </h1>{/if}
  <nav
    aria-label={messages[locale].login}
    data-tabs="line"
    data-sveltekit-keepfocus
    {@attach tabStrip}
  >
    {#each paths as path, i (path)}
      <a
        href={data.prefix + '/mein-bereich' + path}
        aria-current={current === i ? (section === path.slice(1) ? 'page' : 'location') : undefined}
        ><Icon name={icons[i]} size={18} />{tabs[i]}</a
      >
    {/each}
  </nav>
  <div data-tab-content>{@render children()}</div>
</div>

<style>
  h1,
  h1 em {
    font-size: clamp(34px, 4vw, 48px);
  }
  .member {
    max-width: 1180px;
    margin: auto;
    container-type: inline-size;
  }
  .member :global([data-tab-content] > .finance) {
    margin-inline: 0;
  }
  nav {
    display: flex;
    gap: 28px;
    border-bottom: 1px solid var(--kh-palette-sage);
    margin-bottom: 26px;
  }
  a {
    gap: 7px;
    justify-content: center;
    min-height: 48px;
    font-weight: 800;
    border-bottom: 3px solid transparent;
  }
  a[aria-current] {
    color: var(--kh-palette-rose);
    border-color: currentColor;
  }
  @container (max-width:600px) {
    nav {
      justify-content: space-between;
      font-size: 0.875rem;
      gap: 6px;
      margin-bottom: 20px;
    }
    a :global(svg) {
      display: none;
    }
  }
  @container (max-width:21rem) {
    nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
