<script lang="ts">
  import { enhance } from '$app/forms'
  import type { Locale } from '$lib/i18n'
  import { questions } from '$lib/account/questions'
  let {
    thread,
    answer,
    locale,
    disabled = false,
  }: { disabled?: boolean; thread: string; answer: string; locale: Locale } = $props()
  let busy = $state(false),
    stale = $state(false)
  function submit(node: HTMLFormElement) {
    const action = enhance(node, () => {
      busy = true
      return async ({ result, update }) => {
        busy = false
        stale = result.type === 'failure'
        if (!stale) await update({ reset: false })
      }
    })
    return () => action.destroy()
  }
</script>

<form method="POST" {@attach submit}>
  <input type="hidden" name="thread" value={thread} />
  <input type="hidden" name="resolve" value={answer} />
  <button disabled={busy || disabled}
    ><span aria-hidden="true">♡</span>
    {locale === 'en'
      ? 'Thanks, all sorted'
      : locale === 'el'
        ? 'Ευχαριστώ, λύθηκε'
        : 'Danke, erledigt'}</button
  >
  {#if stale}<small role="alert">{questions[locale].stale}</small>{/if}
</form>

<style>
  form {
    display: inline-block;
    margin: 0.35rem 0;
  }
  button {
    color: var(--kh-palette-berry);
    background: var(--kh-palette-mist);
    box-shadow: none;
    border: 0;
    border-radius: 2rem;
    padding: 0.55rem 0.9rem;
    font: inherit;
    font-weight: 600;
    transition: transform 0.18s ease;
  }
  @media (prefers-reduced-motion: no-preference) {
    button:active {
      transform: scale(0.97);
    }
  }
</style>
