<script lang="ts">
  import { association } from '$lib/association'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import { getContext } from 'svelte'
  import StoryChanges from '$lib/components/editorial/StoryChanges.svelte'
  const previous = getContext<() => { body?: string } | undefined>('previousCopy')
  import { when } from '$lib/giving'
  import { states } from '$lib/account/noticeStates'
  import Conversation from '$lib/components/account/Conversation.svelte'
  let { data, form } = $props()
  let row = $derived(data.row),
    base = $derived(data.prefix + '/admin/posteingang')
  let busy = $state(false)
</script>

{#if !data.assistant}<h1>
    Frage zu {row.topic ? association['de'].form[row.topic] : row.name} · {row.location}
  </h1>
  <IdHint value={data.thread} label="Gespräch" />
  <p>{row.closed ? 'Abgeschlossen' : 'Privates Gespräch'}</p>
  {#each data.entries as e (e.id)}<p class="paper">
      {e.answer ? 'Redaktion' : row.email} · {e.body}
    </p>{/each}{:else}
  <a href={base}>← Posteingang</a>
  <h1>
    Frage zu <em
      >{row.topic ? association['de'].form[row.topic] : (row.name ?? 'Mitfutter-Katze')}</em
    >
  </h1>
  <p>Nur zwischen {row.email} und dem Team · {row.location} · {row.locale}</p>
  {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
  <Conversation locale={data.locale} cat={row} entries={data.entries} asker={row.email}>
    {#if row.closed}<p role="status">Abgeschlossen</p>
    {:else if data.review && data.draft}
      <form class="paper" method="POST" action="?/send" onsubmit={() => (busy = true)}>
        <h2>Antwort prüfen</h2>
        <strong>Nur an {row.email}</strong>
        <div class="reply" dir="auto">
          <StoryChanges before={previous?.()?.body ?? ''} after={data.draft.body} compact />
        </div>
        <input type="hidden" name="version" value={row.version} />
        <input type="hidden" name="approval" value={data.draft.approval} />
        <label class="choice"
          ><input required type="checkbox" name="confirm" value="send" />Empfänger und Antwort
          geprüft</label
        >
        <button disabled={busy}>Antwort privat senden</button>
        <a href={base + '/' + data.thread}>Bearbeiten</a>
      </form>
    {:else}
      <form method="POST" action="?/review" class="paper">
        <input type="hidden" name="version" value={row.version} />
        <label
          >Deine Antwort<textarea
            rows="4"
            name="message"
            maxlength="4000"
            required
            value={data.draft?.body ?? ''}
          ></textarea></label
        >
        <button>Antwort prüfen</button>
      </form>
    {/if}
    {#snippet aside()}
      {#if !row.closed}
        <form action="?/close" method="POST" class="paper">
          <input type="hidden" name="version" value={row.version} />
          <ConfirmButton
            label="Frage abschließen"
            question="Gespräch schliessen und ungesendete Antwort verwerfen? Danach ist nur Lesen möglich."
            value="close"
          />
        </form>
      {/if}
      {#if data.notices.length}
        <h2>E-Mail-Hinweise</h2>
        {#each data.notices as notice (notice)}<p>
            {when(data.locale, notice.sent)} · {states[notice.state]}
          </p>{/each}
      {/if}
      <small>Geschützter Posteingang · Keine KI-Verarbeitung</small>
    {/snippet}
  </Conversation>
{/if}

<style>
  .choice input[type='checkbox'] {
    flex: 0 0 26px;
    width: 26px;
    height: 26px;
    accent-color: var(--kh-palette-berry);
  }
  .reply {
    white-space: pre-wrap;
  }
  small {
    display: block;
    margin: 1rem 0;
  }
  form a {
    color: var(--kh-palette-rose);
  }
</style>
