<script lang="ts">
  import type { Snippet } from 'svelte'
  let {
    subject,
    placement,
    children,
    heading = 'Letzte Prüfung',
  }: { subject: string; placement: string; heading?: string; children: Snippet } = $props()
</script>

<section class="final">
  <h2>{heading}</h2>
  <strong>{subject}</strong>
  <p>{placement}</p>
  <p>Vier Sprachfassungen inklusive bestätigter Rückfälle auf Deutsch. Keine Benachrichtigung.</p>
  {@render children()}
</section>

<style>
  .final {
    background: var(--kh-palette-mist);
    border-radius: 18px;
    padding: 18px;
    margin-block: 16px;
  }
  h2 {
    font-size: var(--kh-size-entry);
    margin-top: 0;
  }
  p {
    margin: 0.65em 0;
  }
</style>
