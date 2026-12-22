<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { Locale } from './i18n'
  import { association } from './association'
  import { install } from './install'
  let { locale, donate, children }: { locale: Locale; donate?: string; children: Snippet } =
    $props()
  let text = $derived(
    locale === 'el'
      ? [
          'Είμαστε ένας ελβετικός σύλλογος που βοηθά αδέσποτες γάτες στην Ελλάδα.',
          'Ευχαριστούμε για τη βοήθεια!',
          'Η δωρεά σου καλύπτει τροφή και επισκέψεις στον κτηνίατρο.',
          'Κάνε δωρεά',
          'Επανασχεδιασμός ιστοσελίδας 2026',
        ]
      : locale === 'en'
        ? [
            'We are a Swiss association helping stray cats in Greece.',
            'Thank you for helping!',
            'Your donation helps us pay for food and veterinary care.',
            'Donate now',
            'Website redesigned in 2026',
          ]
        : [
            'Wir sind ein Schweizer Verein und helfen ' +
              (locale === 'de-CH' ? 'Strassenkatzen' : 'Straßenkatzen') +
              ' in Griechenland.',
            'Danke für deine Hilfe!',
            'Deine Spende hilft uns, Futter und Tierarztbesuche zu bezahlen.',
            'Jetzt spenden',
            'Website neu gestaltet 2026',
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
      <small>© KatzenHerz · {text[4]}</small>
      <a href={'/' + locale + '/kontakt'}>{association[locale].nav.kontakt}</a>
      <a href={'/' + locale + '/installieren'}>{install[locale].link}</a>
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
    font-size: 16px;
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
  .identity img {
    object-fit: contain;
    transform: scale(1.48);
  }
  .identity h2 {
    font-size: 29px;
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
    font: 650 32px/1.05 var(--kh-family-hand);
    display: block;
    margin-bottom: 6px;
    color: var(--kh-palette-berry);
  }
  .ask strong:lang(el) {
    font: 700 22px/1.2 var(--kh-family-body);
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
    font-size: 14px;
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
    font-size: 23px;
    margin: 0;
  }
  @media (max-width: 1150px) {
    footer {
      padding-bottom: var(--kh-layout-dock-clear);
    }
  }
  @media (max-width: 980px) {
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
    .identity h2 {
      font-size: 24px;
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
</style>
