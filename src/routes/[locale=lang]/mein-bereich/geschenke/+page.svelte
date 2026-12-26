<script lang="ts">
  import Invitation from '$lib/components/account/Invitation.svelte'
  import { memberCopy } from '$lib/account/member'
  import ConfirmButton from '$lib/components/common/ConfirmButton.svelte'
  import GiftCard from '$lib/components/giving/GiftCard.svelte'
  import { gifts } from '$lib/donations/gifts'
  import { money } from '$lib/giving'
  import { messages } from '$lib/i18n'
  let { data } = $props()
  let t = $derived(gifts[data.locale])
</script>

<div class="finance">
  <a href={data.prefix + '/mein-bereich'}>← {messages[data.locale].login}</a>
  <h1>
    {#if data.locale.startsWith('de')}Meine <em>Geschenke</em>{:else}{t.mine}{/if}
  </h1>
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
          <form method="POST">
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
  {:else}<Invitation
      image="/photos/pirate.webp"
      alt="Pirate"
      title={t.give}
      text={memberCopy[data.locale].gift}
      href={data.prefix + '/schenken'}
      label={t.give}
    />{/each}
</div>

<style>
  .split {
    margin: 1rem 0;
  }
  .split > * {
    min-width: 0;
    width: 100%;
  }
</style>
