<script lang="ts">
  import SearchHead from '$lib/SearchHead.svelte'
  import { association } from '$lib/association'
  import Association from '$lib/components/public/Association.svelte'
  let { data } = $props()
</script>

<SearchHead
  heading={association[data.locale][data.place][4] +
    ' · ' +
    association[data.locale][data.place][0]}
  photo={'/photos/' + data.place + '.webp'}
  alt={association[data.locale][data.place][4]}
  body={association[data.locale][data.place][1]}
/>

<Association
  locale={data.locale}
  section={data.place}
  work={data.pages.arbeit}
  cats={data.cats}
  campaigns={data.campaigns}
/>
