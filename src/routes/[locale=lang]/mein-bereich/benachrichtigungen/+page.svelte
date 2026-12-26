<script lang="ts">
  import { documents } from '$lib/account/documents'
  import { giving } from '$lib/giving'
  import { page } from '$app/state'
  import EmailSettings from '$lib/components/account/EmailSettings.svelte'
  let { data, form } = $props()
  let t = $derived(documents[data.locale])
</script>

<div class="finance">
  <a href={data.prefix + '/mein-bereich/konto'}
    >← {data.locale === 'el' ? 'Λογαριασμός' : 'Account'}</a
  >
  <h1>
    {#if data.locale.startsWith('de')}Post per <em>E-Mail</em>{:else}{t.notifications}{/if}
  </h1>
  <form method="POST" class="paper">
    <EmailSettings
      locale={data.locale}
      settings={data.preferences}
      version={data.preferences.version}
    />
    <button>{giving[data.locale].save}</button>
    {#if form?.conflict}<p role="alert">
        {t.conflict}
      </p>{:else if page.url.searchParams.has('saved')}<p role="status">
        {data.locale === 'en' ? 'Saved' : data.locale === 'el' ? 'Αποθηκεύτηκε' : 'Gespeichert'}
      </p>{/if}
  </form>
</div>

<style>
  .finance {
    max-width: 660px;
  }
</style>
