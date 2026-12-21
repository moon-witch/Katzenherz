<script lang="ts">
  import { giving, money, when } from '$lib/giving'
  import { gallery, messages } from '$lib/i18n'
  let { data } = $props()
  let o = $derived(data.order),
    t = $derived(giving[data.locale]),
    base = $derived('/' + data.locale)
</script>

<section class="paper">
  <h1>{t[o.status]}</h1>
  <h2>{o.name ?? (o.animal ? messages[data.locale].colony : t.association)} {o.location ?? ''}</h2>
  <p>{o.method} · {o.animal ? gallery[data.locale].monthly : money(data.locale, o.rappen)}</p>
  {#if o.due}<p>{o.state === 'active' ? t.next : t.until} · {when(data.locale, o.due)}</p>{/if}
  <p>{t.local}</p>
  <p>{t.reference} <code>{o.id}</code></p>
  {#if o.status === 'pending'}<a
      class="action"
      href={base + '/beitrag/' + o.id}
      data-sveltekit-reload>{t.refresh}</a
    >{/if}
  {#if o.status === 'failed'}<a
      class="action"
      href={base +
        (o.animal ? '/patenschaft/' + o.animal : o.slug ? '/aktionen/' + o.slug : '/spenden')}
      >{t.retry}</a
    >{/if}
  {#if o.animal}<a href={base + '/mein-bereich/zahlungen'}>{t.billing} →</a>{/if}
</section>

<style>
  section {
    max-width: 720px;
    margin: auto;
  }
  code {
    user-select: all;
  }
</style>
