<script lang="ts">
  import '$lib/components/account/member.css'
  import '$lib/motion/member.css'
  import '$lib/motion/reveal.css'
  import { reveal } from '$lib/motion/reveal'
  import { tabStrip } from '$lib/navigation/tabMotion'
  import { inbox } from '$lib/account/inbox'
  import Icon from '$lib/Icon.svelte'
  import { giving } from '$lib/giving'
  import { gifts } from '$lib/donations/gifts'
  import { documents } from '$lib/account/documents'
  import { impact } from '$lib/impact'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import { page } from '$app/state'
  let { data, children } = $props()
  let locale = $derived(data.locale)
  let section = $derived(data.path.split('/')[2] ?? '')
  let tabs = $derived(
    locale === 'en'
      ? [giving[locale].overview, 'Sponsorships', 'Messages', 'Account']
      : locale === 'el'
        ? [giving[locale].overview, 'Αναδοχές', 'Μηνύματα', 'Λογαριασμός']
        : [giving[locale].overview, 'Patenschaften', 'Nachrichten', 'Account'],
  )
  const paths = ['', '/patenschaften', '/fragen', '/konto']
  const icons = ['home', 'heart', 'chat', 'person'] as const
  let current = $derived(
    !section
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
      case 'bescheinigungen':
        return documents[locale].title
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
  const appear = reveal('.paper, #updates article, .record')
</script>

<svelte:head>
  {#if !page.error}<title>{tabTitle} · KatzenHerz</title>{/if}
</svelte:head>
<div class="member">
  {#if section !== 'favoriten'}
    <nav
      class="member-tabs"
      aria-label={messages[locale].login}
      data-tabs="pill"
      data-sveltekit-keepfocus
      {@attach tabStrip}
    >
      {#each paths as path, i (path)}
        <a
          href={data.prefix + '/mein-bereich' + path}
          aria-current={current === i
            ? section === path.slice(1)
              ? 'page'
              : 'location'
            : undefined}><Icon name={icons[i]} size={18} />{tabs[i]}</a
        >
      {/each}
    </nav>
  {/if}
  {#if data.paymentIssue}
    <a
      class="reminder"
      href={data.prefix +
        (data.paymentIssue.recurring
          ? '/mein-bereich/zahlungen/' + data.paymentIssue.id
          : '/beitrag/' + data.paymentIssue.id)}
    >
      <Icon name="heart" size={21} /><span>{inbox[locale].failed}</span><strong
        >{inbox[locale].details} →</strong
      >
    </a>
  {/if}
  <div
    data-tab-content
    {@attach (node) => {
      void data.path
      return appear(node)
    }}
  >
    {@render children()}
  </div>
</div>

<style>
  .reminder {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    text-decoration: none;
    gap: 8px 14px;
    padding: 14px 20px;
    margin: 0 auto 24px;
    border-radius: 20px;
    background: var(--kh-surface-private);
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.45;
    text-align: left;
  }
  @container (max-width:680px) {
    .reminder {
      grid-template-columns: auto minmax(0, 1fr);
      padding: 12px 16px;
      gap: 4px 12px;
      font-size: 0.94rem;
    }
    .reminder strong {
      grid-column: 2;
    }
  }
  .reminder strong,
  .reminder :global(svg) {
    color: var(--kh-text-accent);
  }

  nav {
    display: flex;
    width: fit-content;
    max-width: 100%;
    padding: 5px;
    gap: 4px;
    border-radius: 32px;
    background: var(--kh-surface-private);
    margin: 0 auto clamp(26px, 4vw, 46px);
  }
  nav a {
    flex: auto;
    padding: 10px clamp(12px, 2vw, 26px);
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    border-radius: 26px;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1.2;
    text-decoration: none;
  }
  a:hover {
    color: var(--kh-text-accent);
  }
  a[aria-current] {
    background: var(--kh-surface-raised);
    color: var(--kh-text-accent);
    box-shadow: 0 2px 6px #293f3418;
  }
  @container (max-width:680px) {
    nav {
      width: 100%;
      border-radius: 20px;
      gap: 0;
      padding: 4px;
    }
    nav a {
      flex-direction: column;
      gap: 5px;
      padding: 8px 4px;
      font-size: clamp(0.76rem, 3.2cqw, 0.92rem);
      border-radius: 16px;
    }
  }
  @container (max-width:335px) {
    nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    nav a {
      flex-direction: row;
      gap: 5px;
    }
  }
</style>
