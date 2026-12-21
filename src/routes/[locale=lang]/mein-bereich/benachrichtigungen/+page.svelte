<script lang="ts">
  import { giving } from '$lib/giving'
  import { locales } from '$lib/i18n'
  import { page } from '$app/state'
  let { data } = $props()
  let t = $derived(giving[data.locale])
  let labels = $derived(
    data.locale === 'en'
      ? ['Personal notes', 'Email language', 'Payment emails stay on.', 'Saved']
      : data.locale === 'el'
        ? [
            'Προσωπικά μηνύματα',
            'Γλώσσα email',
            'Τα μηνύματα πληρωμών παραμένουν ενεργά.',
            'Αποθηκεύτηκε',
          ]
        : [
            'Persönliche Nachrichten',
            'E-Mail-Sprache',
            'Zahlungsinformationen bleiben aktiv.',
            'Gespeichert',
          ],
  )
</script>

<div class="finance">
  <a href={'/' + data.locale + '/mein-bereich'}>← {t.plans}</a>
  <h1>{t.preferences}</h1>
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
    <label
      >{labels[1]}<select name="language" value={data.preferences.locale}
        >{#each locales as locale (locale)}<option>{locale}</option>{/each}</select
      ></label
    >
    <p>{labels[2]}</p>
    <button>{t.save}</button>
    {#if page.url.searchParams.has('saved')}<p role="status">{labels[3]}</p>{/if}
  </form>
</div>
