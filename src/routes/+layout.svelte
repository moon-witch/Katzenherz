<script lang="ts">
  import '../../docs/design/design-tokens.css'
  import './app.css'
  import { association, languages, sections } from '$lib/association'
  import { guard } from '$lib/session'
  import { afterNavigate, beforeNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { install } from '$lib/install'
  import { giving } from '$lib/giving'
  import { locales, messages } from '$lib/i18n'
  let { data, children } = $props()
  let t = $derived(messages[data.locale])
  let copy = $derived(association[data.locale])
  $effect(() => guard(data.stamp, install[data.locale].retry, install[data.locale].offline))
  let dirty = false
  function leaveEditor(event: MouseEvent) {
    if (data.editor && dirty && !confirm(t.discardForm)) event.preventDefault()
  }
  let menu: HTMLElement
  // Let the router distinguish Back/Forward from hash and focus events.
  beforeNavigate(({ type }) => {
    if (type === 'popstate' && data.stamp)
      document.documentElement.classList.add('session-traversal')
  })
  afterNavigate(({ type }) => {
    if (type === 'popstate' && document.documentElement.classList.contains('session-traversal')) {
      location.reload()
      return
    }
    dirty = false
    menu?.hidePopover?.()
    document.documentElement.lang = data.locale
  })
  let base = $derived('/' + data.locale)
</script>

<svelte:window
  oninput={() => (dirty = true)}
  onpageshow={(e) => {
    if (e.persisted) location.reload()
  }}
/>
<svelte:head>
  <title>KatzenHerz</title>
  <link rel="canonical" href={data.origin + base + data.path} />
  {#each locales as lang (lang)}<link
      rel="alternate"
      hreflang={lang}
      href={data.origin + '/' + lang + data.path}
    />{/each}
</svelte:head>
<a class="skip" href="#main">{t.skip}</a>
<header>
  <a href={base}><img width="112" src="/logo.png" alt="KatzenHerz" /></a>
  <nav aria-label="KatzenHerz">
    {#if data.chat && !data.path.startsWith('/admin')}<a data-sveltekit-reload href={data.chat}
        >{install[data.locale].chat}</a
      >
    {:else if data.editor}<a href={base + '/admin'}>Redaktion</a>{/if}
    <a href={base + '/katzen'}
      ><svg viewBox="0 0 24 24" aria-hidden="true"
        ><path d="M4 13V4l5 4h6l5-4v9a8 7 0 0 1-16 0M9 13h.1M15 13h.1M11 16h2" /></svg
      >{t.cats}</a
    >
    {#each sections as key (key)}<a
        class="wide"
        aria-current={data.path.split('/')[1] === key ? 'page' : undefined}
        href={base + '/' + key}>{copy.nav[key]}</a
      >{/each}
    <a href={base + '/mein-bereich/favoriten'}
      ><svg viewBox="0 0 24 24" aria-hidden="true"
        ><path d="M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z" /></svg
      >{t.saved}</a
    >
    {#if !data.editor}<a class="give" href={base + '/spenden'}
        ><svg viewBox="0 0 24 24" aria-hidden="true"
          ><path d="M3 8h18v5H3zM5 13v8h14v-8M12 21V8C1 8 7-3 12 8c5-11 11 0 0 0" /></svg
        >{giving[data.locale].donate}</a
      >{/if}
    <a href={base + (data.member ? '/mein-bereich' : '/anmelden')}
      ><svg viewBox="0 0 24 24" aria-hidden="true"
        ><circle cx="12" cy="7" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg
      >{t.login}</a
    >
  </nav>
  <button class="toggle" aria-label={copy.menu} popovertarget="menu"
    ><span aria-hidden="true">☰</span> {data.locale}</button
  >
  <div id="menu" popover="auto" bind:this={menu}>
    <a href={base}>{copy.home}</a>
    {#each sections as key (key)}<a href={base + '/' + key}>{copy.nav[key]}</a>{/each}
    <a href={base + '/installieren'}>{install[data.locale].link}</a>
    {#if data.editor}<a data-sveltekit-reload href={base + '/admin'}>Redaktion</a>{/if}
    {#if data.stamp && data.path !== '/anmelden'}<a
        onclick={leaveEditor}
        data-sveltekit-reload
        href={base + '/anmelden'}>{t.logout}</a
      >{/if}
    <strong>{copy.language}</strong>
    {#each locales as lang (lang)}<a
        {lang}
        data-sveltekit-reload
        hreflang={lang}
        aria-current={lang === data.locale ? 'true' : undefined}
        href={'/' + lang + data.path + data.search + page.url.hash}>{languages[lang]}</a
      >{/each}
  </div>
</header>
<main id="main">{@render children()}</main>

<style>
  header {
    gap: 1rem;
  }
  nav {
    gap: clamp(10px, 1.3vw, 24px);
    font-size: 0.92rem;
  }
  nav a {
    gap: 5px;
    text-align: center;
    line-height: 1.2;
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
    order: 1;
    background: var(--kh-palette-rose);
    color: white;
    padding: 0 18px;
    border-radius: 30px;
  }
  [aria-current] {
    color: var(--kh-palette-rose);
    text-decoration: underline;
    text-underline-offset: 5px;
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
    font-size: 1.35rem;
  }
  #menu {
    margin: 0;
    inset: calc(72px + env(safe-area-inset-top)) max(4%, env(safe-area-inset-right)) auto auto;
    border: 1px solid var(--kh-palette-cream);
    border-radius: 18px;
    background: white;
    color: inherit;
    padding: 12px;
    width: min(92vw, 320px);
    max-height: calc(100dvh - 166px - env(safe-area-inset-bottom) - env(safe-area-inset-top));
    box-shadow: 0 8px 30px #301b1726;
  }
  #menu a,
  #menu strong {
    display: flex;
    padding: 7px 12px;
  }
  #menu strong {
    border-top: 1px solid var(--kh-palette-cream);
  }
  #menu a:hover,
  .toggle:hover {
    background: var(--kh-palette-cream);
  }
  @media (max-width: 1279px) {
    nav .wide {
      display: none;
    }
  }
  @media (max-width: 1020px) {
    nav {
      gap: 4px;
    }
    nav a {
      flex-direction: column;
      justify-content: center;
      flex: 1;
    }
    .give {
      order: 0;
      padding: 0;
      background: transparent;
      color: inherit;
    }
  }
</style>
