<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { archiveText } from '$lib/editorial/story'
  import { localStory } from '$lib/editorial/story'
  import Story from '$lib/components/public/Story.svelte'
  let { data } = $props()
  let copy = $derived(localStory(data.item, data.locale)),
    archived = $derived(data.item.archived)
</script>

<SearchHead
  heading={(archived ? archiveText(data.locale)[0] + ' · ' : '') + copy.title}
  body={copy.story}
  language={copy.language}
  photo={data.item.image ? '/api/stories/' + data.item.version + '?w=1200' : ''}
  alt={copy.alt}
  article={{
    byline: data.item.content.byline,
    location: data.item.content.location,
    source: data.item.content.source,
    published: archived ? (data.item.original ?? null) : data.item.firstPublished,
    modified: archived ? null : data.item.published,
  }}
/>

<Story item={data.item} locale={data.locale} />
