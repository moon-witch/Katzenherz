<script lang="ts">
  import { setContext } from 'svelte'
  import { placeName } from '$lib/places'
  import '$lib/components/account/member.css'
  import '$lib/motion/member.css'
  import '$lib/motion/reveal.css'
  import { reveal } from '$lib/motion/reveal'
  import { tabStrip } from '$lib/navigation/tabMotion'
  import { inbox } from '$lib/account/inbox'
  import Icon from '$lib/Icon.svelte'
  import { giving } from '$lib/giving'
  import { documents } from '$lib/account/documents'
  import { questions } from '$lib/account/questions'
  import { messages } from '$lib/i18n'
  import { page } from '$app/state'
  let { data, children } = $props()
  // Read receipts must not invalidate an in-flight timeline navigation.
  let pending = $derived(data.unreadUpdates)
  let newCats = $derived(new Set(pending.map((item) => item.animal)).size)
  setContext('postSeen', (id: string) => {
    pending = pending.filter((item) => item.post !== id)
  })
  let locale = $derived(data.locale)
  let section = $derived(data.path.split('/')[2] ?? '')
  let tabs = $derived(
    locale === 'en'
      ? [giving[locale].overview, 'Sponsorships', giving[locale].billing, 'Account', 'Messages']
      : locale === 'el'
        ? [giving[locale].overview, 'Αναδοχές', giving[locale].billing, 'Λογαριασμός', 'Μηνύματα']
        : [
            giving[locale].overview,
            'Patenschaften',
            giving[locale].billing,
            'Account',
            'Nachrichten',
          ],
  )
  const paths = ['', '/patenschaften', '/zahlungen', '/konto', '/fragen']
  const icons = ['home', 'heart', 'bowl', 'person', 'mail'] as const
  let current = $derived(
    !section
      ? 0
      : ['patenschaften', 'katzen', 'medien', 'nachrichten'].includes(section)
        ? 1
        : ['fragen', 'antwort'].includes(section)
          ? 4
          : ['zahlungen', 'bescheinigungen'].includes(section)
            ? 2
            : 3,
  )
  const tabTitle = $derived.by(() => {
    const t = giving[locale]
    switch (section) {
      case 'favoriten':
        return messages[locale].saved
      case 'zahlungen':
        return page.params.agreementId ? t.history : t.billing
      case 'bescheinigungen':
        return documents[locale].title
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
              placeName(cat.location, locale),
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
          aria-label={tabs[i] +
            (i === 1 && newCats ? ' (' + newCats + ')' : '') +
            (i === 4 && data.unread ? ' (' + data.unread + ')' : '')}
          href={data.prefix + '/mein-bereich' + path}
          aria-current={current === i
            ? section === path.slice(1)
              ? 'page'
              : 'location'
            : undefined}
          ><Icon name={icons[i]} size={19} />{#if i === 4}{#if data.unread}<b>{data.unread}</b
              >{/if}{:else}<span>{tabs[i]}</span>{#if i === 1 && newCats}<b>{newCats}</b
              >{/if}{/if}</a
        >
      {/each}
    </nav>
  {/if}
  {#if data.paymentIssue && page.params.agreementId !== data.paymentIssue.id}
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
    font-size: var(--kh-size-body);
    font-weight: 500;
    line-height: 1.45;
    text-align: left;
  }
  @container (max-width:680px) {
    .reminder {
      grid-template-columns: auto minmax(0, 1fr);
      padding: 12px 16px;
      gap: 4px 12px;
      font-size: var(--kh-size-label);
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
    padding: 10px clamp(8px, 1.4vw, 22px);
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    border-radius: 26px;
    font-size: var(--kh-size-body);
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
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr)) 44px;
      width: 100%;
      border-radius: 20px;
      gap: 0;
      padding: 4px;
    }
    nav a {
      flex-direction: column;
      gap: 5px;
      padding: 8px 4px;
      font-size: clamp(var(--kh-size-dock), 3.2cqw, var(--kh-size-label));
      border-radius: 16px;
    }
  }

  nav a {
    position: relative;
    min-width: 44px;
    min-height: 44px;
  }
  nav b {
    position: absolute;
    top: -3px;
    right: 0;
    padding: 2px 6px;
    font-size: var(--kh-size-dock);
    color: white;
    background: var(--kh-text-accent);
    border-radius: 24px;
  }
  @container (max-width:860px) {
    nav a {
      flex-direction: column;
      font-size: var(--kh-size-small);
    }
  }
  @container (max-width:530px) {
    nav a {
      font-size: var(--kh-size-dock);
      padding-inline: 1px;
    }

    nav span {
      overflow-wrap: anywhere;
    }
    nav a:nth-child(2) span,
    nav a:nth-child(3) span {
      font-size: 0;
    }
    nav a:nth-child(2) span:after {
      content: 'Paten';
      font-size: var(--kh-size-dock);
    }
    nav a:nth-child(3) span:after {
      content: 'Spenden';
      font-size: var(--kh-size-dock);
    }
    nav a:nth-child(2):lang(en) span:after {
      content: 'Sponsors';
    }
    nav a:nth-child(3):lang(en) span:after {
      content: 'Giving';
    }
    nav a:nth-child(2):lang(el) span:after {
      content: 'Αναδοχές';
    }
    nav a:nth-child(3):lang(el) span:after {
      content: 'Δωρεές';
    }
  }
  @container (max-width:335px) {
    nav {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
    nav span {
      display: none;
    }
  }
</style>
