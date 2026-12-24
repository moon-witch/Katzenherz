<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { labels } from '$lib/search'
  import { messages } from '$lib/i18n'
  import Memorial from '$lib/components/public/Memorial.svelte'
  let { data } = $props()
</script>

<SearchHead
  heading={labels(data.locale).memory + ' ' + (data.name ?? messages[data.locale].colony)}
  body={data.copy.story}
  language={data.copy.language}
  photo={data.image ? '/api/gedenken/' + data.id : ''}
  alt={data.copy.alt}
/>

<Memorial id={data.id} name={data.name} locale={data.locale} image={data.image} copy={data.copy} />
