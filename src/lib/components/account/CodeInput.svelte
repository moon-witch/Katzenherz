<script lang="ts">
  import '$lib/motion/access.css'
  let {
    field = $bindable(),
    busy = false,
    label,
    automatic = false,
  }: {
    field?: HTMLInputElement
    busy?: boolean
    label: string
    automatic?: boolean
  } = $props()
  let digits = $state('')
  let caret = $state(0)
  function position(input: HTMLInputElement) {
    caret = input.selectionStart ?? input.value.length
  }
  function enter(input: HTMLInputElement) {
    const before = input.value.slice(0, input.selectionStart ?? input.value.length)
    digits = input.value.replace(/\D/g, '').slice(0, 6)
    if (input.value !== digits) {
      input.value = digits
      const index = before.replace(/\D/g, '').length
      input.setSelectionRange(index, index)
    }
    position(input)
    if (automatic && digits.length === 6 && !busy) input.form?.requestSubmit()
  }
</script>

<label
  >{label}
  <span class="code-input">
    <input
      bind:this={field}
      name="otp"
      required
      autocomplete="one-time-code"
      inputmode="numeric"
      pattern={'[0-9]{6}'}
      aria-describedby="validity"
      readonly={busy}
      oninput={(event) => enter(event.currentTarget)}
      onselectionchange={(event) => position(event.currentTarget)}
      onclick={(event) => {
        const input = event.currentTarget
        const index = Math.min(digits.length, Math.floor((event.offsetX / input.clientWidth) * 6))
        input.setSelectionRange(index, index)
        position(input)
      }}
      onpaste={(event) => {
        const pasted = event.clipboardData?.getData('text').replace(/[\s-]/g, '')
        if (!busy && pasted && /^\d{6}$/.test(pasted)) {
          event.preventDefault()
          event.currentTarget.value = pasted
          enter(event.currentTarget)
        }
      }}
    />
    <span aria-hidden="true" class="digits">
      {#each [0, 1, 2, 3, 4, 5] as i (i)}
        <span class={{ slot: true, filled: !!digits[i], current: i === caret }}
          >{#if digits[i]}<b>{digits[i]}</b>{/if}</span
        >
      {/each}
    </span>
  </span>
</label>

<style>
  label {
    font-weight: 750;
    min-width: 0;
  }
  .code-input {
    display: block;
    position: relative;
    margin-top: 8px;
    isolation: isolate;
  }
  .digits {
    display: none;
  }
  :global(html[data-hydrated='true']) .digits {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: clamp(4px, 1vw, 10px);
  }
  :global(html[data-hydrated='true']) input {
    position: absolute;
    inset: 0;
    opacity: 0;
    margin: 0;
    height: 100%;
    width: 100%;
    z-index: 1;
    cursor: text;
    font-size: var(--kh-size-lead);
    padding: 0;
  }
  .slot {
    display: grid;
    place-items: center;
    height: clamp(46px, 6vw, 62px);
    background: var(--kh-surface-photo);
    border: 1px solid #48564245;
    border-radius: 12px;
    font-size: var(--kh-size-entry);
    font-variant-numeric: tabular-nums;
  }
  .filled {
    background: var(--kh-surface-selected);
    color: var(--kh-text-accent);
  }
  input:focus + .digits .current {
    border-color: var(--kh-text-accent);
    background: white;
    box-shadow: 0 0 0 3px var(--kh-surface-selected);
  }
  input:focus + .digits .current:empty:after {
    content: '';
    height: 1em;
    border-left: 2px solid var(--kh-text-accent);
  }
</style>
