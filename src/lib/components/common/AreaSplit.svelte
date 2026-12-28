<script lang="ts">
  import type { Snippet } from 'svelte'
  let { children }: { children: Snippet } = $props()
</script>

<div class="split">{@render children()}</div>

<style>
  .split {
    gap: 26px;
    margin-top: 24px;
  }
  .split :global(.paper) {
    margin-bottom: 22px;
  }
  .split :global(form.paper small) {
    font-size: var(--kh-size-small);
    text-align: center;
  }
  @media (max-width: 760px) {
    .split {
      gap: 24px;
      margin-top: 18px;
    }
  }
</style>
