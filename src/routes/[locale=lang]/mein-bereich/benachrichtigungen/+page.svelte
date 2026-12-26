<script lang="ts">
  import { questions } from '$lib/account/questions'
  import { giving } from '$lib/giving'
  import { locales } from '$lib/i18n'
  import { page } from '$app/state'
  let { data } = $props()
  let t = $derived(giving[data.locale])
  let labels = $derived(
    data.locale === 'en'
      ? [
          'Personal notes',
          'Email language',
          'These settings only affect email notifications. You can still read your messages here. We’ll always email you about payments.',
          'Saved',
        ]
      : data.locale === 'el'
        ? [
            'Προσωπικά μηνύματα',
            'Γλώσσα email',
            'Οι ρυθμίσεις αφορούν μόνο τα email. Μπορείς πάντα να διαβάζεις τα μηνύματα εδώ. Θα συνεχίσεις να λαμβάνεις email για τις πληρωμές.',
            'Αποθηκεύτηκε',
          ]
        : [
            'Persönliche Nachrichten',
            'E-Mail-Sprache',
            'Hier wählst du, wann du eine E-Mail bekommst. Deine Nachrichten kannst du weiterhin im Mitgliederbereich lesen. E-Mails zu Zahlungen erhältst du immer.',
            'Gespeichert',
          ],
  )
</script>

<div class="finance">
  <a href={data.prefix + '/mein-bereich'}>← {t.overview}</a>
  <h1>
    {#if data.locale.startsWith('de')}Post per <em>E-Mail</em>{:else}{t.preferences}{/if}
  </h1>
  <form method="POST" class="paper">
    <label class="choice"
      ><input type="checkbox" name="shared" checked={data.preferences.shared} />{t.updates}</label
    >
    <label class="choice"
      ><input
        type="checkbox"
        name="personal"
        checked={data.preferences.personal}
      />{labels[0]}</label
    >
    <label class="choice"
      ><input type="checkbox" name="answers" checked={data.preferences.answers} />{questions[
        data.locale
      ].answers}</label
    >
    <label
      >{labels[1]}<select name="language" value={data.preferences.locale}
        >{#each locales as locale (locale)}<option value={locale} lang={locale}
            >{{ de: 'Deutsch', 'de-CH': 'Deutsch (Schweiz)', en: 'English', el: 'Ελληνικά' }[
              locale
            ]}</option
          >{/each}</select
      ></label
    >
    <p>{labels[2]}</p>
    <button>{t.save}</button>
    {#if page.url.searchParams.has('saved')}<p role="status">{labels[3]}</p>{/if}
  </form>
</div>

<style>
  form.paper {
    max-width: 710px;
    margin-top: 32px;
  }
  .choice,
  .choice:has(input:checked) {
    min-height: 44px;
    background: transparent;
    margin: 0;
    padding: 0;
    border: none;
  }
  form {
    max-width: 700px;
  }
  button {
    width: 100%;
  }
  select {
    width: 100%;
  }
</style>
