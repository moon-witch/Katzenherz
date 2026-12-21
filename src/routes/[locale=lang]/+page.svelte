<script lang="ts">
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(messages[data.locale])
</script>

<div class="split">
  <div class="print"><div class="photo">{t.photo}</div></div>
  <section>
    <h1>{t.title}</h1>
    <a class="action" href={'/' + data.locale + '/katzen'}>{t.cats} →</a>
  </section>
</div>
