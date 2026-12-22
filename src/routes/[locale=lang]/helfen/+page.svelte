<script lang="ts">
  import { journey, appeal } from '$lib/journey'
  import Association from '$lib/Association.svelte'
  let { data } = $props()
</script>

<Association
  campaigns={data.appeals.map((c) => {
    const a = appeal(c, data.locale)
    return {
      slug: c.slug,
      title: (a.demo ? journey[data.locale].demo + ' · ' : '') + a.title,
      fallback: a.lang !== data.locale,
    }
  })}
  locale={data.locale}
  section="helfen"
  revision={data.pages.helfen}
/>
