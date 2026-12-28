<script lang="ts">
  import CatLookup from '$lib/components/kai/CatLookup.svelte'
  import IdHint from '$lib/components/common/IdHint.svelte'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import { partSize } from '$lib/offline/transfer'
  import { transfer, progress } from '$lib/offline/sync'
  import { getContext, onMount } from 'svelte'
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
  const step = getContext<(title: string, text: string) => void>('workflowStep')
  const openUploads = getContext<() => void>('openOfflineUploads')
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
        step?.('Übertragung abgeschlossen', 'Der private Entwurf ist bereit zur Prüfung.')
        message =
          'Entwurf gespeichert · Nicht veröffentlicht. Öffne den Entwurf zur Prüfung und Freigabe.'
      } else
        message =
          answer.status === 'processing'
            ? 'Video wird geprüft. Status erneut abrufen.'
            : 'Video abgelehnt. Im Entwurf ersetzen.'
      receipt = answer.draft
    } catch (e) {
      message =
        controller.signal.aborted || e instanceof TypeError
          ? 'Unterbrochen · Sobald du online bist, kannst du fortsetzen.'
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
      ? 'Unterbrochen · Sobald du online bist, kannst du fortsetzen.'
      : entry
        ? 'Lokal gespeichert. Wähle die Katze für das Paten-Update.'
        : 'Bereit · Neue Notizen werden nur auf diesem Gerät gespeichert.'
  }
  async function choose(id: string, anchor: HTMLElement) {
    if (busy || !scope) return
    if (
      (replacement || text !== (selected?.text ?? '')) &&
      !(await confirmAction(anchor, 'Ungespeicherte Eingabe verwerfen?'))
    ) {
      if (anchor instanceof HTMLSelectElement) anchor.value = selected?.id ?? ''
      return
    }
    try {
      await refresh(id)
    } catch {
      message = 'Zugang erneut prüfen.'
    }
  }
  async function remove(anchor: HTMLElement) {
    if (
      !scope ||
      !selected ||
      busy ||
      !(await confirmAction(
        anchor,
        'Lokale Arbeit verwerfen? Notiz, Fotos und Videos gehen verloren.',
      ))
    )
      return
    try {
      await verify()
      await discard(scope.editor, scope.device, selected.id)
      step?.('Notiz verworfen', 'Die lokale Kopie wurde gelöscht.')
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
      message =
        'Öffne Offline-Uploads mit Internetverbindung erneut. Prüfe bei Bedarf deine Anmeldung und den Gerätespeicher.'
    }
  }
  async function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    if (!scope || busy) return
    const form = event.currentTarget
    if (
      selected?.transfer &&
      !(await confirmAction(
        event.submitter ?? form,
        'Als neuen Entwurf speichern? Eine bereits übertragene Fassung bleibt bestehen.',
        'Speichern',
      ))
    )
      return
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
      step?.('Lokal gesichert', 'Deine Notiz ist nur auf diesem Gerät gespeichert.')
      form.reset()
      selected = undefined
      text = ''
      animal = ''
      receipt = ''
      replacement = false
      try {
        ids = await localIds(scope)
        if (navigator.onLine) await refresh(id)
        message = navigator.onLine
          ? 'Auf diesem Gerät gespeichert. Wähle jetzt die Katze.'
          : 'Auf diesem Gerät gespeichert. Öffne die Notiz wieder, sobald du online bist.'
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
  let storage = $state('')
  async function checkSpace() {
    storage = 'Prüfe …'
    try {
      const { usage, quota } = await navigator.storage.estimate()
      storage = quota
        ? 'Verfügbar · ca. ' + Math.floor((quota - (usage ?? 0)) / 1048576) + ' MiB'
        : 'Speicherplatz unbekannt.'
    } catch {
      storage = 'Speicherplatz unbekannt.'
    }
  }
</script>

<svelte:window onoffline={pause} onpagehide={pause} />
<svelte:document
  onvisibilitychange={() => {
    if (document.hidden) pause()
  }}
/>
{#if !data.assistant}
  <div class="guide">
    <h1>Offline-Uploads</h1>
    <div class="lead">
      <h2>Paten-Updates für <em>unterwegs</em></h2>
      <p>
        Schlechter Empfang an der Futterstelle? Halte Neuigkeiten für die Paten einer Katze fest und
        übertrage sie später als privaten Entwurf.
      </p>
      <button onclick={openUploads}>Offline-Uploads öffnen</button>
      <small>Im geschützten Chat kannst du eine Notiz anlegen oder einen Upload fortsetzen.</small>
    </div>
    <ol>
      <li>
        <div>
          <h3>Vor dem Ausflug</h3>
          <p>
            Öffne die Funktion auf deinem Gerät, solange du online bist. Warte, bis „Bereit“ oder
            eine gespeicherte Notiz erscheint.
          </p>
        </div>
      </li>
      <li>
        <div>
          <h3>Ohne Empfang</h3>
          <p>
            Lass die Eingabe offen oder starte die installierte App über ihr Symbol. Schreib eine
            Notiz, füge bei Bedarf ein Foto und ein Video hinzu (je bis 8 MiB) und tippe auf „Auf
            diesem Gerät speichern“.
          </p>
        </div>
      </li>
      <li>
        <div>
          <h3>Wieder online</h3>
          <p>
            Öffne Offline-Uploads im selben Browser oder in derselben App mit deinem Account. Wähle
            die Notiz und die Katze aus. Tippe auf „Als Entwurf übertragen“ oder bei einem
            unterbrochenen Upload auf „Fortsetzen“.
          </p>
        </div>
      </li>
    </ol>
    <div class="review">
      <h3>Wer sieht das Update?</h3>
      <p>
        Bis zur Übertragung bleibt die Notiz auf diesem Gerät. Bewahre die Originale auf, denn beim
        Löschen der Browserdaten gehen lokale Notizen verloren.
      </p>
      <p>
        Nach der Übertragung findest du das Update unter <a href={data.prefix + '/admin/entwuerfe'}
          >Entwürfe</a
        >. Erst nach deiner Prüfung und Freigabe sehen die Paten das Update.
      </p>
    </div>
  </div>
{:else}
  <div class="offline">
    <h1>Offline-Uploads</h1>
    {#if ids.length}<p>{ids.length} ausstehend · Originale bis zur Bestätigung behalten.</p>
    {:else if !receipt}<p>
        Notiere ein Paten-Update. Du kannst es später online einer Katze zuordnen und als privaten
        Entwurf übertragen.
      </p>{/if}
    <section class="paper">
      {#if ids.length}
        <div class="queue">
          <strong
            >{target
              ? (target.name ?? 'Mitfutter-Katze') + ' · ' + target.location
              : 'Nur auf diesem Gerät'}{#if selected}<IdHint
                value={selected.id}
                label="Lokaler Entwurf"
              />{/if}</strong
          >
          {#if ids.length > 1}<select
              disabled={busy}
              aria-label="Lokaler Entwurf"
              value={selected?.id ?? ''}
              onchange={(event) => choose(event.currentTarget.value, event.currentTarget)}
              ><option value="">Neue Notiz</option>
              {#each ids as id, i (id)}<option value={id}>Entwurf {i + 1}</option>{/each}</select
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
      {#if receipt}<a href={data.prefix + '/admin/entwuerfe/' + receipt}>Entwurf öffnen →</a>{/if}
      {#if selected}
        {#if !replacement && text === selected.text}
          {#if !selected.transfer}<CatLookup
              cats={data.animals}
              disabled={busy}
              choose={(id) => (animal = id)}
            /><label
              >Ziel für den privaten Entwurf
              <select bind:value={animal} disabled={busy || !!selected.transfer}>
                <option value="">Katze auswählen</option>
                {#each data.animals as cat (cat.id)}
                  <option value={cat.id}>{cat.name ?? 'Mitfutter-Katze'} · {cat.location}</option>
                {/each}
              </select></label
            >
          {/if}
          {#if animal}<IdHint label="Katze" value={animal} />{/if}
          {#if controller}<button class="send" onclick={pause}>Pausieren</button>
          {:else}<button class="send" disabled={busy || !animal} onclick={sync}
              >{receipt
                ? 'Status prüfen'
                : selected.transfer
                  ? 'Fortsetzen'
                  : 'Als Entwurf übertragen'}</button
            >{/if}
        {/if}
      {/if}
      {#key selected?.id}<form
          class="workflow-enter"
          onsubmit={save}
          autocomplete="off"
          method="POST"
        >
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
              >Optional je ein Foto und Video bis 8 MiB. Eine neue Datei ersetzt die bisherige
              desselben Typs.</small
            >
            <button disabled={busy || !scope}>Auf diesem Gerät speichern</button>
          {/if}
        </form>{/key}
      {#if selected}
        <button class="link" disabled={busy} onclick={(e) => choose('', e.currentTarget)}
          >Neue Notiz</button
        >
        <button class="link" disabled={busy} onclick={(e) => remove(e.currentTarget)}
          >Lokal verwerfen</button
        >
      {:else if ids.length}
        <button class="link" onclick={(e) => choose(ids[0], e.currentTarget)}>Entwurf öffnen</button
        >
      {/if}
      <div class="space">
        <button type="button" class="link" onclick={checkSpace}>Speicher prüfen</button><span
          aria-live="polite">{storage}</span
        >
      </div>
    </section>
  </div>
{/if}

<style>
  .space {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px;
    align-items: center;
  }
  .space span {
    font-size: var(--kh-size-small);
    line-height: 1.3;
    block-size: 4lh;
    overflow: auto;
    align-content: center;
    overflow-wrap: anywhere;
  }

  .guide {
    max-width: 860px;
    container-type: inline-size;
    overflow-wrap: anywhere;
  }
  .lead,
  .review {
    padding: clamp(18px, 4cqi, 32px);
    border-radius: 22px;
  }
  .lead {
    background: var(--kh-palette-cream);
    margin-top: 20px;
  }
  .guide h2 {
    font-size: var(--kh-size-preview-section);
    margin: 0;
    line-height: 1.2;
  }
  .guide h3 {
    font: inherit;
    font-weight: 850;
    font-size: var(--kh-size-lead);
    margin: 0;
  }
  .guide p {
    max-width: 65ch;
    line-height: 1.6;
    margin: 6px 0 0;
  }
  .lead button {
    margin: 20px 0 8px;
    max-width: 100%;
  }
  .lead small {
    display: block;
    line-height: 1.5;
    font-size: var(--kh-size-label);
  }
  ol {
    padding: 0;
    margin: 6px 0;
    list-style: none;
    counter-reset: steps;
  }
  li {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 20px 0;
    counter-increment: steps;
  }
  li + li {
    border-top: 1px solid var(--kh-border-divider);
  }
  li::before {
    content: counter(steps);
    display: grid;
    place-items: center;
    flex: 0 0 36px;
    height: 36px;
    border-radius: 50%;
    background: #edf1e8;
    font-weight: 850;
  }
  .review {
    background: #edf1e8;
  }
  .review a {
    display: inline;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .offline h1 {
    font-size: var(--kh-size-card);
  }
  .offline section {
    margin-top: 12px;
    padding: 16px;
  }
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
    .guide {
      margin-right: 44px;
    }
    .guide h1 {
      font-size: var(--kh-size-preview);
    }
    .lead button {
      padding-inline: 10px;
    }
    .guide li {
      display: block;
      position: relative;
    }
    .guide li::before {
      position: absolute;
      width: 28px;
      height: 28px;
    }
    .guide li h3 {
      padding-left: 36px;
      min-height: 28px;
    }
    h1 {
      font-size: var(--kh-size-page-phone);
    }
    section {
      padding: 18px;
      margin-top: 18px;
    }
  }
</style>
