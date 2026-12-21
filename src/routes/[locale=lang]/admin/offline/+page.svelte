<script lang="ts">
  import { onMount } from 'svelte'
  import { enrol, capture, localIds, type Scope } from '$lib/offline/drafts'
  let { data } = $props()
  let scope = $state<Scope>(),
    count = $state(0),
    message = $state('Zugang wird geprüft …'),
    busy = $state(false)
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
      count = (await localIds(scope)).length
      message = 'Bereit · Nur auf diesem Gerät'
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
      await capture(
        scope,
        String(fields.get('note')),
        fields
          .getAll('media')
          .filter((file): file is File => file instanceof File && file.size > 0),
      )
      count = (await localIds(scope)).length
      form.reset()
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
    <strong>{count} ausstehend</strong>
    <p role="status">{message}</p>
    <form onsubmit={save} autocomplete="off" method="POST">
      <label>Notiz<textarea rows="3" name="note" required maxlength="8000"></textarea></label>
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
    </form>
    <button class="link" onclick={checkSpace}>Speicher prüfen</button>
    <a href={'/' + data.locale + '/anmelden'}>Abmelden</a>
  </section>
</div>

<style>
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
