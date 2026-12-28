<script lang="ts">
  import { deserialize } from '$app/forms'
  import type { recognitionSettings } from '$lib/server/payments/sponsorship'
  import type { Locale } from '$lib/i18n'
  import { contributionsCopy, validName } from '$lib/contribution'
  import { priceText } from '$lib/giving'
  import { untrack } from 'svelte'
  type Credit = Awaited<ReturnType<typeof recognitionSettings>>[number]
  let { row, locale, base }: { row: Credit; locale: Locale; base: string } = $props()
  let t = $derived(contributionsCopy[locale])
  let current = $state(untrack(() => row))
  let enabled = $state(!!untrack(() => row.display)),
    name = $state(untrack(() => row.display ?? ''))
  let busy = $state(false),
    error = $state(false),
    saved = $state(false)
  let labels = $derived(
    locale === 'en'
      ? ['Not eligible', 'Saved']
      : locale === 'el'
        ? ['Μη διαθέσιμο', 'Αποθηκεύτηκε']
        : ['Noch nicht berechtigt', 'Gespeichert'],
  )
  async function save() {
    if (busy) return
    error = false
    saved = false
    if (enabled && (!validName(name) || name.trim() === current.display)) return
    if (!enabled && !current.display) return
    busy = true
    try {
      const body = new FormData()
      body.set('animal', row.animal)
      body.set('op', enabled ? 'name' : 'remove')
      body.set('consentVersion', current.version)
      if (enabled) {
        body.set('publish', 'yes')
        body.set('display', name.trim())
      }
      const result = deserialize(
        await (
          await fetch(base + '/patenschaften?/update', {
            method: 'POST',
            body,
            headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
          })
        ).text(),
      )
      if (result.type !== 'success' || !result.data?.saved) throw Error()
      current = result.data.credit as Credit
      saved = true
    } catch {
      error = true
      enabled = !!current.display
      name = current.display ?? ''
    } finally {
      busy = false
    }
  }
</script>

<tr>
  <th scope="row">{row.label}</th>
  <td>
    {#if current.earned || current.display}
      <label
        ><input
          type="checkbox"
          checked={enabled}
          disabled={busy}
          onchange={(e) => {
            enabled = e.currentTarget.checked
            void save()
          }}
        />{t.public}</label
      >
      {#if enabled}
        {#if current.pending}<small>{priceText(t.pending, row.currency)}</small>{/if}
        <input
          aria-label={t.display}
          placeholder={t.display}
          disabled={busy || !current.earned}
          maxlength="48"
          bind:value={name}
          oninput={() => (saved = false)}
          onchange={save}
          onkeydown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        {#if !validName(name)}<small>{name ? t.invalid : t.display}</small>{/if}
      {/if}
      <small role="status">{error ? t.error : busy ? '…' : saved ? labels[1] : ''}</small>
    {:else}{labels[0]}{/if}
  </td>
</tr>

<style>
  small:empty {
    display: none;
  }
  input[type='checkbox'] {
    width: 20px;
    height: 20px;
    accent-color: var(--kh-text-accent);
  }
  th,
  td {
    text-align: left;
    padding: 12px 4px;
    vertical-align: top;
    border-top: 1px solid var(--kh-border-divider);
    overflow-wrap: anywhere;
  }
  th {
    width: 36%;
  }
  label {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  input:not([type='checkbox']) {
    width: 100%;
    min-width: 0;
    margin-top: 8px;
  }
  small {
    display: block;
    color: var(--kh-text-secondary);
  }
</style>
