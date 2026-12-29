<script lang="ts">
  import { disclosure } from '$lib/motion/disclosure'
  import Icon from '$lib/Icon.svelte'
  import { documents, certificateHelp } from '$lib/account/documents'
  import { impact } from '$lib/impact'
  let { data } = $props()
  let base = $derived(data.prefix + '/mein-bereich')
  let t = $derived(documents[data.locale])
</script>

<div class="finance archive">
  <a class="back-link" href={base + '/zahlungen'}>{impact[data.locale].link}</a>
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
            {#if !item.current && !item.thread}<br /><a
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
        {#if item.thread}<a href={base + '/fragen/kontakt/' + item.thread}>{t.open} →</a>{/if}
      </div>
    {/each}
    {#each data.missing as q (q.id)}
      <div class="year">
        <strong>{q.year}</strong><a href={base + '/fragen/kontakt/' + q.id}>{t.open} →</a>
      </div>
    {/each}
    {#if !data.years.length && !data.missing.length}<p>{t.empty}</p>{/if}
  </div>
  <div class="links">
    <details {@attach disclosure}>
      <summary>{t.missing}</summary>
      <form method="get" action={base + '/fragen'}>
        <input type="hidden" name="compose" value="team" />
        <label
          >{t.year}<input
            type="number"
            inputmode="numeric"
            name="year"
            required
            min="1900"
            max={data.currentYear - 1}
          /></label
        >
        <button>{t.next}<Icon name="arrow" size={16} /></button>
      </form>
    </details>
  </div>
</div>

<style>
  form {
    display: flex;
    align-items: end;
    gap: 0.65rem;
    flex-wrap: wrap;
    background: var(--kh-palette-mist);
    border-radius: 1rem;
    padding: 1rem;
    margin-top: 0.5rem;
  }
  summary {
    cursor: pointer;
    color: var(--kh-text-accent);
    font-weight: 700;
  }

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
