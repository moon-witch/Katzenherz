<script lang="ts">
  import { fromAction } from 'svelte/attachments'
  import { enhance } from '$app/forms'
  import type { SubmitFunction } from '@sveltejs/kit'
  import { untrack, onMount } from 'svelte'
  import CodeInput from './CodeInput.svelte'
  import Icon from '$lib/Icon.svelte'
  import { messages, type Locale } from '$lib/i18n'
  import { access } from '$lib/account/access'
  import type { entryCopy } from '$lib/account/entry'
  import { revealAccessStep } from '$lib/motion/access'
  import '$lib/motion/access.css'

  type ResponseData = { email?: string; invalid?: boolean; wait?: boolean; retryMs?: number }
  let {
    locale,
    copy,
    form,
    back,
  }: {
    locale: Locale
    copy: ReturnType<typeof entryCopy>
    form?: ResponseData | null
    back: string
  } = $props()
  let t = $derived(messages[locale])
  let a = $derived(access[locale])
  let email = $state(untrack(() => form?.email ?? ''))
  let code = $state(untrack(() => !!form?.email))
  let busy = $state(false),
    offline = $state(false),
    resent = $state(false)
  let remaining = $state(0)
  let cooldownEmail = ''
  let timer: ReturnType<typeof setInterval> | undefined
  function cooldown(address: string, ms: number) {
    clearInterval(timer)
    cooldownEmail = address
    const until = Date.now() + ms
    const refresh = () => {
      remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000))
      if (!remaining) clearInterval(timer)
    }
    refresh()
    timer = setInterval(refresh, 1000)
  }
  let problem = $state(
    untrack(() =>
      form?.wait
        ? copy.wait
        : form?.invalid
          ? form.retryMs
            ? a.retry
            : code
              ? copy.expired
              : t.invalid
          : '',
    ),
  )
  let field = $state<HTMLInputElement>()
  let panel: HTMLDivElement
  onMount(() => {
    offline = !navigator.onLine
    if (form?.retryMs) cooldown(email, form.retryMs)
    return () => clearInterval(timer)
  })

  async function focusStep() {
    await revealAccessStep(panel)
    field?.focus()
  }
  function previousStep() {
    if (busy) return
    code = false
    resent = false
    problem = ''
    void focusStep()
  }
  const submit: SubmitFunction<ResponseData, ResponseData> = ({ cancel, submitter, formData }) => {
    offline = !navigator.onLine
    if (busy || offline) return cancel()
    const resend = submitter?.getAttribute('name') === 'resend'
    if (remaining && (resend || (!code && email.trim().toLowerCase() === cooldownEmail))) {
      cancel()
      if (!code) {
        email = cooldownEmail
        code = true
        void focusStep()
      }
      return
    }
    if (resend) formData.delete('otp')
    busy = true
    problem = ''
    resent = false
    return async ({ result, update }) => {
      try {
        if (result.type === 'redirect') {
          await update()
          return
        }
        if (result.type === 'error') {
          problem = t.invalid
          if (field?.name === 'otp') field.select()
          return
        }
        const data = result.data
        if (data?.email) {
          if (data.retryMs) cooldown(data.email, data.retryMs)
          email = data.email
          code = true
        }
        if (data?.wait) problem = copy.wait
        else if (result.type === 'failure') {
          if (result.status === 503) problem = a.retry
          else if (!data?.retryMs) problem = code ? copy.expired : a.invalid
        } else resent = resend
        if (code && field?.name === 'otp' && (!resend || result.type === 'success')) {
          field.value = ''
          field.dispatchEvent(new Event('input', { bubbles: true }))
        }
      } finally {
        busy = false
      }
      await focusStep()
    }
  }
</script>

<svelte:window
  onoffline={() => (offline = true)}
  ononline={() => {
    offline = false
    if (field?.name === 'otp' && field.value.length === 6 && !busy) field.form?.requestSubmit()
  }}
  onpageshow={() => (busy = false)}
/>
<form
  method="POST"
  class="paper access-form"
  aria-busy={busy}
  {@attach fromAction(enhance<ResponseData, ResponseData>, () => submit)}
>
  <div class="fields" bind:this={panel}>
    {#if code}
      <input type="hidden" name="email" value={email} />
      <h2><span class="mail"><Icon name="mail" size={25} /></span>{a.sent}</h2>
      <p class="recipient">
        {a.recipient} <strong>{email}</strong>
        <small id="validity">{a.validity}</small>
      </p>
      <CodeInput bind:field {busy} label={t.code} automatic />
      <button class="text previous" type="button" disabled={busy} onclick={previousStep}
        >{#if busy}<span class="waiting"><Icon name="paw" /></span
          >{copy.busy}{:else}{a.other}{/if}</button
      >
    {:else}
      <h2>{a.passwordless}</h2>
      <p>{t.intro}</p>
      <label
        >{t.email}<input
          bind:this={field}
          bind:value={email}
          name="email"
          type="email"
          required
          autocomplete="email"
          autocapitalize="none"
          spellcheck="false"
          readonly={busy}
        /></label
      >
    {/if}
  </div>
  {#if offline || problem}<p role="alert" class={{ codeError: code }}>
      {offline ? copy.offline : problem}
    </p>{/if}
  {#if resent}<p role="status">{a.resent}</p>{/if}
  <button class={{ continue: true, automatic: code }} disabled={busy || offline}>
    {#if busy}<span class="waiting"><Icon name="paw" /></span>{copy.busy}
    {:else}{code ? t.verify : t.send}<Icon name="arrow" />{/if}
  </button>
  {#if code}
    <div class="help">
      <small>{a.help}</small>
      <button
        class="text resend"
        formnovalidate
        name="resend"
        value="1"
        disabled={busy || offline || remaining > 0}
        >{remaining ? copy.countdown + ' ' + remaining + ' s' : copy.resend}</button
      >
    </div>
  {/if}
</form>
<a class="back-link" href={back}>{copy.back}</a>

<style>
  form {
    align-content: start;
    overflow: clip;
    gap: 18px;
    padding: clamp(18px, 3vw, 34px);
    border-radius: 24px;
    grid-template-columns: minmax(0, 1fr);
  }
  .fields {
    display: grid;
    gap: 12px;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
  }
  .text {
    background: transparent;
    color: var(--kh-text-secondary);
    min-height: 44px;
    font-size: var(--kh-size-body);
    padding: 6px;
  }
  .text,
  a {
    color: var(--kh-text-accent);
  }
  .text {
    padding-inline: 0;
    width: fit-content;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .text:hover {
    color: var(--kh-action-hover);
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: var(--kh-size-compact-section);
    text-wrap: balance;
  }
  .mail {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    background: var(--kh-surface-selected);
    color: var(--kh-text-accent);
    border-radius: 50%;
  }
  p,
  small {
    color: var(--kh-text-secondary);
    line-height: 1.45;
  }
  p,
  label {
    font-size: var(--kh-size-body);
  }
  small {
    font-size: var(--kh-size-label);
  }
  label {
    font-weight: 750;
  }
  .recipient {
    text-align: center;
  }
  strong {
    display: block;
    color: var(--kh-text-primary);
  }
  input {
    margin-top: 5px;
    font-weight: 550;
    font-size: var(--kh-size-body);
    border-radius: 13px;
    background: var(--kh-surface-photo);
  }
  input:focus {
    border-color: var(--kh-text-accent);
    background: white;
    box-shadow: 0 0 0 5px var(--kh-surface-selected);
  }
  .text.previous {
    font-size: var(--kh-size-label);
    border: none;
    box-shadow: none;
    text-decoration: none;
    min-height: 40px;
    margin: -8px 0;
    justify-self: center;
  }
  :global(html[data-hydrated='true']) .automatic {
    display: none;
  }
  .continue,
  .previous,
  a {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: var(--kh-size-body);
  }
  .continue {
    min-height: 54px;
  }
  .resend:disabled {
    font-variant-numeric: tabular-nums;
    text-decoration: none;
    color: var(--kh-text-secondary);
    opacity: 1;
    cursor: default;
  }
  .help {
    text-align: center;
    display: grid;
    justify-items: center;
  }
  a {
    width: fit-content;
    margin-top: 8px;
  }
  .codeError {
    border: 0;
  }
  [role='alert'],
  [role='status'] {
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--kh-status-error-bg);
    color: var(--kh-status-error);
  }
  [role='status'] {
    background: var(--kh-status-success-bg);
    color: var(--kh-status-success);
  }
  @media (max-width: 480px) {
    form {
      gap: 14px;
    }
  }
</style>
