<script lang="ts">
  import { disclosure } from '$lib/motion/disclosure'
  import { memberCopy } from '$lib/account/member'
  import Icon from '$lib/Icon.svelte'
  import Invitation from './Invitation.svelte'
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
      simulation: boolean
      currency: string
    }
    billing?: boolean
  } = $props()
  const copy = $derived(contributionsCopy[data.locale])
  let a = $derived(memberCopy[data.locale])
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
{#if data.simulation}<small class="simulation">{t.local}</small>{/if}
{#if 'cats' in data}
  {#if !data.cats.length && !data.plans.length && !data.received.length && !data.direct}
    <Invitation
      image="/photos/amber.webp"
      alt="Amber"
      title={a.start}
      text={a.plans}
      href={routePrefix() + '/patenschaft'}
      label={t.sponsor}
    />
  {/if}
  {#if data.cats.length}<div class="animals">
      {#each data.cats as cat (cat.id)}
        <a class="paper" href={base + '/katzen/' + cat.id}>
          {#if cat.photo}<img
              src={mediaURL(cat.photo, false, 480)}
              alt={cat.alt ?? ''}
              lang="de"
            />{/if}
          <strong>{cat.name ?? messages[data.locale].colony} · {cat.location}</strong>
          <span>{cat.active ? t.active : coverage[data.locale].history}</span>
          <b>{t.updates} <Icon name="arrow" size={18} /></b>
        </a>
      {/each}
    </div>{/if}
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
{#if data.plans.length && !billing}<h2>{a.manage}</h2>{/if}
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
      <details {@attach disclosure}>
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
{/each}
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
      <details {@attach disclosure}>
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
  <div class="paper ledger">
    {#each data.payments as payment (payment)}<div class="payment">
        <span>
          {payment.name ?? (payment.animal ? messages[data.locale].colony : t.association)} · {payment.method}
          · {when(data.locale, payment.booked)}</span
        ><strong>{money(data.locale, payment.amount, payment.currency)}</strong>
      </div>{:else}<p>{t.empty}</p>{/each}
    <HistoryLinks next={data.next} />
    <p>{t.total} · <strong>{money(data.locale, data.total)}</strong></p>
  </div>
{:else}
  <a class="member-link" href={base + '/zahlungen'}
    ><Icon name="save" />{t.billing}<Icon name="arrow" /></a
  >
  <a class="member-link" href={base + '/geschenke'}
    ><Icon name="gift" />{gifts[data.locale].mine}<Icon name="arrow" /></a
  >
{/if}

<style>
  .simulation {
    display: block;
    margin-bottom: 16px;
    color: var(--kh-text-secondary);
  }
  .payment {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    border-bottom: 1px solid var(--kh-border-divider);
    padding: 16px 0;
  }
  .payment strong {
    font-variant-numeric: tabular-nums;
  }
  .ledger {
    font-size: 1rem;
  }
  details {
    border-block: 1px solid var(--kh-border-panel);
  }
  details form {
    overflow: clip;
    padding: 4px;
    grid-template-columns: minmax(0, 1fr);
  }
  summary::after {
    content: '+';
    margin-left: auto;
    font-size: 1.55rem;
  }
  details[open] summary::after {
    rotate: 45deg;
  }
  summary {
    display: flex;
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
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    gap: 16px;
    margin-bottom: 1.5rem;
  }
  @media (max-width: 760px) {
    .animals {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .animals a b {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--kh-text-accent);
    font-size: 1rem;
  }
  .animals a span {
    font-size: 1rem;
    color: var(--kh-text-secondary);
  }
  .animals a:only-child {
    grid-template-columns: min(32%, 185px) minmax(0, 1fr);
    align-items: center;
    column-gap: 20px;
  }
  .animals a:only-child img {
    grid-row: 1/4;
    aspect-ratio: 1;
    transform: rotate(-2deg);
  }
  .animals a:only-child:not(:has(img)) {
    grid-template-columns: 1fr;
  }
  .animals a {
    box-shadow: var(--kh-shadow-print);
    border-radius: 18px;
    display: grid;
    gap: 8px;
    align-content: start;
    padding: 14px;
  }
  .animals img {
    width: 100%;
    aspect-ratio: 1.4;
    border-radius: 10px;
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
