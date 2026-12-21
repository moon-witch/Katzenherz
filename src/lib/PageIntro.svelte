<script lang="ts">
  let { title, intro }: { title: string; intro: string } = $props()
  let split = $derived(title.lastIndexOf(' '))
</script>

<h1>{split < 0 ? '' : title.slice(0, split)} <em>{title.slice(split + 1)}</em></h1>
<p>{intro}</p>

<style>
  p {
    max-width: 62ch;
    white-space: pre-line;
    font-size: 1.16rem;
  }
  h1:lang(el) em {
    font-family: Georgia, serif;
    font-style: italic;
    font-size: 1em;
  }
</style>
