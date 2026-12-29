<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'

  import PhotoOrder from '$lib/components/editorial/PhotoOrder.svelte'
  import ProfilePicker from '$lib/components/editorial/ProfilePicker.svelte'
  import { galleryField, fieldHelp, assign, label, valueOf, type Entry } from '$lib/kai/guide'
  import { fieldLanguage } from '$lib/editorial/editorial'
  import { revealTab } from '$lib/navigation/tabMotion'
  import LanguagePicker from '$lib/components/common/LanguagePicker.svelte'
  import type { Locale } from '$lib/i18n'
  let {
    addPhoto,
    fields,
    targeted,
    original,
    language = $bindable(),
    preview,
    submit,
    busy,
  }: {
    addPhoto?: () => void
    fields: Entry[]
    targeted: string[]
    original: string[]
    language: Locale
    preview: import('svelte').Snippet
    submit: () => void
    busy: boolean
  } = $props()
  const uid = $props.id()
  function accessible(f: Entry) {
    return {
      'aria-labelledby': uid + '-label-' + f.name,
      'aria-describedby': fieldHelp(f.name) ? uid + '-help-' + f.name : undefined,
    }
  }
  let translated = $derived(fields.some((f) => fieldLanguage(f.name) !== 'de'))
  const groupNames = [
    'Inhalt',
    'Angaben zum Beitrag',
    'Profil',
    'Spendenziel und Laufzeit',
    'Foto und Bildtexte',
    'Video und Untertitel',
    'Sichtbarkeit',
  ]
  function group(f: Entry) {
    const key = f.name.replace(/^(de|en|el|de-CH)-/, '')
    if (['photo', 'camera', 'caption', 'alt', 'rights', 'removePhoto'].includes(key)) return 4
    if (['video', 'transcript', 'videoAlt', 'removeVideo'].includes(key)) return 5
    if (['listed', 'available', 'featured'].includes(key)) return 6
    if (['target', 'day'].includes(key)) return 3
    if (
      ['campaign', 'byline', 'source'].includes(key) ||
      (key === 'location' && fields.some((x) => x.name === 'byline'))
    )
      return 1
    if (['name', 'location', 'sex', 'coat', 'birth', 'colony', 'care', 'caregiver'].includes(key))
      return 2
    return 0
  }
  function priority(f: Entry) {
    if (!fields.some((entry) => entry.name === 'personality')) return 0
    const name = f.name.replace(/^(en|el|de-CH)-/, '')
    return ['story', 'personality', 'headline'].includes(name) ? -1 : 0
  }
  let revision = $state(0)
  function checked(f: Entry) {
    void revision
    return f instanceof HTMLInputElement && f.checked
  }
  const updateForm = $derived(
    fields.some((f) => f.name === 'video' && f.form?.hasAttribute('data-timeline-only')),
  )
  function show(f: Entry) {
    void revision
    if (updateForm) {
      const input = (key: string) => f.form?.elements.namedItem(key) as HTMLInputElement | null
      const photo =
        input('photo')?.files?.length ||
        input('camera')?.files?.length ||
        (input('removePhoto') && !input('removePhoto')?.checked)
      const video =
        input('video')?.files?.length || (input('removeVideo') && !input('removeVideo')?.checked)
      const key = f.name.replace(/^(de|en|el|de-CH)-/, '')
      if (key === 'transcript') return !!video
      if (key === 'videoAlt') return !!video && !!photo
      if (key === 'caption' || key === 'alt') return !!photo || !!video
    }
    return f.name !== 'rights' || !f.labels?.[0]?.hidden
  }
  $effect(() => {
    const form = fields[0]?.form
    const refresh = () => revision++
    form?.addEventListener('input', refresh)
    form?.addEventListener('change', refresh)
    return () => {
      form?.removeEventListener('input', refresh)
      form?.removeEventListener('change', refresh)
    }
  })
  let visible = $derived(
    fields
      .filter(show)
      .filter((f) => !addPhoto || !galleryField(f.name))
      .filter((f) => !translated || fieldLanguage(f.name) === language)
      .filter((f) => !targeted.length || targeted.includes(f.name.replace(/^(de-CH|en|el)-/, '')))
      .sort((a, b) => priority(a) - priority(b)),
  )
  const secondary = (f: Entry) =>
    /^(extra|description|remove)\d+$/.test(f.name.replace(/^(en|el|de-CH)-/, ''))
  const groups = $derived(
    groupNames.map((heading, n) => ({
      heading,
      members: visible.filter((f) => !secondary(f) && group(f) === n),
    })),
  )
  const collapsible = $derived(
    groups.filter((g) => g.members.length).length + Number(visible.some(secondary)) > 1,
  )
  let attempted = $state(false)
  const missing = $derived.by(() => {
    void revision
    return visible.filter((f) => f.willValidate && !f.validity.valid)
  })
  let editor: HTMLElement
  export function revealField(field: Entry) {
    const control = editor.querySelector<HTMLElement>(`[data-entry="${CSS.escape(field.name)}"]`)
    const group = control?.closest('details')
    if (group) group.open = true
    const input = control?.querySelector<HTMLElement>('input, textarea, select, button')
    input?.focus({ preventScroll: true })
    input?.scrollIntoView({ block: 'nearest' })
  }
  function source(f: Entry) {
    const key = f.name.replace(/^(de-CH|en|el)-/, '')
    return key.startsWith('field')
      ? original[Number(key.slice(5))]
      : fields.find((entry) => entry.name === (key === 'videoAlt' ? 'de-videoAlt' : key))?.value
  }
  function update(f: Entry, input: Entry) {
    if (f instanceof HTMLInputElement && f.type === 'file' && input instanceof HTMLInputElement) {
      f.files = input.files
      f.dispatchEvent(new Event('change', { bubbles: true }))
    } else
      assign(
        f,
        input instanceof HTMLInputElement && input.type === 'checkbox'
          ? input.checked
            ? 'yes'
            : 'no'
          : input.value,
      )
  }
</script>

<section
  bind:this={editor}
  class="inlineEditor kaiWidget"
  aria-label="Angaben bearbeiten"
  {@attach revealTab}
>
  <strong
    >{fields.some((f) => f.name === 'recipient')
      ? 'Update für Paten'
      : 'Was möchtest du ändern?'}</strong
  >
  {#if addPhoto}<button class="pill" type="button" disabled={busy} onclick={addPhoto}
      >Fotogalerie bearbeiten</button
    >{/if}
  {#if targeted.length}<small
      >Nur offene Texte · {language} · Alle anderen Fassungen bleiben erhalten.</small
    >{:else if translated}<LanguagePicker bind:value={language} />{/if}
  {#if missing.length}
    <button class="missing" type="button" disabled={busy} onclick={() => revealField(missing[0])}>
      {#if attempted}<span
          >{missing.length}
          {missing.length === 1
            ? 'Angabe fehlt oder ist ungültig'
            : 'Angaben fehlen oder sind ungültig'}</span
        >
      {:else}<span
          >{missing[0].name === 'story'
            ? 'Schreib zuerst ein paar Worte.'
            : 'Hier kannst du weitermachen.'}</span
        >{/if}
      <strong>{label(missing[0])} →</strong>
    </button>
  {/if}
  {#key language}
    <fieldset disabled={busy} {@attach revealTab}>
      {#snippet control(f: Entry)}
        {#if targeted.length}<p lang="de"><b>Original</b> · {source(f)}</p>{/if}
        {#if f.hasAttribute('data-choice')}<div data-entry={f.name}>
            <ProfilePicker field={f} />
          </div>
        {:else}<label data-entry={f.name} class={{ check: f.type === 'checkbox' }}>
            {#if f instanceof HTMLInputElement && f.type === 'checkbox'}
              <input
                {...accessible(f)}
                type="checkbox"
                checked={checked(f)}
                onchange={(e) => update(f, e.currentTarget)}
              />
            {/if}
            <span
              ><span id={uid + '-label-' + f.name}>{label(f).replace(/^(de-CH|en|el) · /, '')}</span
              >
              {#if fieldHelp(f.name)}<small class="help" id={uid + '-help-' + f.name}
                  >{fieldHelp(f.name)}</small
                >{/if}
            </span>
            {#if f instanceof HTMLTextAreaElement}
              <textarea
                {...accessible(f)}
                lang={language}
                data-mirror={f.name}
                value={f.value}
                rows={Math.min(f.rows, 4)}
                maxlength={f.maxLength > 0 ? f.maxLength : undefined}
                oninput={(e) => update(f, e.currentTarget)}
              ></textarea>
            {:else if f instanceof HTMLSelectElement}
              <select
                {...accessible(f)}
                value={f.value}
                onchange={(e) => update(f, e.currentTarget)}
              >
                {#each [...f.options] as opt, i (i)}<option
                    value={opt.value}
                    disabled={opt.disabled}>{opt.text}</option
                  >{/each}
              </select>
            {:else if f.type === 'file'}
              <input
                {...accessible(f)}
                type="file"
                accept={f.accept}
                capture={f.capture === 'environment' ? 'environment' : undefined}
                onchange={(e) => update(f, e.currentTarget)}
              />
              {#if valueOf(f)}<small>{valueOf(f)}</small>{/if}
            {:else if f.type !== 'checkbox'}
              <input
                {...accessible(f)}
                lang={language}
                data-mirror={f.name}
                type={f.type}
                min={f.min}
                max={f.max}
                step={f.step}
                value={f.value}
                maxlength={f.maxLength > 0 ? f.maxLength : undefined}
                oninput={(e) => update(f, e.currentTarget)}
              />
            {/if}
          </label>{/if}
      {/snippet}
      {#snippet contents(members: Entry[])}
        <section class="fields">
          {#each members.filter((f) => f.name === 'photo' && f.hasAttribute('data-cover')) as cover (cover.name)}
            {#if cover.form}<PhotoOrder form={cover.form} {busy} />{/if}
          {/each}
          {#each members as field (field.name)}{@render control(field)}{/each}
        </section>
      {/snippet}
      {#each groups as { heading, members } (heading)}
        {#if members.length}
          {#if collapsible}
            <FormSection title={heading}>{@render contents(members)}</FormSection>
          {:else}
            {@render contents(members)}
          {/if}
        {/if}
      {/each}
      {#if visible.some(secondary)}
        <FormSection title="Weitere Fotos und Bildtexte"
          >{@render contents(visible.filter(secondary))}</FormSection
        >
      {/if}
      {#if targeted.length}
        {#each fields.filter((f) => f.name === 'rights' && show(f) && f instanceof HTMLInputElement) as right (right.name)}
          <label class="check"
            ><input
              type="checkbox"
              checked={checked(right)}
              onchange={(e) => update(right, e.currentTarget)}
            />{label(right)}</label
          >
        {/each}
      {/if}
    </fieldset>
  {/key}
  {@render preview()}
  <button
    type="button"
    disabled={busy}
    onclick={() => {
      attempted = true
      submit()
    }}>Entwurf speichern und prüfen</button
  >
</section>

<style>
  .missing {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 4px;
    padding: 8px 12px;
    min-height: 44px;
    text-align: left;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
    border: 0;
    box-shadow: none;
    border-radius: 12px;
    font-size: var(--kh-size-label);
  }
  .missing strong {
    color: var(--kh-palette-berry);
  }
  @container (min-width: 540px) {
    .fields {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .fields > :global(*) {
      grid-column: 1/-1;
    }
    .fields
      > label:is(
        [data-entry='name'],
        [data-entry='sex'],
        [data-entry='coat'],
        [data-entry='birth'],
        [data-entry='day'],
        [data-entry='target'],
        [data-entry='listed'],
        [data-entry='available']
      ) {
      grid-column: auto;
      align-content: start;
    }
  }
  .help {
    display: block;
    font: 500 var(--kh-size-small)/1.4 var(--kh-family-body, sans-serif);
    color: var(--kh-palette-fern);
    margin: 2px 0;
  }
  .inlineEditor label {
    margin: 0;
    gap: 3px;
  }
  .inlineEditor :is(input:not([type='checkbox']), textarea, select) {
    margin: 0;
    padding-block: 8px;
    line-height: 1.4;
  }
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    display: grid;
    min-width: 0;
    gap: 8px;
    grid-template-columns: minmax(0, 1fr);
  }
  label {
    display: grid;
    gap: 5px;
    font-weight: 750;
    font-size: var(--kh-size-small);
    min-width: 0;
    overflow-wrap: anywhere;
  }
  input,
  textarea,
  select {
    width: 100%;
    font-size: var(--kh-size-body);
    min-width: 0;
    font-weight: 500;
    min-height: 44px;
  }
  textarea {
    resize: vertical;
    line-height: 1.5;
  }
  .check {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
  }
  input[type='checkbox'] {
    width: 24px;
    min-height: 24px;
    height: 24px;
    flex: none;
    accent-color: var(--kh-palette-berry);
  }
</style>
