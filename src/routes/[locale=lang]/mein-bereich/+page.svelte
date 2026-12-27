<script lang="ts">
  import { memberCopy } from '$lib/account/member'
  import Invitation from '$lib/components/account/Invitation.svelte'
  import { revealTab } from '$lib/navigation/tabMotion'
  import { mediaURL, placeholderIcon } from '$lib/profile'
  import { messages } from '$lib/i18n'
  import { giving, money, when } from '$lib/giving'
  import { impact } from '$lib/impact'
  import { gifts } from '$lib/donations/gifts'
  import { coverage } from '$lib/account/coverage'
  import { questions } from '$lib/account/questions'
  import Icon from '$lib/Icon.svelte'

  import Update from '$lib/components/account/Update.svelte'
  import Direct from '$lib/components/account/Direct.svelte'
  let { data, form } = $props()
  let l = $derived(data.locale),
    base = $derived(data.prefix + '/mein-bereich'),
    cat = $derived(data.selected),
    m = $derived(messages[l]),
    t = $derived(giving[l])
  let r = $derived(data.reply)
  let a = $derived(memberCopy[l])
  let saved = $derived(data.saved[0])
  let name = $derived(data.displayName?.trim())
  let hello = $derived(
    l === 'en'
      ? ['Hello,', 'Welcome', 'back!']
      : l === 'el'
        ? ['Γεια σου,', 'Καλώς', 'ήρθες!']
        : ['Hallo,', 'Schön, dass du', 'da bist!'],
  )
  let labels = $derived(
    l === 'en'
      ? {
          start: 'Get started',
          meet: 'Who would you like to meet?',
          timeline: 'Timeline',
          messages: 'Your messages',
          profile: 'Profile',
          news: 'News from',
        }
      : l === 'el'
        ? {
            start: 'Ξεκίνημα',
            meet: 'Ποια γάτα θέλεις να γνωρίσεις;',
            timeline: 'Ιστορικό',
            messages: 'Τα μηνύματά σου',
            profile: 'Προφίλ',
            news: 'Νέα από',
          }
        : {
            start: 'Dein Start',
            meet: 'Wen möchtest du kennenlernen?',
            timeline: 'Zum Verlauf',
            messages: 'Deine Nachrichten',
            profile: 'Profil ergänzen',
            news: 'Neues von',
          },
  )
</script>

<div class="welcome">
  <h1>{name ? hello[0] : hello[1]} <em>{name ? name + '!' : hello[2]}</em></h1>
  <a class="favourites" href={base + '/favoriten'}>
    <Icon name="heart" size={19} />{m.saved}
    {#if saved}<span>{saved.total}</span>{/if}
  </a>
</div>
<Direct {data} overview problem={form?.directError} />
{#if data.grace}<a class="action grace" href={base + '/zahlungen'}>{t.billing} · {t.refresh}</a
  >{/if}
{#if r}
  <a class="reply member-link" href={base + '/fragen/' + r.animal + '/' + r.id}>
    <Icon name="mail" /><span
      >{labels.messages} · {r.name ?? m.colony} · {r.location}<small
        >{questions[l].answered} · {when(l, r.updated)}</small
      ></span
    ><Icon name="arrow" />
  </a>
{/if}
<div class="member-columns">
  <section>
    {#if data.cats.length > 1}
      <div class="picker">
        {#each data.cats as c (c.id)}
          <a
            class="cat row"
            href={base + '?cat=' + c.id}
            aria-current={c.id === cat?.id ? 'true' : undefined}
            data-sveltekit-noscroll
            data-sveltekit-keepfocus
          >
            {#if c.photo}<img src={mediaURL(c.photo, false, 480)} alt="" />{:else}<Icon
                name="paw"
              />{/if}
            <span>{c.name ?? m.colony}<small>{c.location}</small></span>
          </a>
        {/each}
      </div>
    {/if}
    {#key cat?.id}
      <div
        id="updates"
        {@attach (node) => {
          if (data.cats.length > 1) revealTab(node)
        }}
      >
        {#if cat}
          <div class="feature paper soft">
            <div class="storyhead">
              {#if cat.photo}<img src={mediaURL(cat.photo, false, 480)} alt={cat.alt ?? ''} />{/if}
              <div>
                <small>{cat.location} · {cat.active ? t.active : coverage[l].history}</small>
                <h2>{data.post ? labels.news : ''} <em>{cat.name ?? m.colony}</em></h2>
              </div>
            </div>
            {#if data.post}
              <Update post={data.post} locale={l} />
            {:else}<p>{cat.active ? a.waiting : coverage[l].ended}</p>{/if}
            <div class="actions">
              {#if data.post}<a class="action" href={base + '/nachrichten/' + data.post.id}
                  >{data.post.personal ? a.note : t.updates} <Icon name="arrow" size={18} /></a
                >{/if}
              <a class={{ action: !data.post }} href={base + '/katzen/' + cat.id}
                >{labels.timeline}</a
              >
              {#if cat.ask}<a href={base + '/fragen/' + cat.id}
                  ><Icon name="chat" size={18} />{questions[l].ask}</a
                >{/if}
            </div>
          </div>
        {:else if saved}
          <Invitation
            title={(saved.name ?? m.colony) + ' · ' + saved.location}
            text={a.saved}
            image={saved.photo ? mediaURL(saved.photo, false, 480) : placeholderIcon}
            alt={saved.alt ?? ''}
            href={data.prefix + '/katzen/' + saved.id}
            label={a.visit}
          />
        {:else}
          <Invitation
            title={labels.meet}
            text={a.invite}
            href={data.prefix + '/katzen'}
            label={a.explore}
          />
        {/if}
      </div>
    {/key}
  </section>
  <aside>
    {#if data.total > 0}
      <a class="paper sage impact" href={base + '/wirkung?period=all'}
        ><em>{a.thanks}</em><span
          >{impact[l].link} · {money(l, data.total)} <Icon name="arrow" size={18} /></span
        ></a
      >
    {/if}
    <div class="paper">
      <h2>{cat ? a.support : labels.start}</h2>
      {#if cat}<a class="member-link" href={base + '/patenschaften'}
          ><Icon name="paw" />{t.plans}<Icon name="arrow" size={17} /></a
        >{/if}
      {#if !cat && !name}<a class="member-link" href={base + '/konto?profile=1'}
          ><Icon name="person" />{labels.profile}<Icon name="arrow" size={17} /></a
        >{/if}
      {#if !cat}<a class="member-link" href={data.prefix + '/patenschaft'}
          ><Icon name="paw" />{t.sponsor}<Icon name="arrow" size={17} /></a
        >{/if}
      {#if data.gift}<a class="member-link" href={base + '/geschenke'}
          ><Icon name="gift" />{gifts[l].mine}<Icon name="arrow" size={17} /></a
        >{/if}
      <a class="member-link" href={base + '/zahlungen'}
        ><Icon name="save" />{t.billing}<Icon name="arrow" size={17} /></a
      >
    </div>
  </aside>
</div>

<style>
  .welcome {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px 20px;
    margin-bottom: 20px;
  }
  .welcome h1 {
    margin: 0;
    overflow-wrap: anywhere;
    min-width: 0;
  }
  .favourites {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 16px;
    border-radius: 28px;
    background: var(--kh-surface-selected);
    color: var(--kh-text-accent);
    font-size: 1rem;
    font-weight: 800;
    text-decoration: none;
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .favourites span {
    background: var(--kh-surface-raised);
    color: var(--kh-text-accent);
    padding: 1px 7px;
    border-radius: 20px;
  }
  .favourites:is(:hover, :focus-visible) {
    background: var(--kh-palette-berry);
    color: white;
  }
  .grace,
  .reply {
    margin-bottom: 20px;
  }
  .reply {
    background: var(--kh-surface-private);
    padding: 14px 20px;
  }
  .picker,
  .actions,
  .storyhead,
  .cat,
  .impact span {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .picker,
  .actions {
    flex-wrap: wrap;
    font-size: 1rem;
  }
  .picker {
    margin-bottom: 18px;
  }
  .cat {
    padding: 8px 14px;
    border: 1px solid var(--kh-border-panel);
    border-radius: 20px;
    background: white;
    line-height: 1.28;
  }
  .cat[aria-current] {
    background: var(--kh-surface-selected);
    border-color: var(--kh-border-selected);
  }
  .cat img,
  .storyhead img {
    width: 46px;
    height: 46px;
    object-fit: cover;
    border-radius: 50%;
  }
  small {
    display: block;
    color: var(--kh-text-secondary);
    font-weight: 550;
  }
  .storyhead {
    gap: 20px;
    margin-bottom: 18px;
  }
  .storyhead img {
    width: 78px;
    height: 78px;
    border: 4px solid white;
    box-shadow: var(--kh-shadow-print);
    transform: rotate(-4deg);
    border-radius: 10px;
  }
  h2 {
    margin: 0;
  }
  h2 em,
  .impact em {
    font-size: clamp(29px, 3vw, 40px);
  }
  .feature :global(article) {
    padding: 0;
    box-shadow: none;
    background: none;
    border: 0;
  }
  .feature :global(article .text p:last-child) {
    display: -webkit-box;
    line-clamp: 5;
    -webkit-line-clamp: 5;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .feature :global(.metadata strong) {
    display: none;
  }
  .actions {
    margin-top: 16px;
    gap: 8px 20px;
  }
  .actions a {
    gap: 8px;
    color: var(--kh-text-accent);
  }
  .actions .action {
    width: fit-content;
    padding-inline: 20px;
    color: white;
  }
  aside {
    display: grid;
    gap: 18px;
  }
  aside .member-link {
    border-bottom: 1px solid var(--kh-border-divider);
    border-radius: 0;
  }
  aside .member-link:last-child {
    border: 0;
  }
  .impact {
    display: grid;
    gap: 12px;
  }
  .impact span {
    justify-content: space-between;
    font-size: 1rem;
  }
  @container (max-width:800px) {
    aside {
      grid-template-columns: repeat(auto-fit, minmax(min(290px, 100%), 1fr));
      align-items: start;
    }
  }
</style>
