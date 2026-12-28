<script lang="ts">
  import { campaignMoney, giving } from '$lib/giving'
  import { journey, appeal, day } from '$lib/journey'
  import { messages, type Locale } from '$lib/i18n'
  import { journal } from '$lib/homeJournal'
  import { homeCopy } from '$lib/homeCopy'
  import Icon from '$lib/Icon.svelte'
  import type { Campaign } from '$lib/server/content/campaigns'
  import '$lib/motion/appeal.css'
  let {
    campaign: c,
    locale: l,
    settings,
    preview = false,
  }: {
    campaign: Campaign
    locale: Locale
    settings: { prefix: string; currency: string; eurRate: number | null }
    preview?: boolean
  } = $props()
  const item = $derived(appeal(c, l, settings.prefix))
  const j = $derived(journey[l]),
    t = $derived(messages[l]),
    note = $derived(journal[l]),
    copy = $derived(homeCopy[l])
</script>

<article class="current" id={preview ? undefined : 'hauptaktion'}>
  <div class={['feature', { illustrated: !!item.src }]}>
    {#if item.src}<figure>
        <img
          src={preview ? item.src + '?preview=1' : item.src}
          alt={item.alt ?? ''}
          lang={item.lang}
        />
      </figure>{/if}
    <div class="description">
      <small><b>{j.project}</b>{item.lang !== l ? ' · ' + t.fallback : ''}</small>
      <h2 lang={item.lang}>{item.title}</h2>
      <p lang={item.demo ? l : item.lang}>{item.demo ? note.winter : item.purpose}</p>
      <small>{giving[l].by} {day(c, l)}{item.demo ? ' · ' + j.demo : ''}</small>
    </div>
    <div class="target">
      <div>
        <strong>{campaignMoney(l, c.total, settings)}</strong>
        <span>{giving[l].goal} {campaignMoney(l, c.target, settings)}</span>
      </div>
      <div
        class="appeal-track"
        role="progressbar"
        aria-label={giving[l].goal}
        aria-valuenow={Math.round(Math.min(100, (100 * c.total) / c.target))}
        style:--raised={Math.min(100, (100 * c.total) / c.target) + '%'}
      >
        <div><span><Icon name="paw" size={16} /></span></div>
      </div>
      {#if c.total > 0}<small class="thanks"
          >{c.total >= c.target ? note.reached : copy.thanks}</small
        >{/if}
      {#if preview}<span class="action">{j.give}</span>{:else}
        <a class="action" href={item.href}>{item.demo ? copy.shelter : j.give}</a>{/if}
    </div>
  </div>
</article>

<style>
  .current {
    container-type: inline-size;
    background: var(--kh-surface-private);
    border-radius: 26px;
    overflow-wrap: anywhere;
  }
  .feature {
    display: grid;
    align-items: center;
    padding: clamp(20px, 4cqw, 52px);
    gap: 24px 6%;
    grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  }
  .illustrated {
    grid-template-columns: 39% minmax(0, 1fr);
  }
  figure {
    grid-row: span 2;
    margin: 0;
    transform: rotate(-3deg);
    border: clamp(6px, 1cqw, 12px) solid var(--kh-surface-photo);
    box-shadow: var(--kh-shadow-print);
  }
  figure img {
    display: block;
    width: 100%;
    aspect-ratio: 1.28;
    object-fit: cover;
  }
  .description small {
    display: block;
    font-size: var(--kh-size-label);
    color: var(--kh-text-secondary);
  }
  .description b {
    color: var(--kh-text-accent);
  }
  .description h2 {
    font:
      400 var(--kh-size-section)/1.12 Georgia,
      serif;
    letter-spacing: -0.04em;
    margin: 10px 0 14px;
    text-wrap: balance;
  }
  .description p {
    margin: 0 0 14px;
    max-width: 56ch;
    line-height: 1.55;
    font-size: var(--kh-size-reading);
    text-wrap: pretty;
  }
  .target > div:first-child {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 12px;
    flex-wrap: wrap;
    font-size: var(--kh-size-body);
  }
  .target strong {
    font-size: var(--kh-size-heading);
  }
  .thanks {
    display: block;
    text-align: center;
    color: var(--kh-text-accent);
    font: 600 var(--kh-size-heading)/1.2 var(--kh-family-hand);
    margin-bottom: 12px;
  }
  .target .action {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: var(--kh-size-body);
    min-height: 48px;
    width: 100%;
    padding: 12px 18px;
  }
  @container (max-width:850px) {
    .feature {
      grid-template-columns: minmax(0, 1fr);
    }
    .illustrated {
      grid-template-columns: 34% minmax(0, 1fr);
    }
    figure {
      grid-row: auto;
    }
    .target {
      grid-column: 1/-1;
    }
  }
  @container (max-width:590px) {
    .illustrated {
      grid-template-columns: minmax(0, 1fr);
    }
    figure {
      margin: 6px auto;
      width: 95%;
      max-width: 380px;
    }
    figure img {
      aspect-ratio: 1.65;
    }
  }
</style>
