<script lang="ts">
  import PaymentSoon from '$lib/components/giving/PaymentSoon.svelte'
  import HistoryLinks from './HistoryLinks.svelte'
  import { directCopy } from '$lib/direct'
  import { minimum } from '$lib/contribution'
  import { money } from '$lib/giving'
  import { routePrefix } from '$lib/routePrefix'
  import type { Locale } from '$lib/i18n'
  import type { memberRecord } from '$lib/server/supporters/direct'
  let {
    data,
    overview = false,
    problem = false,
  }: {
    data: {
      direct: Awaited<ReturnType<typeof memberRecord>>
      locale: Locale
      currency: string
      simulation?: boolean
    }
    overview?: boolean
    problem?: boolean
  } = $props()
  const d = $derived(data.direct)
  const base = $derived(routePrefix())
  const t = $derived(directCopy(data.locale))
  const date = (day: string) =>
    new Date(day + 'T12:00Z').toLocaleDateString(data.locale, { timeZone: 'Europe/Zurich' })
</script>

{#if d || problem}
  <section id="direct" class="paper direct">
    {#if problem}<p role="alert">{t.problem}</p>{/if}
    {#if d?.pending}
      <h2>{t.subject}</h2>
      <p>{t.welcome}</p>
      <p>{t.unchanged}</p>
      <form method="post" action={base + '/mein-bereich?/connect'}>
        <input type="hidden" name="version" value={d.version} />
        <button class="action">{t.accept}</button>
      </form>
    {:else if d}
      {#if overview}
        {#if d.recent}<h2>
            {data.locale === 'en'
              ? 'So glad you’re here!'
              : data.locale === 'el'
                ? 'Χαιρόμαστε που είσαι εδώ!'
                : 'Schön, dass du da bist!'} ♡
          </h2>
          {#if !d.terms.some((term) => term.switched)}<p>{t.unchanged}</p>{/if}
          {#each d.terms as term (term.animal)}
            <p>
              <a href={base + '/mein-bereich/katzen/' + term.animal}
                >{term.label} · {t.since}
                {date(term.starts)}{term.ends ? ' – ' + date(term.ends) : ''} →</a
              >
            </p>
          {/each}{/if}
        <a href={base + '/mein-bereich/zahlungen'}>{d.terms.length ? t.plans : t.history} →</a>
      {:else}
        {#if d.terms.length}<h2>{t.plans}</h2>
          {#each d.terms as term (term.animal)}
            <div class="term">
              <a href={base + '/mein-bereich/katzen/' + term.animal}>{term.label}</a>
              <span
                >{money(data.locale, term.amount)}
                {t.month} · {t.since}
                {date(term.starts)}
                {term.ends ? t.until + ' ' + date(term.ends) : ''}</span
              >
              {#if term.switched}{t.switched}
              {:else if term.status === 'pending' || term.status === 'review'}{t.pending}
              {:else if term.available}
                <p>{t.unchanged}</p>
                {#if data.simulation}<a href={base + '/patenschaft/' + term.animal}
                    >{t.switch} · {money(
                      data.locale,
                      Math.max(minimum, term.amount),
                      data.currency,
                    )} →</a
                  >{:else}<PaymentSoon locale={data.locale} kind="switch" />{/if}
              {/if}
            </div>
          {/each}
        {/if}
        {#if d.history.length}
          <h2>{t.history}</h2>
          <div class="transfers">
            {#each d.history as item, i (i)}<p>
                {date(item.date)} · <strong>{money(data.locale, item.amount)}</strong>
                {item.purpose}
              </p>{/each}
          </div>
        {/if}
        <HistoryLinks next={d.next} param="transfer" />
      {/if}
    {/if}
    {#if !overview || d?.pending || problem}<a href={base + '/mein-bereich/fragen?compose=team'}
        >{t.contact} →</a
      >{/if}
  </section>
{/if}

<style>
  .transfers {
    width: 100%;
    max-height: 17rem;
    overflow: auto;
  }
  .transfers p {
    padding: 10px 0;
    border-bottom: 1px solid var(--kh-border-divider);
  }

  .direct,
  .term {
    display: grid;
    gap: 12px;
    justify-items: start;
    overflow-wrap: anywhere;
  }
  .direct {
    margin-bottom: 20px;
    background: var(--kh-palette-mist);
  }
  .direct :is(h2, p) {
    margin: 0;
  }
  .term {
    gap: 5px;
  }
</style>
