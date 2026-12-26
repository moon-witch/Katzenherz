<script lang="ts">
  import { priceText } from '$lib/giving'
  import Monthly from '../giving/Monthly.svelte'
  import PublicName from '../giving/PublicName.svelte'
  import { contributionsCopy } from '$lib/contribution'
  import { directCopy } from '$lib/direct'
  import Direct from './Direct.svelte'
  import { routePrefix } from '$lib/routePrefix'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import { coverage, stopLabel } from '$lib/account/coverage'
  import { mediaURL } from '$lib/profile'
  import { impact } from '$lib/impact'
  import { dates, gifts } from '$lib/donations/gifts'
  import HistoryLinks from './HistoryLinks.svelte'
  import type { billing as billingData, sponsorships } from '$lib/server/payments/giving'
  import { giving, money, when } from '$lib/giving'
  import { messages, type Locale } from '$lib/i18n'
  let {
    data,
    billing = false,
  }: {
    data: Awaited<ReturnType<typeof billingData | typeof sponsorships>> & {
      locale: Locale
      currency: string
    }
    billing?: boolean
  } = $props()
  const copy = $derived(contributionsCopy[data.locale])
  let c = $derived(coverage[data.locale])
  let t = $derived(giving[data.locale]),
    base = $derived(routePrefix() + '/mein-bereich')
</script>

{#if billing}<a href={base}>← {t.overview}</a>{/if}
<h1>
  {#if data.locale.startsWith('de')}{#if billing}Zahlungen &amp; <em>Laufzeiten</em>{:else}Meine <em
        >Patenschaften</em
      >{/if}{:else}{billing ? t.billing : t.plans}{/if}
</h1>
{#if billing}<p>{t.certificate}</p>{/if}
<Direct {data} />
<p>{t.local}</p>
{#if 'cats' in data}
  <div class="animals">
    {#each data.cats as cat (cat.id)}
      <a class="paper" href={base + '/katzen/' + cat.id}>
        {#if cat.photo}<img
            src={mediaURL(cat.photo, false, 480)}
            alt={cat.alt ?? ''}
            lang="de"
          />{/if}
        <strong>{cat.name ?? messages[data.locale].colony} · {cat.location}</strong>
        <span>{cat.active ? t.active : coverage[data.locale].history}</span>
      </a>
    {/each}
  </div>
  {#each data.received as gift (gift)}
    <section class="paper">
      <h2>{gift.name ?? messages[data.locale].colony} · {gift.location}</h2>
      <p>{gifts[data.locale].received} · {dates(data.locale, gift.start, gift.months)}</p>
      <p>
        {gift.expired
          ? gifts[data.locale].expired
          : gift.started
            ? t.active
            : coverage[data.locale].upcoming}
      </p>
      {#if gift.continuation}
        <p>
          <a class="action" href={routePrefix() + gift.continuation}
            >{gift.continuation.startsWith('/patenschaft/') ? t.sponsor : t.plans}</a
          >
        </p>
      {/if}
      {#if gift.started}<a href={base + '/katzen/' + gift.animal}>{t.updates}</a>{:else}<p>
          {gifts[data.locale].notice}
        </p>{/if}
    </section>
  {/each}
{/if}
{#each data.plans as plan (plan.id)}
  <section class="paper" id={'plan-' + plan.id} data-contract={plan.id}>
    <h2>{plan.name ?? messages[data.locale].colony} · {plan.location}</h2>
    <p>
      {plan.method} · {money(data.locale, plan.current, plan.currency)}
      {directCopy(data.locale).month}
    </p>
    {#if plan.paused && plan.state === 'active'}<p>
        {data.locale === 'en'
          ? 'Collection paused for review'
          : data.locale === 'el'
            ? 'Η χρέωση έχει παγώσει για έλεγχο'
            : 'Einzug zur Prüfung pausiert'}
      </p>
    {:else if plan.cancelAt}<p>
        {data.locale === 'en'
          ? 'Ends if unpaid'
          : data.locale === 'el'
            ? 'Λήξη αν δεν πληρωθεί'
            : 'Bei ausbleibender Zahlung endet die Patenschaft am'}
        {when(data.locale, plan.cancelAt)}
      </p>
    {:else if plan.state === 'active' && plan.current !== plan.upcoming}<p>
        <strong>{copy.next} · {money(data.locale, plan.upcoming, plan.currency)}</strong>
      </p>{/if}
    {#if plan.editable}
      <details>
        <summary>{copy.edit}</summary>
        <form method="post" action={base + '/patenschaften?/update'}>
          <input type="hidden" name="op" value="amount" />
          <input type="hidden" name="contract" value={plan.id} />
          <input type="hidden" name="animal" value={plan.animal} />
          <input type="hidden" name="period" value={plan.period} />
          <input type="hidden" name="expected" value={plan.upcoming} />
          <input
            type="hidden"
            name="consentVersion"
            value={data.credits.find((row) => row.animal === plan.animal)?.version ?? 'new'}
          />
          <Monthly
            currency={plan.currency}
            editing
            locale={data.locale}
            initial={plan.upcoming}
            allowName={!data.credits.some((row) => row.animal === plan.animal && row.earned)}
          />
          <button class="action">{copy.save}</button>
        </form>
      </details>
    {/if}
    <p>
      {plan.state !== 'active'
        ? stopLabel(data.locale, plan.state, plan.stopKind)
        : plan.grace
          ? t.failed
          : plan.active
            ? t.active
            : coverage[data.locale].overdue} · {plan.grace && plan.state === 'active'
        ? t.grace
        : plan.state === 'active' && plan.active
          ? t.next
          : t.until}
      {when(
        data.locale,
        plan.grace && plan.state === 'active'
          ? plan.grace
          : plan.active && plan.state === 'active'
            ? plan.due
            : plan.paidEnd,
      )}
      {#if plan.state === 'active' && plan.graceEnded}
        · {coverage[data.locale].overdue}{/if}
    </p>
    {#if plan.confirmed}<p>{c.confirmed} · {when(data.locale, plan.confirmed)}</p>{/if}
    <a href={routePrefix() + '/beitrag/' + plan.id}>{t.reference} · {plan.id.slice(-8)}</a>
    <a href={base + '/katzen/' + plan.animal}>{t.updates}</a>
    {#if plan.grace && plan.state === 'active'}<a
        class="action"
        href={base + '/zahlungen/' + plan.id}>{t.refresh}</a
      >{/if}
    {#if billing && plan.state === 'active'}
      {#each ['cancel', 'revoke'] as action (action)}
        <form method="POST">
          <input type="hidden" name="contract" value={plan.id} />
          <ConfirmButton
            label={action === 'cancel' ? t.stop : c.revoke}
            action={action === 'cancel' ? t.confirm : c.confirm}
            locale={data.locale}
            value={action}
            question={(plan.name ?? messages[data.locale].colony) +
              ' · ' +
              plan.location +
              ' — ' +
              c.effect +
              ' ' +
              t.until +
              ' · ' +
              when(data.locale, plan.paidEnd)}
          />
        </form>
      {/each}
    {/if}
  </section>
{:else}<a href={routePrefix() + '/katzen'}>{messages[data.locale].cats}</a>{/each}
{#each data.credits.filter((row) => row.earned || row.display) as row (row.animal)}
  <section class="paper acknowledgement">
    <h2>{copy.public} · {row.label}</h2>
    {#if row.display}
      <strong>{row.display}</strong>
      {#if row.pending}<p>{priceText(copy.pending, row.currency)}</p>{/if}
      <form method="post" action={base + '/patenschaften?/update'}>
        <input type="hidden" name="animal" value={row.animal} />
        <button name="op" value="remove">{copy.remove}</button>
      </form>
    {/if}
    {#if row.earned}
      <details>
        <summary>{row.display ? copy.change : copy.optional}</summary>
        <form method="post" action={base + '/patenschaften?/update'}>
          <input type="hidden" name="animal" value={row.animal} />
          <input type="hidden" name="consentVersion" value={row.version} />
          <PublicName
            currency={row.currency}
            locale={data.locale}
            initial={row.display ?? ''}
            required
          />
          <button class="action" name="op" value="name">{copy.save}</button>
        </form>
      </details>
    {/if}
  </section>
{/each}
{#if 'payments' in data}
  <a href={base + '/wirkung'}>{impact[data.locale].link}</a>
  <h2>{t.history}</h2>
  {#each data.payments as payment (payment)}<p>
      {payment.name ?? (payment.animal ? messages[data.locale].colony : t.association)} · {payment.method}
      · {when(data.locale, payment.booked)} · {money(data.locale, payment.amount, payment.currency)}
    </p>{/each}
  <HistoryLinks next={data.next} />
  <p>{t.total} · {money(data.locale, data.total)}</p>
{:else}
  <a class="action" href={base + '/zahlungen'}>{t.billing}</a>
{/if}

<style>
  summary {
    cursor: pointer;
    color: var(--kh-text-accent);
    padding: 12px 0;
    font-weight: 650;
  }
  .acknowledgement {
    overflow-wrap: anywhere;
  }
  form button {
    margin: 12px 0;
  }
  .animals {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 1.5rem;
  }
  @media (max-width: 760px) {
    .animals {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .animals a {
    box-shadow: var(--kh-shadow-print);
    border-radius: 4px;
    display: grid;
    gap: 8px;
    align-content: start;
    padding: 14px;
  }
  .animals img {
    width: 100%;
    aspect-ratio: 1.4;
    object-fit: cover;
  }
  .animals strong {
    font: 600 var(--kh-size-caption)/1 var(--kh-family-hand);
    color: var(--kh-palette-rose);
  }
  section {
    margin-bottom: 1rem;
  }
  section a {
    display: flex;
    width: fit-content;
  }
  form {
    margin-top: 12px;
  }
</style>
