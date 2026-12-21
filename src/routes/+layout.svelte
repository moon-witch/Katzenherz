<script lang="ts">
  import '../../docs/design/design-tokens.css'
  import './app.css'
  import { giving } from '$lib/giving'
  import { locales, messages } from '$lib/i18n'
  let { data, children } = $props()
  let t = $derived(messages[data.locale])
  let base = $derived('/' + data.locale)
</script>

<svelte:window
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
  <nav>
    {#if data.editor}<a href={base + '/admin'}>Redaktion</a>{/if}
    <a href={base + '/katzen'}>{t.cats}</a>
    <a href={base + '/mein-bereich/favoriten'}>♡ {t.saved}</a>
    {#if !data.editor}<a href={base + '/spenden'}>{giving[data.locale].donate}</a>{/if}
    <a href={base + (data.member ? '/mein-bereich' : '/anmelden')}>{t.login}</a>
  </nav>
  <details>
    <summary>{data.locale}</summary>
    <a href={base + '/aktuelles'}
      >{data.locale === 'en'
        ? 'In memory'
        : data.locale === 'el'
          ? 'Στη μνήμη'
          : 'In Erinnerung'}</a
    >
    {#if data.member}<a href={base + '/anmelden'}>{t.logout}</a
      >{/if}{#each locales as lang (lang)}<a href={'/' + lang + data.path}>{lang}</a>{/each}
  </details>
</header>
<main id="main">{@render children()}</main>
