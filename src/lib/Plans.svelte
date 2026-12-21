<script lang="ts">
  import { impact } from './impact'
  import { dates, gifts } from './gifts'
  import type { account } from './server/giving'
  import { giving, money, when } from './giving'
  import { messages, gallery, type Locale } from './i18n'
  let {
    data,
    billing = false,
  }: { data: Awaited<ReturnType<typeof account>> & { locale: Locale }; billing?: boolean } =
    $props()
  let t = $derived(giving[data.locale]),
    base = $derived('/' + data.locale + '/mein-bereich')
</script>

{#if billing}<a href={base}>← {t.plans}</a>{/if}
<h1>{billing ? t.billing : t.plans}</h1>
<p>{t.local}</p>
{#if !billing}
  {#each data.received as gift (gift)}
    <section class="paper">
      <h2>{gift.name ?? messages[data.locale].colony} · {gift.location}</h2>
      <p>{gifts[data.locale].received} · {dates(data.locale, gift.start, gift.months)}</p>
      {#if gift.expired}<p>{gifts[data.locale].expired}</p>{/if}
      {#if gift.started}<a href={base + '/katzen/' + gift.animal}>{t.updates} →</a>{:else}<p>
          {gifts[data.locale].notice}
        </p>{/if}
    </section>
  {/each}
{/if}
{#each data.plans as plan (plan.id)}
  <section class="paper">
    <h2>{plan.name ?? messages[data.locale].colony} · {plan.location}</h2>
    <p>{plan.method} · {gallery[data.locale].monthly}</p>
    <p>
      {plan.state === 'active' && (plan.grace || !plan.active) ? t.failed : t[plan.state]} · {plan.grace &&
      plan.state === 'active'
        ? t.grace
        : plan.state === 'active'
          ? t.next
          : t.until}
      {when(data.locale, plan.grace && plan.state === 'active' ? plan.grace : plan.due)}
    </p>
    <a href={'/' + data.locale + '/beitrag/' + plan.id}>{t.reference} · {plan.id.slice(-8)}</a>
    <a href={base + '/katzen/' + plan.animal}>{t.updates} →</a>
    {#if plan.grace && plan.state === 'active'}<a
        class="action"
        href={base + '/zahlungen/' + plan.id}>{t.refresh} →</a
      >{/if}
    {#if billing && plan.state === 'active'}
      <details>
        <summary>{t.stop}</summary>
        <form method="POST">
          <input type="hidden" name="contract" value={plan.id} /><button
            name="confirm"
            value="cancel">{t.confirm}</button
          >
        </form>
      </details>
    {/if}
  </section>
{:else}<a href={'/' + data.locale + '/katzen'}>{messages[data.locale].cats} →</a>{/each}
{#if billing}
  <a href={base + '/wirkung'}>{impact[data.locale].link} →</a>
  <h2>{t.history}</h2>
  {#each data.payments as payment (payment)}<p>
      {payment.name ?? (payment.animal ? messages[data.locale].colony : t.association)} · {payment.method}
      · {when(data.locale, payment.booked)} · {money(data.locale, payment.amount)}
    </p>{/each}
  <p>{t.total} · {money(data.locale, data.total)}</p>
{:else}
  <a class="action" href={base + '/zahlungen'}>{t.billing} →</a>
{/if}

<style>
  section {
    margin-bottom: 1rem;
  }
  section a {
    display: flex;
    width: fit-content;
  }
  details[open] {
    position: static;
    box-shadow: none;
    padding: 0;
  }
  summary {
    color: var(--kh-palette-rose);
  }
</style>
