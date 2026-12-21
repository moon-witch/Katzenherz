<script lang="ts">
  import { onMount } from 'svelte'
  import {
    enrol,
    capture,
    localIds,
    recover,
    discard,
    activeScope,
    type LocalDraft,
    type Scope,
  } from '$lib/offline/drafts'
  let { data } = $props()
  let scope = $state<Scope>(),
    ids = $state<string[]>([]),
    selected = $state.raw<LocalDraft>(),
    text = $state(''),
    message = $state('Zugang wird geprüft …'),
    busy = $state(false)
  async function refresh(id?: string) {
    if (!scope) return
    await verify()
    ids = await localIds(scope)
    const key = id ?? ids[0]
    const entry = key ? await recover(scope.editor, scope.device, key) : undefined
    if ((await activeScope())?.token !== scope.token) throw Error('Zugang erneut prüfen.')
    selected = entry
    text = entry?.text ?? ''
    message = entry ? 'Nur auf diesem Gerät' : 'Bereit · Nur auf diesem Gerät'
  }
  async function choose(id: string) {
    if (busy || !scope) return
    if (text !== (selected?.text ?? '') && !confirm('Ungespeicherte Eingabe verwerfen?')) return
    try {
      await refresh(id)
    } catch {
      message = 'Zugang erneut prüfen.'
    }
  }
  async function remove() {
    if (
      !scope ||
      !selected ||
      busy ||
      !confirm('Lokale Arbeit verwerfen? Notiz, Fotos und Videos gehen verloren.')
    )
      return
    try {
      await verify()
      await discard(scope.editor, scope.device, selected.id)
      await refresh()
    } catch {
      message = 'Löschen nicht bestätigt.'
    }
  }
  async function verify() {
    const response = await fetch('/api/session', { cache: 'no-store', redirect: 'error' })
    if (!response.ok || (await response.json()).stamp !== data.stamp)
      throw Error('Zugang erneut prüfen.')
  }
  onMount(() => {
    void start()
  })
  async function start() {
    try {
      await verify()
      if (!navigator.serviceWorker) throw Error('Offline-Start nicht verfügbar.')
      await navigator.serviceWorker.ready
      scope = await enrol(data.owner)
      await refresh()
    } catch {
      message = 'Zugang und Gerätespeicher prüfen.'
    }
  }
  async function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    if (!scope || busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    busy = true
    try {
      await navigator.storage?.persist?.().catch(() => false)
      const files = fields
        .getAll('media')
        .filter((file): file is File => file instanceof File && file.size > 0)
      for (const saved of selected?.media ?? []) {
        const kind = saved.file.type.split('/')[0]
        if (!files.some((file) => file.type.startsWith(kind + '/')))
          files.push(new File([saved.file], kind, { type: saved.file.type }))
      }
      const id = crypto.randomUUID()
      await capture(scope, text, files, id)
      if (selected) await discard(scope.editor, scope.device, selected.id)
      form.reset()
      await refresh(id)
      message = 'Auf diesem Gerät gespeichert'
    } catch (e) {
      message =
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : 'Nicht gespeichert. Gerätespeicher prüfen.'
    } finally {
      busy = false
    }
  }
  async function checkSpace() {
    try {
      const { usage, quota } = await navigator.storage.estimate()
      message = quota
        ? 'Verfügbar · ca. ' + Math.floor((quota - (usage ?? 0)) / 1048576) + ' MiB'
        : 'Speicherplatz unbekannt.'
    } catch {
      message = 'Speicherplatz unbekannt.'
    }
  }
</script>

<svelte:head><title>Offline · KatzenHerz</title></svelte:head>
<div class="offline">
  <h1>Arbeiten ohne <em>Verbindung</em></h1>
  <p>
    Öffne die App bei fehlender Verbindung über das App-Symbol. Behalte die Originale, bis die
    Übertragung bestätigt ist. Browserdaten können gelöscht werden.
  </p>
  <section class="paper">
    {#if ids.length}
      <div class="queue">
        <strong>{ids.length} ausstehend</strong>
        {#if ids.length > 1}<select
            aria-label="Lokaler Entwurf"
            value={selected?.id ?? ''}
            onchange={(event) => choose(event.currentTarget.value)}
            ><option value="">Neue Notiz</option>
            {#each ids as id (id)}<option value={id}>Entwurf · {id.slice(-8)}</option
              >{/each}</select
          >{/if}
        {#if selected}
          <small
            >Entwurf · {selected.id.slice(-8)}
            {#each selected.media as m (m.file.type)}
              · {m.file.type.startsWith('image/') ? 'Foto' : 'Video'} · {(
                m.file.size / 1048576
              ).toFixed(1)} MiB{/each}</small
          >
        {/if}
      </div>
    {/if}
    <p role="status">{message}</p>
    {#key selected?.id}<form onsubmit={save} autocomplete="off" method="POST">
        <label
          >Notiz<textarea rows="3" name="note" bind:value={text} required maxlength="8000"
          ></textarea></label
        >
        <label
          >Foto oder Video hinzufügen<input
            name="media"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
          /></label
        >
        <small>Je ein Foto und Video bis 8 MiB.</small>
        <button disabled={busy || !scope}>Auf diesem Gerät speichern</button>
      </form>{/key}
    {#if selected}
      <button class="link" onclick={() => choose('')}>Neue Notiz</button>
      <button class="link" onclick={remove}>Lokal verwerfen</button>
    {:else if ids.length}
      <button class="link" onclick={() => choose(ids[0])}>Entwurf öffnen</button>
    {/if}
    <button class="link" onclick={checkSpace}>Speicher prüfen</button>
    <a href={'/' + data.locale + '/anmelden'}>Abmelden</a>
  </section>
</div>

<style>
  .queue {
    display: grid;
    gap: 8px;
    padding: 12px 0 18px;
    border-bottom: 1px solid var(--kh-border-divider);
    margin-bottom: 20px;
  }

  .offline {
    max-width: 710px;
  }
  h1 {
    font-size: var(--kh-size-account);
  }
  section {
    padding: 32px;
    margin-top: 30px;
  }
  form {
    gap: 16px;
  }
  textarea,
  input {
    display: block;
    margin-top: 6px;
  }
  button {
    width: auto;
    justify-self: start;
    padding-inline: 22px;
  }
  .link,
  a {
    display: flex;
    align-items: center;
    color: var(--kh-text-accent);
    background: none;
    padding: 0;
    margin-top: 10px;
    font-weight: 750;
  }
  @media (max-width: 760px) {
    h1 {
      font-size: var(--kh-size-page-phone);
    }
    section {
      padding: 18px;
    }
  }
</style>
