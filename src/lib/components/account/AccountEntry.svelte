<script lang="ts">
  import { messages, type Locale } from '$lib/i18n'
  import type { entryCopy } from '$lib/account/entry'
  import { tick, untrack } from 'svelte'
  let {
    locale,
    copy,
    first,
    initialMode,
    form,
    back,
  }: {
    locale: Locale
    copy: ReturnType<typeof entryCopy>
    first: boolean
    initialMode?: 'login' | 'create'
    form?: { email?: string; invalid?: boolean; wait?: boolean; mode?: string } | null
    back: string
  } = $props()
  let t = $derived(messages[locale])
  let mode = $state(untrack(() => form?.mode ?? initialMode ?? ''))
  let code = $state(untrack(() => !!form?.email))
  let busy = $state(false),
    offline = $state(false),
    changed = $state(false)
  let address = $state<HTMLInputElement>()
  async function choose(next: string) {
    mode = next
    code = false
    changed = true
    await tick()
    address?.focus()
  }
</script>

<svelte:window
  onoffline={() => (offline = true)}
  ononline={() => (offline = false)}
  onpageshow={() => (busy = false)}
/>
{#if !mode}
  <div class="choices">
    {#if first}
      <button class="login" onclick={() => choose('login')}>{copy.login}</button>
      <button class="create secondary" onclick={() => choose('create')}>{copy.create}</button>
    {:else}
      <button class="create" onclick={() => choose('create')}>{copy.create}</button>
      <button class="login secondary" onclick={() => choose('login')}>{copy.existing}</button>
    {/if}
  </div>
{:else}
  <form
    method="POST"
    class="paper"
    aria-busy={busy}
    onsubmit={(e) => {
      offline = !navigator.onLine
      if (busy || offline) e.preventDefault()
      else if (e.submitter?.classList.contains('resend')) {
        e.currentTarget.querySelector<HTMLInputElement>('[name=otp]')!.disabled = true
        busy = true
      } else busy = true
    }}
  >
    <h2>{mode === 'login' ? copy.login : copy.create}</h2>
    <p>{t.intro}</p>
    <input type="hidden" name="mode" value={mode} />
    <label
      >{t.email}<input
        bind:this={address}
        name="email"
        type="email"
        required
        autocomplete="email"
        readonly={code}
        value={form?.email}
      /></label
    >
    {#if code}<label
        >{t.code}<input
          name="otp"
          required
          autocomplete="one-time-code"
          inputmode="numeric"
          pattern={'[0-9]{6}'}
          maxlength="6"
        /></label
      >{/if}
    {#if !changed && form?.invalid}<p role="alert">
        {form.wait ? copy.wait : code ? copy.expired : t.invalid}
      </p>{/if}
    {#if offline}<p role="alert">{copy.offline}</p>{/if}
    <button class="continue" disabled={busy || offline}
      >{busy
        ? copy.busy
        : code
          ? mode === 'login'
            ? copy.login
            : copy.create
          : mode === 'login'
            ? copy.send
            : copy.join}</button
    >
    {#if code}<button
        class="secondary resend"
        formnovalidate
        name="resend"
        value="1"
        disabled={busy || offline}>{copy.resend}</button
      >{/if}
  </form>
  {#if code}<button class="secondary" onclick={() => choose(mode)}>{copy.correct}</button>{/if}
  <button class="secondary switch" onclick={() => choose(mode === 'login' ? 'create' : 'login')}
    >{mode === 'login' ? copy.create : copy.existing}</button
  >
{/if}
<a href={back}>{copy.back}</a>

<style>
  .choices {
    display: grid;
    gap: 12px;
  }
  .secondary {
    background: transparent;
    color: var(--kh-text-accent);
    border: 1px solid currentColor;
  }
  .secondary:hover {
    background: var(--kh-surface-private);
  }
  form + button,
  .switch {
    margin-top: 12px;
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: clamp(24px, 3vw, 34px);
  }
  input {
    font-size: 1rem;
  }
  a {
    margin-top: 8px;
    color: var(--kh-text-accent);
    text-decoration: underline;
  }
  form {
    gap: 16px;
  }
</style>
