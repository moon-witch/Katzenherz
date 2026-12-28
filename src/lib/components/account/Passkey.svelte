<script lang="ts">
  import { disclosure } from '$lib/motion/disclosure'
  import Icon from '$lib/Icon.svelte'
  import { entryCopy } from '$lib/account/entry'
  import { routePrefix } from '$lib/routePrefix'
  import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
  import { messages, type Locale } from '$lib/i18n'
  let { id, locale }: { id: string; locale: Locale } = $props()
  let busy = $state<'register' | 'verify' | null>(null),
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
    if (busy) return
    busy = register ? 'register' : 'verify'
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
      busy = null
    }
  }
</script>

<div class="paper" aria-busy={!!busy}>
  <button disabled={!!busy} onclick={() => run(false)}
    ><Icon name="lock" />{busy === 'verify' ? entryCopy(locale, '', '').busy : labels[0]}</button
  >
  {#if added}<p role="status">{labels[4]}</p>{:else}
    <details {@attach disclosure}>
      <summary>{labels[1]}</summary>
      <div class="setup">
        <p>{labels[2]}</p>
        <code>{id}</code>
        <button disabled={!!busy} onclick={() => run(true)}
          >{busy === 'register' ? entryCopy(locale, '', '').busy : labels[3]}</button
        >
      </div>
    </details>{/if}
  {#if failed}<p role="alert">{messages[locale].invalid}</p>{/if}
</div>

<style>
  button {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--kh-size-body);
  }
  summary {
    margin-top: 10px;
    color: var(--kh-text-accent);
    justify-content: center;
  }
  .setup {
    overflow: hidden;
  }
  [role='status'],
  [role='alert'] {
    padding: 12px;
    border-radius: 12px;
    margin: 12px 0 0;
    background: var(--kh-status-success-bg);
    color: var(--kh-status-success);
  }
  [role='alert'] {
    background: var(--kh-status-error-bg);
    color: var(--kh-status-error);
  }
  details[open] {
    position: static;
    box-shadow: none;
    padding: 0;
  }
  code {
    display: block;
    user-select: all;
    padding: 12px;
    background: var(--kh-surface-private);
    border-radius: 12px;
    margin-bottom: 1rem;
  }
  .paper {
    margin-bottom: 1rem;
  }
</style>
