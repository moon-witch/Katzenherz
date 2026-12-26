<script lang="ts">
  import { journal } from '$lib/homeJournal'
  import SearchHead from '$lib/SearchHead.svelte'
  import { association } from '$lib/association'
  import Association from '$lib/components/public/Association.svelte'
  let { data } = $props()
  let metaFields = $derived(data.pages.verein?.fields ?? association[data.locale].verein)
</script>

<SearchHead
  heading={metaFields[0]}
  body={metaFields[1]}
  language={data.pages.verein?.language}
  type="AboutPage"
  photo="/photos/dora-aizac.webp"
  alt={journal[data.locale].dora}
/>

<Association locale={data.locale} section="verein" revision={data.pages.verein} />
