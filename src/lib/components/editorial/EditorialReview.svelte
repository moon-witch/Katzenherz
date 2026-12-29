<script lang="ts">
  import { getContext } from 'svelte'
  import { locales, type Locale } from '$lib/i18n'
  import { versions, compare } from '$lib/editorial/editorial'
  import { revealTab } from '$lib/navigation/tabMotion'
  import StoryChanges from './StoryChanges.svelte'
  import SearchPreview from './SearchPreview.svelte'
  import { messages } from '$lib/i18n'
  import LanguagePicker from '$lib/components/common/LanguagePicker.svelte'
  const checks = {
    profile: ['confirm'],
    page: ['public'],
    campaign: ['terms', 'changes', 'media', 'public'],
    update: ['target', 'source', 'media', 'changes'],
    story: ['target', 'media', 'changes', 'public'],
    memorial: ['target', 'source', 'media', 'changes', 'public'],
  }
  let {
    kind,
    media = true,
    content,
    prior,
    audience,
    compact = false,
    standalone = true,
    readonly = false,
  }: {
    media?: boolean
    kind: keyof typeof checks
    content: unknown
    prior?: unknown
    audience?: string
    compact?: boolean
    standalone?: boolean
    readonly?: boolean
  } = $props()
  const previous = getContext<() => unknown>('previousCopy')
  let before = $derived(versions(prior ?? previous?.(), kind === 'page'))
  let after = $derived(versions(content, kind === 'page'))
  const scope = $derived({
    profile: media
      ? 'Tier, Standort, Änderungen, Bilder, Rechte und Sichtbarkeit'
      : 'Tier, Standort, Änderungen und Sichtbarkeit',
    story:
      'Geschichte, Ort, Autor, ' +
      (after.de?.source ? 'Quelle, ' : '') +
      (media ? 'Bilder, Rechte und öffentliche Sichtbarkeit' : 'öffentliche Sichtbarkeit'),
    campaign:
      'Zweck, Ziel, Frist, Änderungen, ' +
      (after.de?.source ? 'Quelle, ' : '') +
      (media ? 'Bilder, Rechte und öffentliche Sichtbarkeit' : 'öffentliche Sichtbarkeit'),
    page: 'Inhalt und öffentliche Sichtbarkeit',
    update: media
      ? 'Tier, Standort, Quelle, Nachricht, Medien, Rechte und Empfängerkreis'
      : 'Tier, Standort, Nachricht und Empfängerkreis',
    memorial:
      'Tier, Ort, ' +
      (media ? 'Foto, Rechte, ' : '') +
      'Gedenktext, persönliche Kontakte und öffentliche Sichtbarkeit ohne private Angaben',
  })
  let lang = $state<Locale>('de')
  let rows = $derived(compare(before, after, lang))
  let changed = $derived(locales.filter((l) => compare(before, after, l).some((r) => r.changed)))
  const preview = $derived.by(() => {
    if (!standalone || kind === 'update' || kind === 'memorial') return
    const copy = after[lang] ?? after.de
    if (!copy) return
    const heading =
      kind === 'profile'
        ? [after.de?.name || messages[lang].colony, after.de?.location].filter(Boolean).join(' · ')
        : copy.title || copy.field0
    return {
      heading,
      body: copy.story || copy.purpose || copy.field1,
      language: after[lang] ? lang : ('de' as const),
    }
  })
  let same = $derived(rows.filter((r) => !r.changed))
</script>

{#snippet languages()}
  <LanguagePicker bind:value={lang} {changed} />
  {#key lang}
    <section class="reviewCopy" {@attach revealTab}>
      {#if !after[lang]}<p>Diese Sprache verwendet die deutsche Fassung mit Hinweis.</p>{/if}
      {#each rows.filter((r) => r.changed) as row (row.key)}
        <div class="revision">
          <strong>{kind === 'campaign' && row.key === 'featured' ? 'Startseite' : row.label}</strong
          >
          <div {lang}><StoryChanges before={row.before} after={row.after} compact /></div>
        </div>
      {/each}
      {#if preview}<SearchPreview {...preview} />{/if}
      {#if same.length}
        <details>
          <summary>Unveränderte Angaben ({same.length})</summary>
          {#each same as row (row.key)}<strong
              >{kind === 'campaign' && row.key === 'featured' ? 'Startseite' : row.label}</strong
            >
            <p {lang}>{row.after}</p>{/each}
        </details>
      {/if}
    </section>
  {/key}
{/snippet}
{#if compact}<details>
    <summary>Sprachfassungen prüfen</summary>{@render languages()}
  </details>{:else}{@render languages()}{/if}
{#if !readonly}
  {#each locales as l (l)}
    <input
      type="hidden"
      name={l}
      value={after[l] ? (kind === 'page' ? 'reviewed' : 'approved') : 'fallback'}
    />
  {/each}
  {#if audience}<input type="hidden" name="audience" value={audience} />{/if}
  {#if kind === 'story' && after.de?.source}<input type="hidden" name="source" value="yes" />{/if}
  {#each checks[kind].slice(1) as name (name)}<input type="hidden" {name} value="yes" />{/each}
  <label class="approval">
    <input
      type="checkbox"
      required
      name={checks[kind][0]}
      value={kind === 'profile' ? 'correct' : 'yes'}
    />
    <span
      ><strong>Alles ist korrekt.</strong> Ich habe {scope[kind]} sowie alle Sprachfassungen und Bildtexte
      geprüft.</span
    >
  </label>
{/if}

<style>
  .reviewCopy {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .revision {
    border-top: 1px solid var(--kh-border-divider);
    padding: 10px 0;
  }
  .revision > strong {
    font-size: var(--kh-size-small);
    color: var(--kh-palette-berry);
  }
  p {
    white-space: pre-wrap;
    margin: 4px 0 10px;
  }
  summary {
    cursor: pointer;
    padding: 12px 0;
    font-weight: 750;
  }
  .approval {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    background: var(--kh-palette-mist);
    border-radius: 16px;
    padding: 14px;
    margin: 16px 0;
    cursor: pointer;
    font-size: var(--kh-size-label);
    line-height: 1.45;
    font-weight: 500;
  }
  .approval strong {
    display: block;
    font-size: var(--kh-size-lead);
  }
  .approval input[type='checkbox'] {
    appearance: auto;
    flex: 0 0 26px;
    width: 26px;
    height: 26px;
    min-height: 26px;
    accent-color: var(--kh-palette-berry);
    margin: 1px 0;
    padding: 0;
  }
</style>
