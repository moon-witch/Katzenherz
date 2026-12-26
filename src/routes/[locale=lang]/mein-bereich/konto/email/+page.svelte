<script lang="ts">
  import CodeInput from '$lib/components/account/CodeInput.svelte'
  import { access } from '$lib/account/access'
  import { entryCopy } from '$lib/account/entry'
  import { messages } from '$lib/i18n'
  let { data, form } = $props()
  const a = $derived(access[data.locale])
  const t = $derived(messages[data.locale])
  const copy = $derived(entryCopy(data.locale, '', ''))
  const base = $derived(data.prefix + '/mein-bereich/konto')
</script>

<h1>{a.change}</h1>
<p class="member-lead">{a.changeIntro}</p>
<form method="POST" class="paper">
  {#if form?.step}
    <h2>{form.step === 'current' ? a.current : a.next}</h2>
    <p>{a.recipient} <strong>{form.step === 'current' ? data.email : form.newEmail}</strong></p>
    <input type="hidden" name="step" value={form.step} />
    <input type="hidden" name="newEmail" value={form.newEmail} />
    <CodeInput label={t.code} />
    <small id="validity">{a.validity} {form.step === 'next' ? a.unavailable : a.help}</small>
  {:else}
    <p>{t.email} · <strong>{data.email}</strong></p>
    <label>{a.newEmail}<input name="newEmail" required type="email" autocomplete="email" /></label>
  {/if}
  {#if form?.problem}<p role="alert">
      {form.problem === 'wait'
        ? copy.wait
        : form.problem === 'expired'
          ? copy.expired
          : form.problem === 'retry'
            ? a.retry
            : a.unavailable}
    </p>{/if}
  <button>{form?.step === 'next' ? a.change : t.send}</button>
  <a href={base}>{copy.back}</a>
</form>

<style>
  form {
    max-width: 34rem;
    overflow-wrap: anywhere;
  }
  p,
  h2 {
    margin: 0;
  }
</style>
