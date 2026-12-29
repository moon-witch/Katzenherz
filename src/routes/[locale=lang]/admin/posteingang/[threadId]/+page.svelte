<script lang="ts">
  import { association } from '$lib/association'
  import { deserialize } from '$app/forms'
  let status = $state('')
  function saveDraft(node: HTMLTextAreaElement) {
    let timer: ReturnType<typeof setTimeout>,
      dirty = false,
      submitted = false
    const path = base + '/' + data.thread + '?/note',
      version = row.version
    let saving = Promise.resolve()
    function save() {
      if (!dirty || submitted) return
      dirty = false
      const message = node.value
      saving = saving
        .then(async () => {
          const result = deserialize(
            await (
              await fetch(path, {
                method: 'POST',
                body: new URLSearchParams({ message, version }),
                headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
                keepalive: true,
              })
            ).text(),
          )
          if (node.isConnected && message === node.value)
            status = result.type === 'success' ? 'Entwurf gespeichert' : 'Bitte erneut prüfen'
        })
        .catch(() => {
          if (node.isConnected) status = 'Entwurf nicht gespeichert'
        })
    }
    function change() {
      submitted = false
      dirty = true
      status = ''
      clearTimeout(timer)
      timer = setTimeout(save, 650)
    }
    function submit() {
      submitted = true
      clearTimeout(timer)
    }
    const form = node.form!
    window.addEventListener('pagehide', save)
    node.addEventListener('input', change)
    form.addEventListener('submit', submit)
    return () => {
      clearTimeout(timer)
      save()
      window.removeEventListener('pagehide', save)
      node.removeEventListener('input', change)
      form.removeEventListener('submit', submit)
    }
  }
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import { getContext } from 'svelte'
  import StoryChanges from '$lib/components/editorial/StoryChanges.svelte'
  const active = getContext<() => string | null>('activeKaiTask')
  const previous = getContext<() => { body?: string } | undefined>('previousCopy')
  import { when } from '$lib/giving'
  import { states } from '$lib/account/noticeStates'
  import Conversation from '$lib/components/account/Conversation.svelte'
  let { data, form } = $props()
  let row = $derived(data.row),
    base = $derived(data.prefix + '/admin/posteingang')
  let busy = $state(false)
</script>

{#if !data.assistant && active?.() === '/posteingang/' + data.thread}
  <h1>Privates Gespräch</h1>
  <p>Du bearbeitest diese Nachricht gerade mit Kai.</p>
{:else}
  <a class="back-link" href={base}>Posteingang</a>
  <h1>
    Frage zu <em
      >{row.certificateYear
        ? 'Spendenbescheinigung ' + row.certificateYear
        : row.topic
          ? association['de'].form[row.topic]
          : (row.name ?? 'Mitfutter-Katze')}</em
    >
  </h1>
  {#if row.certificateYear}<p>
      <a
        href={data.prefix +
          '/admin/beitraege/personen?person=' +
          row.asker +
          '#jahr-' +
          row.certificateYear}>Bescheinigungen dieser Person ansehen →</a
      >
    </p>{/if}
  {#if row.donor}<strong>{row.donor}</strong>{/if}
  {#if data.entries.at(-1)?.answer || row.closed}
    {#each (data.queue ?? [])
      .filter((q) => q.path.startsWith('/posteingang/') && !q.path.endsWith(data.thread))
      .slice(0, 1) as next (next.path)}<a class="action" href={data.prefix + '/admin' + next.path}
        >Nächste Nachricht beantworten →</a
      >{/each}
  {/if}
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
            {@attach saveDraft}
            value={data.note ?? data.draft?.body ?? ''}
          ></textarea></label
        >
        <small role="status">{status}</small><button>Antwort prüfen</button>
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
