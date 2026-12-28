<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { disclosure } from '$lib/motion/disclosure'
  import type { Snippet } from 'svelte'
  import { alternatives } from '$lib/profile'
  import { languages } from '$lib/association'
  let { fields }: { fields: Snippet<[(typeof alternatives)[number]]> } = $props()
  const group = $props.id()
</script>

<FormSection title="Übersetzungen"
  ><div class="versions">
    <p>
      Öffne eine Sprache zum Bearbeiten. Fehlt bei der Freigabe eine Übersetzung, erscheint der
      deutsche Text mit Hinweis.
    </p>
    {#each alternatives as lang (lang)}
      <details name={group} {@attach disclosure}>
        <summary>{languages[lang]}</summary>
        <div><div class="translated">{@render fields(lang)}</div></div>
      </details>
    {/each}
  </div></FormSection
>

<style>
  .versions p {
    margin: 0 0 12px;
    color: #496054;
    font-size: var(--kh-size-label);
    line-height: 1.5;
  }
  .translated {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
    padding-block: 12px;
  }
  summary {
    cursor: pointer;
    padding: 10px 0;
    min-height: 44px;
    font-weight: 750;
  }
  details + details {
    margin-top: 6px;
  }
</style>
