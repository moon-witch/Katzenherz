<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { socialProfiles } from '$lib/social'
  import type { Snippet } from 'svelte'
  import type { Locale } from '$lib/i18n'
  import { association } from '$lib/association'
  import { install } from '$lib/navigation/install'
  let { locale, donate, children }: { locale: Locale; donate?: string; children: Snippet } =
    $props()
  let text = $derived(
    locale === 'el'
      ? [
          'Είμαστε ένας ελβετικός σύλλογος που βοηθά αδέσποτες γάτες στην Ελλάδα.',
          'Ευχαριστούμε για τη βοήθεια!',
          'Η δωρεά σου καλύπτει τροφή και επισκέψεις στον κτηνίατρο.',
          'Κάνε δωρεά',
        ]
      : locale === 'en'
        ? [
            'We are a Swiss association helping stray cats in Greece.',
            'Thank you for helping!',
            'Your donation helps us pay for food and veterinary care.',
            'Donate now',
          ]
        : [
            'Wir sind ein Schweizer Verein und helfen ' +
              (locale === 'de-CH' ? 'Strassenkatzen' : 'Straßenkatzen') +
              ' in Griechenland.',
            'Danke für deine Hilfe!',
            'Deine Spende hilft uns, Futter und Tierarztbesuche zu bezahlen.',
            'Jetzt spenden',
          ],
  )
</script>

<footer class={{ site: true, compact: !donate }}>
  <div class="wrap">
    <div class="base">
      <div class="identity">
        <img width="118" height="100" alt="" src="/logo.png" />
        <div>
          <h2>KatzenHerz</h2>
          {#if donate}<p>{text[0]}</p>{/if}
        </div>
        <div class="social">
          {#each Object.entries(socialProfiles) as [network, url] (network)}
            <a
              href={url}
              aria-label={network}
              title={network}
              target="_blank"
              rel="me noopener noreferrer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                {#if network === 'Instagram'}
                  <rect
                    x="2"
                    y="2"
                    width="20"
                    height="20"
                    rx="6"
                    stroke="currentColor"
                    stroke-width="2.2"
                  />
                  <circle cx="12" cy="12" r="4.6" stroke="currentColor" stroke-width="2.2" />
                  <circle cx="18" cy="6" r="1.35" fill="currentColor" />
                {:else}
                  <path
                    fill="currentColor"
                    d="M23 12a11 11 0 1 0-12.72 10.86v-7.68H7.49V12h2.79V9.58c0-2.76 1.64-4.28 4.15-4.28 1.21 0 2.46.22 2.46.22v2.7h-1.38c-1.36 0-1.79.85-1.79 1.72V12h3.05l-.49 3.18h-2.56v7.68A11 11 0 0 0 23 12Z"
                  />
                {/if}
              </svg>
              {#if donate}{network}{/if}
            </a>
          {/each}
        </div>
      </div>
      {#if donate}<div class="ask">
          <div>
            <strong>{text[1]}</strong>
            <p>{text[2]}</p>
          </div>
          <a class="action" href={donate}>{text[3]}</a>
        </div>{/if}
    </div>
    <div class="utility">
      <small
        >© KatzenHerz · 2026 - {new Date().getFullYear()} · built by
        <a href="https://www.moonwitch.art" target="_blank" rel="noopener noreferrer">moonwitch</a
        ></small
      >
      <a href={routePrefix() + '/kontakt'}>{association[locale].nav.kontakt}</a>
      <a href={routePrefix() + '/installieren'}>{install[locale].link}</a>
      {@render children()}
    </div>
  </div>
</footer>

<style>
  footer {
    flex: none;
    margin-top: auto;
    background: var(--kh-palette-mist);
    border-top: 1px solid var(--kh-border-divider);
    font-size: var(--kh-size-body);
    line-height: 1.5;
  }
  .wrap {
    width: var(--kh-layout-page);
    margin: auto;
  }
  .base {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 40px;
    padding: 42px 0;
    align-items: center;
  }
  p,
  h2 {
    margin: 0;
  }
  .identity,
  .ask {
    display: flex;
    gap: 24px;
    align-items: center;
  }
  .identity {
    display: grid;
    grid-template-columns: 118px minmax(0, 1fr);
    row-gap: 10px;
  }
  .identity img {
    grid-row: span 2;
  }
  .social {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .social a {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 44px;
    min-width: 44px;
    padding: 0 12px;
    font-weight: 800;
    font-size: var(--kh-size-label);
    line-height: 1.2;
    color: var(--kh-palette-pine);
    background: var(--kh-palette-paper);
    border: 1px solid #c2cbbc;
    border-radius: 30px;
    text-decoration: none;
  }
  .social svg {
    color: var(--kh-palette-berry);
  }
  .social a:hover,
  .social a:focus-visible {
    background: var(--kh-palette-pine);
    color: white;
  }
  .social a:hover svg,
  .social a:focus-visible svg {
    color: inherit;
  }
  .compact .social {
    margin-left: auto;
    flex-wrap: nowrap;
    gap: 4px;
  }
  .compact .social a {
    padding: 0;
  }
  .identity img {
    object-fit: contain;
    transform: scale(1.48);
  }
  .identity h2 {
    font-size: var(--kh-size-card);
    margin-bottom: 8px;
  }
  .identity p {
    max-width: 35ch;
  }
  .ask {
    padding-left: 40px;
    border-left: 1px solid #c2cbbc;
    justify-content: space-between;
  }
  .ask strong {
    font: 650 var(--kh-size-card)/1.05 var(--kh-family-hand);
    display: block;
    margin-bottom: 6px;
    color: var(--kh-palette-berry);
  }
  .ask strong:lang(el) {
    font: 700 var(--kh-size-heading)/1.2 var(--kh-family-body);
  }
  .ask p {
    max-width: 30ch;
  }
  .action {
    width: auto;
    flex: none;
    min-height: 48px;
    padding: 10px 24px;
    font-weight: 800;
    white-space: nowrap;
  }
  .utility {
    border-top: 1px solid #c2cbbc;
    display: flex;
    align-items: center;
    gap: 24px;
    flex-wrap: wrap;
    font-size: var(--kh-size-small);
    padding: 14px 0;
    color: #46564c;
  }
  .utility a {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  small {
    margin-right: auto;
    font-size: inherit;
  }
  .compact .base {
    padding: 10px 0;
    display: block;
  }
  .compact .identity {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 12px;
  }
  .compact img {
    width: 70px;
    height: 58px;
    transform: scale(1.3);
  }
  .compact h2 {
    font-size: var(--kh-size-entry);
    margin: 0;
  }
  @media (max-width: 1150px) {
    footer {
      padding-bottom: var(--kh-layout-dock-clear);
    }
  }
  @media (max-width: 980px) {
    .identity {
      display: flex;
    }
    .identity,
    .ask {
      align-items: flex-start;
      flex-direction: column;
      gap: 14px;
    }
    .identity img {
      width: 84px;
      height: 64px;
      transform: scale(1.34);
    }
    .utility {
      gap: 12px;
    }
  }
  @media (max-width: 680px) {
    .base {
      grid-template-columns: 1fr;
      gap: 26px;
      padding: 28px 0 22px;
    }
    .identity {
      display: grid;
      grid-template-columns: 72px 1fr;
      align-items: center;
    }
    .identity img {
      width: 72px;
    }
    .social {
      grid-column: 1/-1;
    }
    .identity img {
      grid-row: auto;
    }
    .compact .identity {
      gap: 6px;
    }
    .compact .identity img {
      width: 50px;
    }
    .identity h2 {
      font-size: var(--kh-size-entry);
    }
    .ask {
      border: none;
      padding: 0;
    }
    .action {
      width: 100%;
    }
    .utility {
      gap: 0 18px;
      padding: 10px 0;
    }
    small {
      order: 1;
      width: 100%;
    }
  }
  @media (max-width: 360px) {
    .compact h2 {
      font-size: var(--kh-size-heading);
    }
    .social a {
      padding-inline: 9px;
      font-size: var(--kh-size-small);
    }
  }
</style>
