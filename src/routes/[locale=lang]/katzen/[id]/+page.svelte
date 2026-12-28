<script lang="ts">
  import { placeName } from '$lib/places'
  import { supportFlow } from '$lib/supportFlow'
  import SearchHead from '$lib/SearchHead.svelte'
  import { mediaURL } from '$lib/profile'
  import { page } from '$app/state'
  import { entryCopy } from '$lib/account/entry'
  import { messages } from '$lib/i18n'
  import Card from '$lib/components/public/Card.svelte'
  let { data } = $props()
</script>

<SearchHead
  heading={(data.cat.name || messages[data.locale].colony) +
    ' · ' +
    placeName(data.cat.location, data.locale)}
  body={data.cat.story}
  language={data.cat.language}
  photo={data.cat.photo ? mediaURL(data.cat.photo) : ''}
  alt={data.cat.alt}
/>

{#if page.url.searchParams.get('saved') === '1' && data.cat.saved}<p role="status">
    {entryCopy(
      data.locale,
      data.cat.name ?? messages[data.locale].colony,
      placeName(data.cat.location, data.locale),
    ).done}
  </p>{/if}
<Card detail managing={data.managing} cat={data.cat} locale={data.locale} />

{#if data.names.length}
  <section class="thanks">
    <h2>{supportFlow[data.locale].thanks(data.cat.name || messages[data.locale].colony)}</h2>
    <ul>
      {#each data.names as name, i (i)}<li>{name}</li>{/each}
    </ul>
  </section>
{/if}

<style>
  .thanks {
    margin: 32px auto 0;
    padding: 24px;
    border-radius: 26px;
    background: var(--kh-palette-mist);
    text-align: center;
    max-width: 960px;
  }
  .thanks h2 {
    margin: 0 0 12px;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    list-style: none;
    padding: 0;
    margin: 0;
    gap: 10px 24px;
  }
  li {
    color: var(--kh-text-accent);
    font: 600 var(--kh-size-card)/1.25 var(--kh-family-hand);
    overflow-wrap: anywhere;
  }
</style>
