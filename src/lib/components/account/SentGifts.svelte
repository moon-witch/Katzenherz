<script lang="ts">
  import type { sentGifts } from '$lib/server/payments/sent'
  import type { Locale } from '$lib/i18n'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import GiftCard from '$lib/components/giving/GiftCard.svelte'
  import { gifts } from '$lib/donations/gifts'
  import { money } from '$lib/giving'

  let {
    data,
  }: { data: { items: Awaited<ReturnType<typeof sentGifts>>; locale: Locale; prefix: string } } =
    $props()
  let t = $derived(gifts[data.locale])
</script>

<div class="sent">
  <h2 id="geschenke">{t.mine}</h2>
  {#if data.items.length}<a href={data.prefix + '/schenken'}>{t.give}</a>{/if}
  {#each data.items as item (item.id)}
    <section class="split">
      <div><GiftCard card={item} locale={data.locale} download /></div>
      <div class="paper">
        <h2>{item.name}</h2>
        <p>{money(data.locale, item.rappen, item.currency)} · {t.once}</p>
        <p>{item.expired ? t.expired : item.claimed ? t.claimed : t[item.delivery]}</p>
        {#if item.link}<label>{t.link}<input readonly value={item.link} /></label>
          <p>{t.share}</p>{/if}
        {#if item.replaceable}
          <form method="POST" action={data.prefix + '/mein-bereich/patenschaften?/replaceGift'}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="generation" value={item.generation} />
            <ConfirmButton
              label={t.replace}
              question={item.name + ' · ' + t.confirm + '?'}
              value="yes"
              locale={data.locale}
            />
          </form>
        {/if}
      </div>
    </section>
  {:else}<p>
      {data.locale === 'en'
        ? 'You haven’t given a sponsorship yet.'
        : data.locale === 'el'
          ? 'Δεν έχεις χαρίσει αναδοχή ακόμη.'
          : 'Du hast noch keine Patenschaften verschenkt.'}
    </p>
    <a class="action" href={data.prefix + '/schenken'}>{t.give}</a>{/each}
</div>

<style>
  .sent {
    padding-top: 18px;
    border-top: 1px solid var(--kh-border-divider);
    margin-top: 28px;
  }
  .sent .action {
    width: fit-content;
    padding-inline: 24px;
  }

  .split {
    margin: 1rem 0;
  }
  .split > * {
    min-width: 0;
    width: 100%;
  }
</style>
