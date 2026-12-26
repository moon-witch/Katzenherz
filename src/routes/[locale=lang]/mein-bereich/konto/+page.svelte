<script lang="ts">
  import { locales, messages } from '$lib/i18n'
  import { install } from '$lib/navigation/install'
  import { giving } from '$lib/giving'
  import { page } from '$app/state'
  import { impact } from '$lib/impact'
  import { gifts } from '$lib/donations/gifts'
  import AreaSplit from '$lib/components/common/AreaSplit.svelte'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
  let locale = $derived(data.locale)
  let m = $derived(messages[locale])
  let t = $derived(
    locale === 'en'
      ? [
          'Your account',
          'Signed in as',
          'Display name',
          'Website language',
          'Missing translations are labelled and shown in German.',
          'Quick links',
          'Saved',
          'Could not save. Check the name and language and try again.',
        ]
      : locale === 'el'
        ? [
            'Ο λογαριασμός σου',
            'Σύνδεση ως',
            'Εμφανιζόμενο όνομα',
            'Γλώσσα ιστοτόπου',
            'Αν λείπει η μετάφραση, εμφανίζεται το γερμανικό πρωτότυπο με σχετική ένδειξη.',
            'Γρήγορη πρόσβαση',
            'Αποθηκεύτηκε',
            'Η αποθήκευση απέτυχε. Ελέγξτε το όνομα και τη γλώσσα και δοκιμάστε ξανά.',
          ]
        : [
            'Dein Account',
            'Angemeldet als',
            'Anzeigename',
            'Sprache der Website',
            'Fehlende Übersetzungen zeigen wir als gekennzeichnetes deutsches Original.',
            'Schnellzugriff',
            'Gespeichert',
            'Speichern fehlgeschlagen. Name und Sprache prüfen und erneut versuchen.',
          ],
  )
</script>

{#if !page.url.searchParams.has('profile') && !form && !data.saved}
  <h1>{t[0]}</h1>
  <section class="paper index">
    {#each [['zahlungen', giving[locale].billing], ['wirkung', impact[locale].link], ['geschenke', gifts[locale].mine], ['konto?profile=1', t[2] + ' · ' + t[3]], ['benachrichtigungen', giving[locale].preferences]] as [path, label] (path)}<a
        href={data.prefix + '/mein-bereich/' + path}
        ><Icon name="settings" />{label}<Icon name="arrow" /></a
      >{/each}
    <form method="POST" action={data.prefix + '/anmelden'}>
      <button name="logout">{m.logout}</button>
    </form>
  </section>
{:else}
  <PageIntro {locale} language={locale} fields={[t[0], t[1] + ' ' + data.profile.email]} />
  <AreaSplit>
    <form method="POST" class="paper">
      <label
        >{t[2]}<input
          name="displayName"
          autocomplete="nickname"
          value={form?.name ?? data.profile.name}
          required
          maxlength="60"
        /></label
      >
      <label
        >{t[3]}<select
          name="language"
          value={form?.language ?? data.profile.websiteLocale ?? locale}
          >{#each locales as lang (lang)}<option {lang} value={lang}
              >{{ de: 'Deutsch', 'de-CH': 'Deutsch (Schweiz)', en: 'English', el: 'Ελληνικά' }[
                lang
              ]}</option
            >{/each}</select
        ></label
      >
      <small>{t[4]}</small>
      <button>{m.save} <Icon name="arrow" /></button>
      {#if form}<p role="alert">{t[7]}</p>{:else if data.saved}<p role="status">{t[6]}</p>{/if}
    </form>
    <section class="paper">
      <h2>{t[5]}</h2>
      {#each [['mein-bereich/benachrichtigungen', giving[locale].preferences], ['mein-bereich/favoriten', m.saved], ['installieren', install[locale].link]] as [path, label] (path)}<a
          href={data.prefix + '/' + path}>{label} <Icon name="arrow" /></a
        >{/each}
      <form method="POST" action={data.prefix + '/anmelden'}>
        <button name="logout">{m.logout} <Icon name="arrow" /></button>
      </form>
    </section>
  </AreaSplit>
{/if}

<style>
  .index {
    max-width: 780px;
  }
  .index a {
    display: flex;
    align-items: center;
    width: 100%;
    margin-top: 0;
    min-height: 56px;
    padding: 12px 4px;
    gap: 18px;
    border-bottom: 1px solid var(--kh-palette-sage);
    font-weight: 800;
  }
  .index a :global(svg:last-child) {
    margin-left: auto;
  }

  h2 {
    margin: 0;
  }
  section a,
  section button {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    width: fit-content;
    padding: 0;
    background: none;
    color: var(--kh-text-accent);
    margin-top: 18px;
  }
</style>
