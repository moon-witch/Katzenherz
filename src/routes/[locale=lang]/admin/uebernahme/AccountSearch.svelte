<script lang="ts">
  import type { InvitationAccount } from '$lib/direct'
  let {
    path,
    choose,
    profile,
    invitations = true,
  }: {
    profile?: string
    invitations?: boolean
    path: string
    choose?: (account: InvitationAccount) => void
  } = $props()
  let query = $state('')
  let matches = $state<InvitationAccount[]>([])
  let message = $state('')
  $effect(() => {
    const term = query.trim()
    const endpoint = path + '/suche'
    matches = []
    message = ''
    if (term.length < 2) return
    const request = new AbortController()
    message = 'Suche läuft …'
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          body: new URLSearchParams({ query: term, assign: invitations ? 'yes' : 'no' }),
          signal: request.signal,
        })
        if (!response.ok) throw Error()
        const accounts: InvitationAccount[] = await response.json()
        if (request.signal.aborted) return
        matches = accounts
        message =
          accounts.length === 10
            ? 'Die ersten 10 Treffer. Verfeinere bei Bedarf die Suche.'
            : accounts.length
              ? ''
              : !invitations
                ? 'Kein bestätigter Account gefunden. Prüfe die Schreibweise.'
                : 'Kein bestätigter Account gefunden. Prüfe die Schreibweise oder wähle „Braucht einen Account“.'
      } catch {
        if (!request.signal.aborted)
          message = 'Suche fehlgeschlagen. Bitte prüfe deine Anmeldung und versuche es erneut.'
      }
    }, 250)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  })
</script>

<label class="workflow-enter"
  >Account suchen<input
    type="search"
    autocomplete="off"
    maxlength="254"
    placeholder="Name oder E-Mail · ab 2 Zeichen"
    bind:value={query}
  /></label
>
<div aria-live="polite">
  {message}
  {#each matches as account (account.id)}
    {#snippet identity()}
      <strong>{account.name || 'Ohne Namen'}</strong>
      <span>{account.email}</span>
    {/snippet}
    {#if profile}<a href={profile + '?person=' + account.id}
        >{@render identity()}<b>Spenderprofil ansehen →</b></a
      >{:else if invitations && account.donor}
      <a href={path + '?id=' + account.donor}
        >{@render identity()}<b>Bereits erfasst · Einladung verwalten →</b></a
      >
    {:else}
      <button type="button" onclick={() => choose?.(account)}
        >{@render identity()}<b>Auswählen →</b></button
      >
    {/if}
  {/each}
</div>

<style>
  label,
  div,
  button,
  a {
    display: grid;
    min-width: 0;
    gap: 5px;
  }
  label {
    font-weight: 700;
  }
  input {
    width: 100%;
    min-width: 0;
    padding: 10px;
    min-height: 44px;
    font-size: var(--kh-size-body);
  }
  button,
  a {
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    text-align: left;
    justify-content: stretch;
    padding: 10px 12px;
    border-radius: 14px;
    font-weight: 400;
    text-decoration: none;
    overflow-wrap: anywhere;
    gap: 2px;
  }
  button:hover,
  a:hover {
    background: var(--kh-palette-petal);
  }
  b {
    color: var(--kh-text-accent);
  }
</style>
