<script lang="ts">
  import { association } from '$lib/association'
  import { type Locale } from '$lib/i18n'
  import Work from '$lib/Work.svelte'
  import type { Snippet } from 'svelte'
  import About from './About.svelte'
  import Help from './Help.svelte'
  let {
    locale,
    section,
    revision,
    projects,
  }: {
    locale: Locale
    projects?: Snippet
    revision?: { fields: string[]; language: Locale }
    section: 'verein' | 'arbeit' | 'helfen'
  } = $props()

  let t = $derived(association[locale])
  let copy = $derived(revision?.fields ?? t[section])
  let language = $derived(revision?.language ?? locale)
</script>

{#if section === 'arbeit'}<Work {locale} {revision} preview />
{:else if section === 'helfen'}
  <Help {locale} {language} {copy} {projects} />
{:else if section === 'verein'}<About {locale} {language} {copy} />{/if}
