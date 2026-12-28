<script lang="ts">
  import { memberCopy } from '$lib/account/member'
  import Icon from '$lib/Icon.svelte'
  import { questions } from '$lib/account/questions'
  import Update from '$lib/components/account/Update.svelte'
  import { giving } from '$lib/giving'
  let { data } = $props()
  let a = $derived(memberCopy[data.locale])
  let t = $derived(giving[data.locale])
</script>

<div class="finance">
  <a class="back-link" href={data.prefix + '/mein-bereich/patenschaften'}>{t.plans}</a>
  <h1>{data.posts[0]?.personal ? a.note : t.updates}</h1>
  {#each data.posts as post (post.id)}<Update letter {post} locale={data.locale} /><a
      class="member-link"
      href={data.prefix + '/mein-bereich/katzen/' + post.animal}
      ><Icon name="paw" />{post.name} · {questions[data.locale].back}<Icon name="arrow" /></a
    >{:else}<p>
      {t.empty}
    </p>{/each}
</div>
