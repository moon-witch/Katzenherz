<script lang="ts">
  import Icon from '$lib/Icon.svelte'
  import { documents, certificateHelp } from '$lib/account/documents'
  import { impact } from '$lib/impact'
  let { data } = $props()
  let t = $derived(documents[data.locale])
</script>

<div class="finance archive">
  <a class="back-link" href={data.prefix + '/mein-bereich/konto'}
    >{data.locale === 'el' ? 'Λογαριασμός' : 'Account'}</a
  >
  <h1>
    {#if data.locale.startsWith('de')}Spenden&shy;bescheinigungen{:else}{t.title}{/if}
  </h1>
  <p class="member-lead">{t.hint}</p>
  <div class="paper">
    {#each data.years as item (item.year)}
      <div class="year">
        <strong>{item.year}</strong>
        {#if item.available}
          {#if item.corrected}<small>{t.corrected}</small>{/if}
          <a
            class="action"
            download
            href={'/api/bescheinigungen/' + item.year}
            aria-label={t.download + ' ' + item.year}><Icon name="save" size={18} />{t.download}</a
          >
        {:else if !item.upload}<span
            >{item.current ? t.current : t.pending}
            {#if !item.current}<br /><a
                href={data.prefix + '/mein-bereich/fragen?compose=team&year=' + item.year}
                >{certificateHelp(data.locale, item.year).ask} →</a
              >{/if}</span
          >{/if}
        {#if item.upload}
          <a
            class="action"
            download
            href={'/api/bescheinigungen/' + item.year + '?upload=' + item.upload}
            aria-label={(item.available ? t.additional : t.download) + ' ' + item.year}
            ><Icon name="save" size={18} />{item.available ? t.additional : t.download}</a
          >
        {/if}
      </div>
    {:else}<p>{t.empty}</p>{/each}
  </div>
  <div class="links">
    <a href={data.prefix + '/mein-bereich/zahlungen?period=all'}>{impact[data.locale].link}</a>
    <a href={data.prefix + '/mein-bereich/fragen?compose=team'}
      >{t.missing}<Icon name="arrow" size={16} /></a
    >
  </div>
</div>

<style>
  h1 {
    hyphens: manual;
  }
  .year,
  .links {
    display: flex;
    align-items: center;
    gap: 8px 18px;
    flex-wrap: wrap;
    justify-content: space-between;
    font-size: var(--kh-size-body);
  }
  .year {
    padding: 15px 0;
  }
  .year + .year {
    border-top: 1px solid var(--kh-border-divider);
  }
  .links {
    margin-top: 14px;
  }
  a {
    gap: 8px;
  }
  strong {
    font: 400 var(--kh-size-card) var(--kh-family-display);
  }
  .action {
    width: fit-content;
    padding-inline: 18px;
  }
</style>
