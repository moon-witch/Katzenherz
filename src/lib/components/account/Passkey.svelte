<script lang="ts">
  import { routePrefix } from '$lib/routePrefix'
  import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
  import { messages, type Locale } from '$lib/i18n'
  let { id, locale }: { id: string; locale: Locale } = $props()
  let busy = $state(false),
    failed = $state(false),
    added = $state(false)
  const de = [
    'Mit Sicherheitsschlüssel bestätigen',
    'Gerät einrichten',
    'Anfrage für die Freigabe',
    'Schlüssel registrieren',
    'Registriert. Bitte jetzt bestätigen.',
  ]
  let labels = $derived(
    locale === 'en'
      ? [
          'Verify with security key',
          'Set up device',
          'Approval request',
          'Register key',
          'Registered. Please verify.',
        ]
      : locale === 'el'
        ? [
            'Επαλήθευση με κλειδί',
            'Ρύθμιση συσκευής',
            'Αίτημα έγκρισης',
            'Καταχώριση κλειδιού',
            'Επιβεβαιώστε την εγγραφή.',
          ]
        : de,
  )
  async function send(data: unknown) {
    const result = await fetch('/api/passkey', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!result.ok) throw Error()
    return result.json()
  }
  async function run(register: boolean) {
    busy = true
    failed = false
    try {
      const optionsJSON = await send({ step: 'options', register })
      const response = register
        ? await startRegistration({ optionsJSON })
        : await startAuthentication({ optionsJSON })
      const result = await send({ step: 'finish', response })
      if (result.verified) location.assign(routePrefix() + '/admin')
      else added = true
    } catch {
      failed = true
    } finally {
      busy = false
    }
  }
</script>

<div class="paper">
  <button disabled={busy} onclick={() => run(false)}>{labels[0]}</button>
  {#if added}<p role="status">{labels[4]}</p>{:else}
    <details>
      <summary>{labels[1]}</summary>
      <p>{labels[2]}</p>
      <code>{id}</code>
      <button disabled={busy} onclick={() => run(true)}>{labels[3]}</button>
    </details>{/if}
  {#if failed}<p role="alert">{messages[locale].invalid}</p>{/if}
</div>

<style>
  details[open] {
    position: static;
    box-shadow: none;
    padding: 0;
  }
  code {
    display: block;
    user-select: all;
    margin-bottom: 1rem;
  }
  .paper {
    margin-bottom: 1rem;
  }
</style>
