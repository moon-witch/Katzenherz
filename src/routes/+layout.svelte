<script lang="ts">
  import { turnPage } from '$lib/motion/turnPage'
  import ReviewCorner from '$lib/components/public/ReviewCorner.svelte'
  import { indexPolicy } from '$lib/search'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import '../../docs/design/design-tokens.css'
  import './app.css'
  import '$lib/motion/workflow.css'
  import { smoothImages } from '$lib/motion/images'
  import { revealPage, tabStrip } from '$lib/navigation/tabMotion'
  import { association, languages } from '$lib/association'
  import { lockCapture } from '$lib/offline/drafts'
  import { guard } from '$lib/account/session'
  import { scrollToTop, goToHelp, sectionClick, sectionNavigation } from '$lib/motion/scroll'
  import { sponsorJourney } from '$lib/motion/sponsorJourney'
  import { afterNavigate, onNavigate, disableScrollHandling } from '$app/navigation'
  import { page } from '$app/state'
  import { install } from '$lib/navigation/install'
  import { scrollHeader } from '$lib/navigation/scrollHeader'
  import SiteFooter from '$lib/components/common/SiteFooter.svelte'
  import Icon from '$lib/Icon.svelte'

  import { giving } from '$lib/giving'
  import { locales, messages } from '$lib/i18n'
  let { data, children } = $props()
  let t = $derived(messages[data.locale])
  let copy = $derived(association[data.locale])
  let session: ReturnType<typeof guard> | undefined
  $effect(() => {
    session = guard(data.stamp, install[data.locale].retry, install[data.locale].offline)
    return session.destroy
  })
  // Keep the current document mounted until the protected history entry is verified.
  onNavigate(({ type }) => {
    if (type === 'popstate') return session?.check?.()
  })
  $effect(() => {
    if (!data.editor) void lockCapture().catch(() => undefined)
  })
  let dirty = false
  async function confirmLeave(event: MouseEvent, question: string) {
    const link = event.currentTarget
    if (!(link instanceof HTMLAnchorElement)) return
    event.preventDefault()
    if (
      await confirmAction(
        link,
        question,
        data.locale === 'en' ? 'Continue' : data.locale === 'el' ? 'Συνέχεια' : 'Weiter',
        data.locale,
      )
    )
      location.assign(link.href)
  }
  function leaveEditor(event: MouseEvent) {
    if (data.editor && dirty) void confirmLeave(event, t.discardForm)
  }
  let area = $derived(data.path.split('/')[1] ?? '')
  let corner = $derived(!area && page.data.showReview)
  let office = $derived(data.editor && area === 'admin')
  let mast: HTMLElement
  let resetHeader: ReturnType<typeof scrollHeader>['reset'] | undefined
  let moving = $derived(area !== 'admin')
  $effect(() => {
    if (moving) {
      const header = scrollHeader(mast)
      resetHeader = header.reset
      return () => {
        resetHeader = undefined
        header.destroy()
      }
    }
  })
  let saved = $derived(data.path === '/mein-bereich/favoriten')
  let offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
  let menu: HTMLElement
  let picker = $state<HTMLElement>(null!)
  let anchor = $state<HTMLButtonElement>(null!)
  let languageLabel = $derived(
    data.locale === 'en'
      ? 'Change language'
      : data.locale === 'el'
        ? 'Αλλαγή γλώσσας'
        : 'Sprache ändern',
  )
  let suffix = $derived.by(() => {
    const q = new URLSearchParams(data.search)
    q.delete('card')
    q.delete('catalogue')
    const fragment = /^#[\w-]{1,120}$/.test(page.url.hash) ? page.url.hash : ''
    return (q.size ? '?' + q : '') + fragment
  })
  function languageLink(lang: string) {
    if (data.prefix) return '/' + lang + data.path + suffix
    const [query, fragment] = suffix.split('#')
    const params = new URLSearchParams(query)
    params.set('sprache', lang)
    return (data.path || '/') + '?' + params + (fragment ? '#' + fragment : '')
  }
  let edited = false
  function changePreference(e: MouseEvent) {
    if (edited)
      void confirmLeave(
        e,
        data.locale === 'en'
          ? 'Discard your unsaved changes?'
          : data.locale === 'el'
            ? 'Να απορριφθούν οι μη αποθηκευμένες αλλαγές;'
            : 'Ungespeicherte Eingaben verwerfen?',
      )
  }
  let showTop = $state(false)
  function measureTop() {
    showTop = window.scrollY > window.innerHeight * 1.5
  }
  $effect(measureTop)
  function position() {
    measureTop()
    if (!picker?.matches(':popover-open')) return
    const box = anchor.getBoundingClientRect()
    const bottom = innerWidth <= 1150 ? 90 : 12
    const above = box.top - 10
    const below = innerHeight - bottom - box.bottom - 10
    picker.style.maxHeight = Math.max(60, Math.max(above, below) - 10) + 'px'
    picker.style.left =
      Math.max(10, Math.min(box.left, innerWidth - picker.offsetWidth - 10)) + 'px'
    picker.style.top =
      Math.max(
        10,
        Math.min(
          above >= picker.offsetHeight || above >= below
            ? above - picker.offsetHeight
            : box.bottom + 10,
          innerHeight - bottom - picker.offsetHeight,
        ),
      ) + 'px'
  }
  // Let the router distinguish Back/Forward from hash and focus events.
  let pinnedTab: number | undefined
  onNavigate(({ type, to }) => {
    pinnedTab = undefined
    if (type !== 'link' || !to || !scrollY) return
    const tabs = document.querySelector<HTMLElement>('.member-tabs')
    if (!tabs || !Array.from(tabs.querySelectorAll('a')).some((link) => link.href === to.url.href))
      return
    // Start the next panel directly below the same pinned tab strip.
    pinnedTab = tabs.getBoundingClientRect().top
    disableScrollHandling()
  })
  onNavigate(sectionNavigation)
  onNavigate(sponsorJourney)
  onNavigate(turnPage)
  afterNavigate(({ type, from, to }) => {
    const restored =
      type === 'popstate' ||
      (type === 'enter' &&
        (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
          ?.type === 'back_forward')
    // The flight already reveals the page. A second entrance would offset its landing by 10px.
    if (from && to && !document.querySelector('dialog.sponsor-flight[open], html.turning-page'))
      revealPage(from.url, to.url, restored)
    const member = pinnedTab === undefined ? null : document.querySelector('.member')
    if (member && pinnedTab !== undefined)
      window.scrollTo({
        top: scrollY + member.getBoundingClientRect().top - pinnedTab,
        behavior: 'instant',
      })
    resetHeader?.(restored, undefined, !!member)
    pinnedTab = undefined
    edited = false
    picker?.hidePopover?.()
    dirty = false
    menu?.hidePopover?.()
    document.documentElement.lang = data.locale
    document.documentElement.dataset.hydrated = 'true'
  })

  let primary = $derived(
    area === 'aktionen' || area === 'schenken' || area === 'patenschaft'
      ? 'helfen'
      : area === 'erinnerung'
        ? 'aktuelles'
        : area === 'arbeit'
          ? ''
          : area,
  )
  let appealFooter = $derived(
    [
      '',
      'arbeit',
      'verein',
      'helfen',
      'katzen',
      'aktuelles',
      'erinnerung',
      'installieren',
    ].includes(area),
  )
  let base = $derived(data.prefix)
</script>

<svelte:window
  onclickcapture={sectionClick}
  onoffline={() => (offline = true)}
  ononline={() => (offline = false)}
  onkeydown={(e) => {
    if (e.key === 'Escape' && picker?.matches(':popover-open')) {
      e.preventDefault()
      picker.hidePopover()
      anchor.focus({ preventScroll: true })
    }
  }}
  onresize={position}
  onscroll={position}
  oninput={(e) => {
    dirty = true
    if (e.target instanceof HTMLElement && e.target.closest('form:not(.filters)')) edited = true
  }}
  onpageshow={(e) => {
    if (e.persisted) location.reload()
  }}
/>
<svelte:head>
  {#if data.stage || !indexPolicy(data.path, page.url.searchParams).index || page.status !== 200 || page.data.failed || (page.data.campaign?.slug === 'winter' && !page.data.campaign?.revision)}
    <meta name="robots" content="noindex,nofollow" />
  {:else}<meta name="robots" content="max-image-preview:large" />{/if}
</svelte:head>
<a class="skip" href="#main">{t.skip}</a>
{#if corner}<ReviewCorner locale={data.locale} {base} />{/if}
<header bind:this={mast} class={{ moving, office, corner }}>
  <a class="brand" aria-current={!area ? 'page' : undefined} href={base || '/'}
    ><img width="185" src="/logo.png" alt="KatzenHerz" /></a
  >
  {#if office}
    <strong>Redaktion</strong><span class={['connection', { offline }]}
      >{offline ? 'Offline' : 'Online'}</span
    >
    <a href={base || '/'}>Zur Website</a>
  {:else}
    <nav aria-label="KatzenHerz" data-tabs="site" {@attach tabStrip}>
      <a class="wide home" aria-current={!area ? 'page' : undefined} href={base || '/'}
        >{copy.home}</a
      >
      <a class="cats" aria-current={area === 'katzen' ? 'page' : undefined} href={base + '/katzen'}
        ><Icon name="paw" />{t.cats}</a
      >
      <a
        class="wide"
        aria-current={primary === 'aktuelles' ? 'page' : undefined}
        href={base + '/aktuelles'}>{copy.nav.aktuelles}</a
      >
      <a
        class="wide"
        aria-current={primary === 'helfen' ? 'page' : undefined}
        href={base + '/helfen'}>{copy.nav.helfen}</a
      >
      <a class="wide" aria-current={area === 'verein' ? 'page' : undefined} href={base + '/verein'}
        >{copy.nav.verein}</a
      >
      <a
        class="saved"
        aria-current={saved ? 'page' : undefined}
        href={base + '/mein-bereich/favoriten'}
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z" /></svg
        >{t.saved}</a
      >
      {@render accountLink('wide')}
      <a class="give" onclick={goToHelp} href={base + '/helfen#hilfe'}
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M3 8h18v5H3zM5 13v8h14v-8M12 21V8C1 8 7-3 12 8c5-11 11 0 0 0" /></svg
        >{giving[data.locale].donate}</a
      >
      {@render accountLink('compact')}
    </nav>{/if}
  <button class="toggle" aria-label={copy.menu} popovertarget="menu"
    ><span aria-hidden="true">☰</span></button
  >
  <div id="menu" popover="auto" bind:this={menu}>
    <div class="menu-title">{copy.menu}<Icon name="paw" size={25} /></div>
    <div class="destinations">
      <a aria-current={!area ? 'page' : undefined} href={base || '/'}
        ><Icon name="home" />{copy.home}</a
      >
      {#each ['aktuelles', 'helfen', 'verein', 'kontakt'] as const as key (key)}
        <a aria-current={primary === key ? 'page' : undefined} href={base + '/' + key}
          ><Icon
            name={(
              { aktuelles: 'image', helfen: 'heart', verein: 'person', kontakt: 'mail' } as const
            )[key]}
          />{copy.nav[key]}</a
        >
      {/each}
    </div>
    <div class="menu-tools">
      <a href={base + '/installieren'}><Icon name="settings" />{install[data.locale].link}</a>
      {#if data.stamp && data.path !== '/anmelden'}<a
          onclick={leaveEditor}
          data-sveltekit-reload
          href={base + '/anmelden'}><Icon name="lock" />{t.logout}</a
        >{/if}
    </div>
    <div class="menu-locales" role="group" aria-label={copy.language}>
      <strong>{copy.language}</strong>
      {#each locales as lang (lang)}<a
          {lang}
          data-sveltekit-reload
          hreflang={lang}
          aria-current={lang === data.locale ? 'true' : undefined}
          onclick={changePreference}
          href={languageLink(lang)}
          >{languages[lang]}{#if lang === data.locale}<span aria-hidden="true"> ✓</span>{/if}</a
        >{/each}
    </div>
  </div>
  {#if data.stage && !office}<div class="trial">
      {data.locale === 'en'
        ? 'Preview · Test availability and payments'
        : data.locale === 'el'
          ? 'Προεπισκόπηση · Δοκιμαστική διαθεσιμότητα και πληρωμές'
          : 'Vorschau · Verfügbarkeit und Zahlungen nur zum Test'}
    </div>{/if}
</header>
<button
  type="button"
  class={['to-top', { visible: showTop }]}
  disabled={!showTop}
  aria-label={data.locale === 'en'
    ? 'Back to top'
    : data.locale === 'el'
      ? 'Στην κορυφή'
      : 'Nach oben'}
  onclick={scrollToTop}><Icon name="up" size={19} /></button
>
<main {@attach smoothImages} id="main" class={{ opening: !area }}>{@render children()}</main>
{#if !office}
  <SiteFooter locale={data.locale} donate={appealFooter ? base + '/spenden' : undefined}>
    <div class="currencies" data-sveltekit-preload-data="off" data-sveltekit-reload>
      {#each ['CHF', 'EUR', 'auto'] as unit (unit)}
        <a
          rel="nofollow"
          onclick={changePreference}
          aria-current={(
            unit === 'auto' ? data.automatic : !data.automatic && data.currency === unit
          )
            ? 'true'
            : undefined}
          href={(data.search ? data.search + '&' : '?') + 'waehrung=' + unit}
          >{unit === 'auto' ? (data.automatic ? 'Auto · ' + data.currency : 'Auto') : unit}</a
        >
      {/each}
    </div>
    <button class="toggle" bind:this={anchor} aria-label={languageLabel} popovertarget="languages"
      >{languages[data.locale]} ▴</button
    >
    <div id="languages" popover="auto" bind:this={picker} ontoggle={position}>
      {#each locales as lang (lang)}
        <a
          {lang}
          hreflang={lang}
          data-sveltekit-reload
          onclick={changePreference}
          href={languageLink(lang)}
          aria-current={lang === data.locale ? 'true' : undefined}
          >{languages[lang]}{#if lang === data.locale}<span aria-hidden="true">✓</span>{/if}</a
        >
      {/each}
    </div>
  </SiteFooter>
{/if}

{#snippet accountLink(variant: string)}
  <a
    class={variant}
    data-sveltekit-reload={data.editor ? true : undefined}
    aria-current={area === 'mein-bereich' && !saved ? 'page' : undefined}
    href={base + (data.editor ? '/admin' : data.member ? '/mein-bereich' : '/anmelden')}
    aria-label={data.member || data.editor
      ? t.login +
        ', ' +
        (data.locale === 'en' ? 'signed in' : data.locale === 'el' ? 'σε σύνδεση' : 'angemeldet')
      : undefined}
  >
    <span class={{ signed: data.member || data.editor }} aria-hidden="true"
      ><svg viewBox="0 0 24 24"
        ><circle cx="12" cy="7" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg
      ></span
    >{t.login}</a
  >
{/snippet}

<style>
  header.moving {
    position: sticky;
    top: calc(var(--site-inset) - var(--header-height, 0px));
    z-index: var(--kh-layer-dock);
    background: var(--kh-palette-paper);
    transition: top var(--bar-duration) ease-out;
  }
  header.moving::before {
    content: '';
    position: absolute;
    inset: calc(-1 * env(safe-area-inset-top, 0px)) 0 0;
    background: inherit;
    box-shadow: 0 0 0 100vmax var(--kh-palette-paper);
    clip-path: inset(0 -100vmax);
    z-index: -1;
  }
  .trial {
    text-align: center;
    font-size: var(--kh-size-dock);
    background: var(--kh-palette-cream);
    padding: 2px;
  }
  .connection {
    font-size: var(--kh-size-small);
  }
  .connection:before {
    content: '';
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 6px;
    background: #50865a;
    border-radius: 50%;
  }
  .connection.offline:before {
    background: var(--kh-text-accent);
  }
  @media (max-width: 600px) {
    header.office {
      gap: 10px;
      font-size: var(--kh-size-small);
    }
    .connection {
      display: none;
    }
  }
  :global(body:has(.workspace-open)) .office {
    padding-right: 440px;
  }
  @media (max-width: 999px) {
    :global(body:has(.workspace-open)) .office {
      padding-right: 0;
    }
  }
  header {
    gap: 3%;
  }
  .office {
    gap: 24px;
    border-bottom: 1px solid var(--kh-border-divider);
  }
  .office .brand {
    margin-right: auto;
  }
  .brand {
    position: relative;
    overflow: hidden;
    width: 124px;
    height: 80px;
    flex: none;
  }
  .brand img {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }
  main.opening {
    padding-top: 12px;
  }
  @media (min-width: 1151px) {
    header:not(.office) .toggle,
    .compact,
    .cats :global(svg) {
      display: none;
    }
    header nav a {
      min-width: 44px;
      justify-content: center;
    }
    .saved {
      margin-left: auto;
    }
    header nav {
      justify-content: flex-start;
    }
    .give {
      min-height: 50px;
    }
  }
  @media (max-width: 1150px) {
    .brand {
      width: 100px;
      height: 66px;
    }
    .brand img {
      width: 148px;
    }
    header {
      gap: 4px;
    }
    .office .brand {
      display: none;
    }
    .office .toggle {
      order: -1;
    }
    .office {
      gap: 6px;
      font-size: var(--kh-size-small);
    }
    main.opening {
      padding-top: 2px;
    }
  }
  nav {
    gap: clamp(16px, 2.4vw, 36px);
    font-size: var(--kh-size-label);
  }
  nav a {
    gap: 8px;
    text-align: center;
    line-height: 1.2;
  }
  nav .signed {
    display: grid;
    place-items: center;
    position: relative;
    width: 32px;
    height: 32px;
    background: var(--kh-palette-pine);
    border-radius: 50%;
    color: white;
  }
  nav .signed svg {
    width: 65%;
    height: 65%;
    fill: white;
  }
  nav .signed::after {
    content: '✓';
    position: absolute;
    bottom: -2px;
    right: -4px;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    font: bold var(--kh-size-dock)/15px Nunito;
    text-align: center;
    border-radius: 50%;
    width: 15px;
    border: 1px solid white;
  }
  nav .compact .signed {
    width: 24px;
    height: 24px;
  }
  nav svg {
    width: 21px;
    height: 21px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
    stroke-linecap: round;
    flex: none;
  }
  .give {
    background: var(--kh-palette-rose);
    color: white;
    padding: 10px 24px;
    border-radius: 30px;
  }
  [aria-current]:not(.give, .brand) {
    color: var(--kh-palette-rose);
  }
  @media (min-width: 1151px) {
    nav [aria-current]:not(.give) {
      box-shadow: inset 0 -2px;
    }
  }
  .toggle {
    width: auto;
    background: transparent;
    color: inherit;
    white-space: nowrap;
    padding: 6px;
    min-width: 52px;
  }
  .toggle span {
    font-size: var(--kh-size-heading);
  }
  .currencies {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: var(--kh-size-small);
  }
  .currencies a {
    white-space: nowrap;
    font-weight: 650;
    padding: 10px 8px;
    border-radius: 20px;
    text-decoration: none;
    color: inherit;
    transition: background 0.2s;
  }
  .currencies a:hover,
  .currencies a[aria-current] {
    background: var(--kh-palette-petal);
  }
  .toggle[popovertarget='languages'] {
    min-height: 44px;
  }
  #languages {
    margin: 0;
    inset: auto;
    position: fixed;
    width: min(270px, 92vw);
    padding: 10px;
    border: 1px solid var(--kh-border-control);
    color: inherit;
    background: var(--kh-surface-raised);
    border-radius: 18px;
    box-shadow: var(--kh-shadow-floating);
  }
  #languages a {
    display: flex;
    justify-content: space-between;
    padding: 8px 12px;
    border-radius: 10px;
  }
  #languages a:hover {
    background: var(--kh-surface-private);
  }
  #menu {
    margin: 0;
    inset: calc(72px + env(safe-area-inset-top)) max(4%, env(safe-area-inset-right)) auto auto;
    border: 1px solid var(--kh-palette-cream);
    border-radius: 24px;
    background: var(--kh-palette-paper);
    color: var(--kh-palette-pine);
    padding: 14px;
    width: min(94vw, 372px);
    overscroll-behavior: contain;
    overflow: auto;
    max-height: calc(100dvh - 166px - env(safe-area-inset-bottom) - env(safe-area-inset-top));
    box-shadow: 0 8px 30px #301b1726;
  }
  #menu::backdrop {
    background: rgb(23 53 45 / 0.23);
  }
  .menu-title {
    font:
      var(--kh-size-card) Georgia,
      serif;
    letter-spacing: -0.7px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 12px 12px;
  }
  .menu-title :global(svg),
  .destinations :global(svg) {
    color: var(--kh-palette-rose);
  }
  #menu a {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    min-height: 44px;
    border-radius: 12px;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }
  #menu a[aria-current] {
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    text-decoration: none;
  }
  .menu-tools {
    border-top: 1px solid var(--kh-border-divider);
    margin: 8px 0;
    padding-top: 6px;
    font-size: var(--kh-size-label);
  }
  .menu-locales {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: stretch;
    gap: 4px;
    background: var(--kh-palette-cream);
    border-radius: 16px;
    padding: 10px;
    font-size: var(--kh-size-small);
  }
  .menu-locales strong {
    grid-column: 1/-1;
    padding: 2px 8px 4px;
  }
  #menu .menu-locales a {
    padding: 6px 8px;
    gap: 4px;
    justify-content: space-between;
    background: var(--kh-palette-paper);
  }
  #menu .menu-locales a[aria-current] {
    box-shadow: inset 0 0 0 2px var(--kh-palette-fern);
  }
  #menu .menu-locales a:hover {
    background: var(--kh-palette-mist);
  }

  #menu a:hover,
  .toggle:hover {
    background: var(--kh-palette-cream);
  }
  @media (max-width: 1150px) {
    nav .wide {
      display: none;
    }
  }
  @media (max-width: 1150px) {
    nav {
      gap: 4px;
    }
    nav a {
      gap: 2px;
      min-height: 48px;
      font-size: var(--kh-size-dock);
      flex-direction: column;
      justify-content: center;
      flex: 1;
    }
    [aria-current]:not(.give, .brand),
    .give[aria-current] {
      box-shadow: none;
      color: var(--kh-text-accent);
    }
    .give {
      order: 0;
      padding: 0;
      background: transparent;
      color: inherit;
    }
  }
  @media (min-width: 600px) and (max-width: 1150px) and (max-height: 480px) {
    header nav {
      padding-block: 2px calc(2px + env(safe-area-inset-bottom));
    }
    header nav a {
      flex-direction: row;
      gap: 6px;
      min-height: 44px;
    }
  }
  @media (min-width: 1151px) {
    header nav {
      gap: clamp(10px, 1.6vw, 26px);
    }
  }
  @media (min-width: 1151px) and (max-width: 1280px) {
    header nav {
      gap: 12px;
      font-size: var(--kh-size-label);
    }
    .give {
      padding-inline: 16px;
      white-space: nowrap;
    }
  }
  @media (max-width: 760px) {
    main.opening {
      padding-top: 0;
      width: 92%;
    }
  }
  @media (min-width: 1151px) {
    header .trial {
      position: absolute;
      inset: 68px 15% auto;
      text-align: center;
      background: none;
      font-size: var(--kh-size-dock);
    }
  }
  @media (max-width: 1150px) {
    header .trial {
      position: absolute;
      inset: 4px max(16%, 58px) auto max(28%, 100px);
      display: grid;
      place-items: center;
      min-height: 58px;
      background: none;
      font-size: var(--kh-size-dock);
      line-height: 1.15;
    }
  }

  header.corner .brand {
    margin-left: max(0px, 112px - (100vw - 100%) / 2);
  }
  @media (max-width: 1150px) {
    header.corner .trial {
      left: max(40%, 210px);
    }
  }
  @media (max-width: 540px) {
    header.corner {
      min-height: 88px;
    }
    header.corner .brand {
      margin-left: 84px;
    }
    header.corner:has(.trial) {
      padding-bottom: 24px;
    }
    header.corner .trial {
      inset: auto 0 0 52px;
      min-height: 24px;
    }
  }
</style>
