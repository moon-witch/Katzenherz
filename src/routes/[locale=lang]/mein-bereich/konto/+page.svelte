<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { page } from '$app/state'
  import { access } from '$lib/account/access'
  import Recognition from '$lib/components/account/Recognition.svelte'
  import { contributionsCopy } from '$lib/contribution'
  import { priceText } from '$lib/giving'
  import { locales, messages } from '$lib/i18n'
  import { install } from '$lib/navigation/install'
  import { giving } from '$lib/giving'
  import EmailSettings from '$lib/components/account/EmailSettings.svelte'
  import { documents } from '$lib/account/documents'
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
          'Saved',
          'Could not save. Check the name and language and try again.',
        ]
      : locale === 'el'
        ? [
            'Ο λογαριασμός σου',
            'Σύνδεση ως',
            'Εμφανιζόμενο όνομα',
            'Γλώσσα ιστοτόπου',
            'Αποθηκεύτηκε',
            'Η αποθήκευση απέτυχε. Ελέγξτε το όνομα και τη γλώσσα και δοκιμάστε ξανά.',
          ]
        : [
            'Dein Account',
            'Angemeldet als',
            'Anzeigename',
            'Sprache der Website',
            'Gespeichert',
            'Speichern fehlgeschlagen. Name und Sprache prüfen und erneut versuchen.',
          ],
  )
  let d = $derived(documents[locale])
  let changed = $state(false)
  let base = $derived(data.prefix + '/mein-bereich')
</script>

<h1>
  {#if locale.startsWith('de')}Dein <em>Account</em>{:else}{t[0]}{/if}
</h1>
<p class="member-lead">
  {t[1]} <strong>{data.profile.email}</strong> ·
  <a href={base + '/konto/email'}>{access[locale].change}</a>
</p>
{#if data.emailChanged}<p role="status">{access[locale].changed}</p>{/if}
<div class="member-columns">
  <div class="settings">
    <form method="POST" class="paper" oninput={() => (changed = true)}>
      {#if form}<p role="alert">
          {form.conflict ? d.conflict : t[5]}
        </p>{:else if data.saved && !changed}<p role="status">
          <Icon name="check" size={18} />{t[4]}
        </p>{/if}
      <FormSection title={d.profile} open={!!form || page.url.searchParams.get('profile') === '1'}>
        <div class="fields">
          <label
            >{t[2]}<input
              name="displayName"
              autocomplete="nickname"
              value={form?.name ?? data.profile.name}
              required={!!data.profile.name}
              maxlength="60"
            /></label
          >
          <label
            >{t[3]}<select
              name="language"
              value={form?.language ?? data.profile.websiteLocale ?? locale}
            >
              {#each locales as lang (lang)}<option {lang} value={lang}
                  >{{ de: 'Deutsch', 'de-CH': 'Deutsch (Schweiz)', en: 'English', el: 'Ελληνικά' }[
                    lang
                  ]}</option
                >{/each}
            </select></label
          >
        </div>
      </FormSection><FormSection
        title={d.notifications}
        open={!!form || page.url.searchParams.has('notifications')}
      >
        <EmailSettings
          {locale}
          settings={form?.settings ?? data.preferences}
          version={data.preferences.version}
          language="emailLanguage"
        />
      </FormSection><button>{giving[locale].save}</button>
    </form>
    {#if data.credits.length}
      <section class="paper acknowledgement">
        <FormSection title={contributionsCopy[locale].public}>
          <p>{priceText(contributionsCopy[locale].explain, data.credits[0].currency)}</p>
          <table>
            <tbody
              >{#each data.credits as row (row.animal)}
                <Recognition {row} {locale} {base} />
              {/each}</tbody
            >
          </table>
        </FormSection>
      </section>
    {/if}
  </div>
  <aside>
    <a class="member-link" href={data.prefix + '/installieren'}
      ><Icon name="home" />{install[locale].link}<Icon name="arrow" /></a
    >
    <form method="POST" class="logout" action={data.prefix + '/anmelden'}>
      <input type="hidden" name="signout" value="yes" />
      <button name="logout"><Icon name="lock" size={18} />{m.logout}</button>
      <button name="everywhere">{m.everywhere}</button>
    </form>
  </aside>
</div>

<style>
  .settings {
    display: grid;
    gap: 14px;
    min-width: 0;
  }
  .acknowledgement {
    font-size: 1rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  form.paper {
    align-self: start;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .fields {
    display: grid;
    gap: 14px;
    grid-template-columns: repeat(auto-fit, minmax(min(204px, 100%), 1fr));
  }
  .fields label {
    font-size: 1rem;
    font-weight: 750;
  }
  input,
  select {
    margin-top: 5px;
  }
  [role='status'] {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
  }
  aside {
    display: grid;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .logout {
    gap: 0;
    justify-items: start;
    border-top: 1px solid var(--kh-border-divider);
    padding-top: 8px;
  }
  .logout button {
    background: transparent;
    color: var(--kh-text-accent);
    display: flex;
    gap: 8px;
    align-items: center;
    width: fit-content;
    font-size: 1rem;
    text-align: left;
  }
  .logout button:hover {
    background: var(--kh-surface-selected);
  }
  @container (max-width:800px) {
    .member-columns {
      display: flex;
      flex-direction: column;
    }
    aside,
    form.paper {
      width: 100%;
    }
  }
</style>
