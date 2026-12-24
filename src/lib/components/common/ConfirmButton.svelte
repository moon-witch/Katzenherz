<script lang="ts">
  import { onMount } from 'svelte'
  import { confirmAction } from '$lib/navigation/confirmAction'
  import type { Locale } from '$lib/i18n'

  let {
    label,
    question,
    action = label,
    value,
    locale = 'de',
    disabled = false,
  }: {
    label: string
    question: string
    action?: string
    value: string
    locale?: Locale
    disabled?: boolean
  } = $props()

  let ready = $state(false)
  onMount(() => {
    ready = true
  })

  async function ask(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
    const trigger = event.currentTarget
    const form = trigger.form
    const original = question
    if (!form || !form.reportValidity()) return
    if (await confirmAction(trigger, original, action, locale)) {
      if (disabled || original !== question || trigger.form !== form) return
      // Only a confirmed submission may carry the action through the form handler.
      const submitter = document.createElement('button')
      submitter.type = 'submit'
      submitter.name = 'confirm'
      submitter.value = value
      submitter.hidden = true
      form.append(submitter)
      try {
        form.requestSubmit(submitter)
      } finally {
        submitter.remove()
      }
    }
  }
</script>

{#if ready}
  <button type="button" class="pill" aria-haspopup="dialog" {disabled} onclick={ask}>{label}</button
  >
{:else}
  <details>
    <summary>{label}</summary>
    <p>{question}</p>
    <button type="submit" name="confirm" {value} {disabled}>{action}</button>
  </details>
{/if}
