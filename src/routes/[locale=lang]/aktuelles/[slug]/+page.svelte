<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { archive } from '$lib/search'
  import { archiveText } from '$lib/editorial/story'
  import { localStory } from '$lib/editorial/story'
  import Story from '$lib/components/public/Story.svelte'
  let { data } = $props()
  let copy = $derived(localStory(data.item, data.locale)),
    archived = $derived(archive(data.item.content.source))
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
    published: archived
      ? data.item.content.source === 'https://www.katzenherz.ch/blog/pirate'
        ? '2025-10-21'
        : null
      : data.item.firstPublished,
    modified: archived ? null : data.item.published,
  }}
/>

<Story item={data.item} locale={data.locale} />
