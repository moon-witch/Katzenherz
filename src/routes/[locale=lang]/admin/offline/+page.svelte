<script lang="ts">
  import { partSize } from '$lib/offline/transfer'
  import { transfer, progress } from '$lib/offline/sync'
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
  let animal = $state(''),
    replacement = $state(false),
    receipt = $state('')
  let controller = $state.raw<AbortController>()
  let target = $derived(data.animals.find((a) => a.id === animal))
  let percent = $derived(selected ? progress(selected, selected.transfer?.parts ?? []) : 0)
  function pause() {
    controller?.abort()
  }
  async function sync() {
    if (!selected || !scope || busy || !animal || text !== selected.text || replacement) return
    const draft = selected
    busy = true
    receipt = ''
    message = 'Zugang wird geprüft …'
    controller = new AbortController()
    try {
      await verify()
      const answer = await transfer(
        scope,
        draft,
        animal,
        data.stamp,
        controller.signal,
        (parts) => {
          selected = { ...draft, transfer: { animal, parts } }
          message = 'Wird übertragen …'
        },
      )
      await verify()
      if (answer.status === 'ready') {
        await discard(scope.editor, scope.device, draft.id)
        await refresh('')
        message = 'Entwurf gespeichert · Nicht veröffentlicht'
      } else
        message =
          answer.status === 'processing'
            ? 'Video wird geprüft. Status erneut abrufen.'
            : 'Video abgelehnt. Im Entwurf ersetzen.'
      receipt = answer.draft
    } catch (e) {
      message =
        controller.signal.aborted || e instanceof TypeError
          ? 'Unterbrochen'
          : e instanceof Error
            ? e.message
            : 'Übertragung unterbrochen.'
    } finally {
      controller = undefined
      busy = false
    }
  }
  async function refresh(id?: string) {
    if (!scope) return
    await verify()
    ids = await localIds(scope)
    const key = id ?? ids[0]
    const entry = key ? await recover(scope.editor, scope.device, key) : undefined
    if ((await activeScope())?.token !== scope.token) throw Error('Zugang erneut prüfen.')
    selected = entry
    receipt = ''
    replacement = false
    animal = entry?.transfer?.animal ?? ''
    text = entry?.text ?? ''
    message = entry?.transfer
      ? 'Unterbrochen'
      : entry
        ? 'Nur auf diesem Gerät'
        : 'Bereit · Nur auf diesem Gerät'
  }
  async function choose(id: string) {
    if (busy || !scope) return
    if (
      (replacement || text !== (selected?.text ?? '')) &&
      !confirm('Ungespeicherte Eingabe verwerfen?')
    )
      return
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
    if (
      !response.ok ||
      (await response.json()).stamp !== data.stamp ||
      (scope && (scope.editor !== data.owner || (await activeScope())?.token !== scope.token))
    )
      throw Error('Zugang erneut prüfen.')
  }
  onMount(() => {
    if (!data.assistant) return
    void start()
    return pause
  })
  async function start() {
    try {
      await verify()
      if (!navigator.serviceWorker) throw Error('Offline-Start nicht verfügbar.')
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, reject) => setTimeout(reject, 8000)),
      ])
      scope = await enrol(data.owner)
      await refresh()
    } catch {
      message = 'Zugang und Gerätespeicher prüfen.'
    }
  }
  async function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    if (!scope || busy) return
    if (
      selected?.transfer &&
      !confirm('Als neuen Entwurf speichern? Eine bereits übertragene Fassung bleibt bestehen.')
    )
      return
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
      await capture(scope, text, files, id, selected?.id)
      form.reset()
      selected = undefined
      text = ''
      animal = ''
      receipt = ''
      replacement = false
      try {
        ids = await localIds(scope)
        if (navigator.onLine) await refresh(id)
        message = 'Auf diesem Gerät gespeichert'
      } catch {
        message = 'Auf diesem Gerät gespeichert · Zugang erneut prüfen.'
      }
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

<svelte:window onoffline={pause} onpagehide={pause} />
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) pause()
  }}
/>
<svelte:head><title>Offline · KatzenHerz</title></svelte:head>
{#if !data.assistant}<h1>Offline erfassen</h1>
  <p>Gerät und Warteschlange im geschützten Chat öffnen.</p>{:else}
  <div class="offline">
    <h1>Arbeiten ohne <em>Verbindung</em></h1>
    <p>
      {#if selected}{ids.length} ausstehend · Originale bis zur Bestätigung behalten. Browserdaten können
        gelöscht werden.
      {:else}Offline über das App-Symbol öffnen. Browserdaten können gelöscht werden. Originale bis
        zur Bestätigung behalten.{/if}
    </p>
    <section class="paper">
      {#if ids.length}
        <div class="queue">
          <strong
            >{target
              ? (target.name ?? 'Mitfutter-Katze') + ' · ' + target.location
              : 'Nur auf diesem Gerät'} · {selected?.id.slice(-8)}</strong
          >
          {#if ids.length > 1}<select
              disabled={busy}
              aria-label="Lokaler Entwurf"
              value={selected?.id ?? ''}
              onchange={(event) => choose(event.currentTarget.value)}
              ><option value="">Neue Notiz</option>
              {#each ids as id (id)}<option value={id}>Entwurf · {id.slice(-8)}</option
                >{/each}</select
            >{/if}
          {#if selected}
            <small>
              {#each selected.media as m, i (m.file.type)}
                <span
                  >{m.file.type.startsWith('image/') ? 'Foto' : 'Video'} · {(m.file.size / 1048576)
                    .toFixed(1)
                    .replace('.', ',')} MiB
                  {#if selected.transfer}
                    · {selected.transfer.parts[i].length}/{Math.ceil(m.file.size / partSize)}{/if}
                </span>
              {/each}
            </small>
          {/if}
        </div>
      {/if}
      {#if selected}
        <progress aria-label="Upload" max="100" value={percent}></progress>
      {/if}
      <p role="status">{message}{selected?.transfer ? ' · ' + percent + ' %' : ''}</p>
      {#if receipt}<a href={'/' + data.locale + '/admin/entwuerfe/' + receipt}>Entwurf öffnen →</a
        >{/if}
      {#key selected?.id}<form onsubmit={save} autocomplete="off" method="POST">
          <label
            >Notiz<textarea
              rows="3"
              name="note"
              disabled={busy}
              bind:value={text}
              required
              maxlength="8000"
            ></textarea></label
          >
          <label
            >Foto oder Video hinzufügen<input
              name="media"
              disabled={busy}
              onchange={(event) => (replacement = !!event.currentTarget.files?.length)}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
            /></label
          >
          {#if !selected || replacement || text !== selected.text}
            <small
              >Je ein Foto und Video bis 8 MiB. Eine neue Datei ersetzt die bisherige desselben
              Typs.</small
            >
            <button disabled={busy || !scope}>Auf diesem Gerät speichern</button>
          {/if}
        </form>{/key}
      {#if selected}
        {#if !replacement && text === selected.text}
          {#if !selected.transfer}<label
              >Ziel für den privaten Entwurf
              <select bind:value={animal} disabled={busy || !!selected.transfer}>
                <option value="">Katze auswählen</option>
                {#each data.animals as cat (cat.id)}
                  <option value={cat.id}
                    >{cat.name ?? 'Mitfutter-Katze'} · {cat.location} · {cat.id.slice(-8)}</option
                  >
                {/each}
              </select></label
            >
          {/if}
          {#if controller}<button class="send" onclick={pause}>Pausieren</button>
          {:else}<button class="send" disabled={busy || !animal} onclick={sync}
              >{receipt
                ? 'Status prüfen'
                : selected.transfer
                  ? 'Fortsetzen'
                  : 'Verbindung wiederherstellen'}</button
            >{/if}
        {/if}
        <button class="link" disabled={busy} onclick={() => choose('')}>Neue Notiz</button>
        <button class="link" disabled={busy} onclick={remove}>Lokal verwerfen</button>
      {:else if ids.length}
        <button class="link" onclick={() => choose(ids[0])}>Entwurf öffnen</button>
      {/if}
      <button class="link" onclick={checkSpace}>Speicher prüfen</button>
      <a href={'/' + data.locale + '/anmelden'}>Abmelden</a>
    </section>
  </div>
{/if}

<style>
  progress {
    width: 100%;
    accent-color: var(--kh-text-accent);
  }
  select {
    margin-top: 6px;
  }
  form {
    margin-bottom: 18px;
  }
  .queue span {
    display: inline-block;
    margin-right: 8px;
  }
  .send {
    margin-top: 4px;
  }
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
      margin-top: 18px;
    }
  }
</style>
