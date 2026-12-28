<script lang="ts">
  import { memberCopy } from '$lib/account/member'
  import { inbox } from '$lib/account/inbox'
  import { association } from '$lib/association'
  import Icon from '$lib/Icon.svelte'
  import { messages } from '$lib/i18n'
  import { questions } from '$lib/account/questions'
  import { giving, when } from '$lib/giving'
  let { data } = $props()
  let a = $derived(memberCopy[data.locale])
  let t = $derived(questions[data.locale]),
    base = $derived(data.prefix + '/mein-bereich')
</script>

<h1>
  {#if data.locale.startsWith('de')}Deine <em>Nachrichten</em>{:else}{data.locale === 'en'
      ? 'Messages'
      : 'Μηνύματα'}{/if}
</h1>
<p class="member-lead">{inbox[data.locale].intro}</p>
<a class="member-link soft compose" href={data.prefix + '/kontakt'}
  ><Icon name="mail" />{inbox[data.locale].write}<Icon name="arrow" /></a
>
<div class="member-columns">
  <div>
    <section class="paper">
      <h2>{t.list}</h2>
      <p><Icon name="lock" size={17} />{t.privacy}</p>
      {#each data.items as item (item.id)}
        <a
          class="member-link"
          href={base + '/fragen/' + (item.animal ?? 'kontakt') + '/' + item.id}
        >
          <Icon name="chat" /><span
            >{item.topic
              ? inbox[data.locale].contact + ' · ' + association[data.locale].form[item.topic]
              : (item.name ?? messages[data.locale].colony) + ' · ' + item.location}<small
              >{item.closed ? t.closed : item.answered ? t.answered : t.open} · {when(
                data.locale,
                item.updated,
              )}</small
            ></span
          ><Icon name="arrow" />
        </a>
      {:else}<p>{t.empty}</p>{/each}
    </section>
    {#if data.notes.length}
      <section class="paper soft">
        <h2>{a.mail}</h2>
        {#each data.notes as n (n.id)}
          <a class="member-link" href={base + '/nachrichten/' + n.id}>
            <Icon name="mail" /><span
              >{n.name ?? messages[data.locale].colony} · {n.location}<small
                >{a.note} · {when(data.locale, n.published)}</small
              ></span
            ><Icon name="arrow" />
          </a>
        {/each}
      </section>
    {/if}
  </div>
  <aside>
    {#if data.cats.length}
      <div class="paper sage">
        <h2>{t.new}</h2>
        <p>{a.ask}</p>
        {#each data.cats as cat (cat.id)}
          <a class="member-link" href={base + '/fragen/' + cat.id}
            ><Icon name="paw" />{cat.name ?? messages[data.locale].colony} · {cat.location}<Icon
              name="arrow"
            /></a
          >
        {/each}
      </div>
    {:else if !data.items.length && !data.notes.length}
      <div class="paper soft">
        <h2>{a.start}</h2>
        <p>{a.plans}</p>
        <a class="member-link" href={data.prefix + '/katzen'}>{a.explore}<Icon name="arrow" /></a>
      </div>
    {/if}
    <a class="member-link" href={base + '/benachrichtigungen'}
      ><Icon name="settings" />{giving[data.locale].preferences}<Icon name="arrow" /></a
    >
  </aside>
</div>

<style>
  .compose.member-link {
    width: fit-content;
    gap: 14px;
    min-height: 44px;
    margin-bottom: 18px;
    padding-inline: 16px;
  }

  section + section {
    margin-top: 20px;
  }
  .member-link + .member-link {
    border-top: 1px solid var(--kh-border-divider);
    border-radius: 0;
  }
  section p {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 1rem;
    color: var(--kh-text-secondary);
  }
</style>
