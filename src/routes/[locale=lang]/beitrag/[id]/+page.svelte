<script lang="ts">
  import { stopLabel } from '$lib/account/coverage'
  import { impact } from '$lib/impact'
  import { giving, money, when } from '$lib/giving'
  import { gifts } from '$lib/donations/gifts'
  import { directCopy } from '$lib/direct'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let gift = $derived(data.order.gift)
  let o = $derived(data.order),
    t = $derived(giving[data.locale]),
    base = $derived(data.prefix)
</script>

<svelte:head><title>{t[o.status]} · KatzenHerz</title></svelte:head>

<section class="paper">
  <h1>{t[o.status]}</h1>
  <h2>{o.name ?? (o.animal ? messages[data.locale].colony : t.association)} {o.location ?? ''}</h2>
  <p>
    {o.method} · {o.animal && !gift
      ? money(data.locale, o.rappen, o.currency) + ' ' + directCopy(data.locale).month
      : money(data.locale, o.rappen, o.currency)}
  </p>
  {#if o.state && o.state !== 'active'}<p>{stopLabel(data.locale, o.state, o.stopKind)}</p>{/if}
  {#if o.due}<p>
      {o.state === 'active' ? t.next : t.until} · {when(
        data.locale,
        o.due,
      )}{#if o.upcoming && o.upcoming !== o.rappen}
        · {money(data.locale, o.upcoming, o.currency)}{/if}
    </p>{/if}
  {#if o.status === 'paid'}{#if !o.animal && !gift}<p>{t.receipt}</p>{/if}
    <p>{t.certificate}</p>{/if}
  <p>{t.local}</p>
  {#if o.slug}<a href={base + '/aktionen/' + o.slug}>{impact[data.locale].results} →</a>{/if}
  <p>{t.reference} <code>{o.id}</code></p>
  {#if o.status === 'pending'}<a
      class="action"
      href={base + '/beitrag/' + o.id}
      data-sveltekit-reload>{t.refresh}</a
    >{/if}
  {#if o.status === 'failed'}<a
      class="action"
      href={base +
        (gift
          ? '/schenken'
          : o.animal
            ? '/patenschaft/' + o.animal
            : o.slug
              ? '/aktionen/' + o.slug
              : '/spenden?donation=verein')}>{t.retry}</a
    >{/if}
  {#if gift}<p>{gifts[data.locale].once}</p>
    {#if o.status === 'paid'}<a class="action" href={base + '/mein-bereich/patenschaften#geschenke'}
        >{gifts[data.locale].mine} →</a
      >{/if}{:else if o.animal}<a href={base + '/mein-bereich/zahlungen'}>{t.billing} →</a>{/if}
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
