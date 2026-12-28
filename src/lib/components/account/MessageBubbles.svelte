<script lang="ts">
  import type { Locale } from '$lib/i18n'
  import { when } from '$lib/giving'
  import { questions, type Message } from '$lib/account/questions'
  let { locale, entries, asker }: { locale: Locale; entries: Message[]; asker?: string } = $props()
</script>

<div class={['bubbles', { editor: !!asker }]}>
  {#each entries as entry (entry.id)}
    <div id={asker ? undefined : 'message-' + entry.id} class={entry.answer ? 'answer' : 'speech'}>
      <strong
        >{entry.answer
          ? asker
            ? 'Redaktion'
            : 'KatzenHerz'
          : (asker ?? questions[locale].you)}</strong
      >
      <p dir="auto">{entry.body}</p>
      <small>{when(locale, entry.sent)}</small>
    </div>
  {/each}
</div>

<style>
  .bubbles :is(.answer, .speech) {
    width: fit-content;
    max-width: 85%;
    overflow-wrap: anywhere;
  }
  .bubbles:not(.editor) .speech,
  .editor .answer {
    margin-left: auto;
    margin-right: 0;
    border-radius: 22px 22px 4px 22px;
  }
  .bubbles:not(.editor) .answer,
  .editor .speech {
    margin-left: 0;
    margin-right: auto;
    border-radius: 22px 22px 22px 4px;
  }
  .bubbles {
    margin: 1rem 0;
    border-bottom: 1px solid var(--kh-border-divider);
  }
  .speech,
  .answer {
    background: var(--kh-palette-cream);
    padding: 16px;
    margin-bottom: 12px;
  }
  .answer {
    background: #edf1e8;
  }
  p {
    white-space: pre-wrap;
    margin: 6px 0;
  }
  small {
    font-size: var(--kh-size-small);
  }
  @media (max-width: 760px) {
    .speech,
    .answer {
      padding: 12px;
    }
  }
</style>
