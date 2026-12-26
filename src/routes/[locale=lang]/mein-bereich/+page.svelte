<script lang="ts">
  import { navigating } from '$app/state'
  import { mediaURL } from '$lib/profile'
  import { messages } from '$lib/i18n'
  import { giving, money, when } from '$lib/giving'
  import { impact } from '$lib/impact'
  import { gifts } from '$lib/donations/gifts'
  import { coverage } from '$lib/account/coverage'
  import { questions } from '$lib/account/questions'
  import Icon from '$lib/Icon.svelte'
  import { copyFor } from '$lib/account/updates'
  import Update from '$lib/components/account/Update.svelte'
  import Direct from '$lib/components/account/Direct.svelte'
  let { data, form } = $props()
  let l = $derived(data.locale),
    base = $derived(data.prefix + '/mein-bereich'),
    cat = $derived(data.selected),
    m = $derived(messages[l]),
    t = $derived(giving[l])
  let r = $derived(data.reply)
  let labels = $derived(
    l === 'en'
      ? [
          'Your cats',
          'Get started',
          'Who would you like to meet?',
          'Save your favourite cats to find them again on any device.',
          'Timeline',
          'Your messages',
          'Profile',
          'News from',
        ]
      : l === 'el'
        ? [
            'Οι γάτες σου',
            'Ξεκίνημα',
            'Ποια γάτα θέλεις να γνωρίσεις;',
            'Αποθήκευσε τις αγαπημένες σου γάτες για να τις βρίσκεις σε κάθε συσκευή.',
            'Ιστορικό',
            'Τα μηνύματά σου',
            'Προφίλ',
            'Νέα από',
          ]
        : [
            'Deine Katzen',
            'Dein Start',
            'Wen möchtest du kennenlernen?',
            'Merke dir deine Lieblingskatzen. So findest du sie auf jedem Gerät wieder.',
            'Zum Verlauf',
            'Deine Nachrichten',
            'Profil ergänzen',
            'Neues von',
          ],
  )
</script>

<Direct {data} overview problem={form?.directError} />
{#if data.plans.some((p) => p.grace && !p.graceEnded && p.state === 'active')}<a
    class="action"
    href={base + '/zahlungen'}>{t.billing} · {t.retry}</a
  >{/if}
<div class="grid">
  <section>
    {#if !navigating.to}
      <div id="updates">
        {#if cat}
          <div class="feature">
            {#if data.post?.image}
              <img
                src={'/api/updates/' + data.post.id}
                lang={copyFor(data.post.content, l).language}
                alt={copyFor(data.post.content, l).alt}
              />
            {:else if !data.post?.video && cat.photo}<img
                src={mediaURL(cat.photo, false, 1200)}
                alt={cat.alt ?? ''}
              />{/if}
            <div>
              <small>{cat.location}</small>
              <h2>{labels[7]} <em>{cat.name ?? m.colony}</em></h2>
              {#if data.post}<Update post={data.post} locale={l} separateImage />{:else}<p>
                  {cat.active ? t.empty : coverage[l].ended}
                </p>{/if}
              <a class="action" href={base + '/katzen/' + cat.id}>{labels[4]}</a>
              {#if data.post}<a class="detail" href={base + '/nachrichten/' + data.post.id}
                  >{t.updates}</a
                >{/if}
            </div>
          </div>
        {:else}
          <div class="feature">
            <img src="/photos/cali.webp" alt="Cali" width="600" height="800" />
            <div>
              <h2>
                {#if l.startsWith('de')}Wen möchtest du <em>kennenlernen?</em
                  >{:else}{labels[2]}{/if}
              </h2>
              <p>{labels[3]}</p>
              <a class="action" href={data.prefix + '/katzen'}>{m.cats}</a>
            </div>
          </div>
        {/if}
      </div>
      {#if r}
        <h2>{labels[5]}</h2>
        <a class="row" href={base + '/fragen/' + r.animal + '/' + r.id}
          ><Icon name="chat" /><span
            >{r.name ?? m.colony} · {r.location}<small
              >{questions[l].answered} · {when(l, r.updated)}</small
            ></span
          ></a
        >
      {/if}
    {/if}
  </section>
  <aside>
    <div class="paper">
      <h2>{cat ? labels[0] : labels[1]}</h2>
      {#each data.cats as c (c.id)}
        <a class="row cat" href={base + '/katzen/' + c.id}>
          {#if c.photo}<img src={mediaURL(c.photo, false, 480)} alt="" />{/if}
          <span>{c.name ?? m.colony}<small>{c.location}</small></span><b
            >{c.active ? t.active : coverage[l].history}</b
          ></a
        >
      {/each}
      {#if !cat}
        {#each data.saved as c (c.id)}<a class="row" href={data.prefix + '/katzen/' + c.id}
            ><Icon name="heart" />{c.name ?? m.colony} · {c.location}</a
          >{/each}
        <a class="row" href={base + '/konto?profile=1'}><Icon name="person" />{labels[6]}</a>
      {/if}
      <a class="row" href={base + '/favoriten'}
        ><Icon name="heart" />{m.saved} {data.saved[0]?.total ?? ''}</a
      >
      {#if data.gift}<a class="row" href={base + '/geschenke'}>{gifts[l].mine}</a>{/if}
    </div>
    {#if data.total}<a class="row impact" href={base + '/wirkung'}
        >{impact[l].link} · {money(l, data.total)}</a
      >{/if}
  </aside>
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
    gap: 32px;
  }
  .feature {
    display: flex;
    align-items: center;
    background: var(--kh-palette-postcard);
    border-radius: 24px;
    overflow: hidden;
    margin-bottom: 24px;
  }
  .feature .action {
    width: auto;
    padding-inline: 20px;
  }
  .feature > img {
    width: 47%;
    height: auto;
    align-self: stretch;
    object-fit: cover;
    aspect-ratio: 3/4;
  }
  .feature > div {
    padding: clamp(18px, 2vw, 32px);
    min-width: 0;
    width: 100%;
  }
  .feature > img + div {
    width: 53%;
  }
  .feature :global(article) {
    background: transparent;
    padding: 0;
    box-shadow: none;
  }
  h2,
  h2 em {
    font-size: clamp(26px, 2.4vw, 36px);
  }
  .paper {
    padding: 20px;
  }
  .row {
    display: flex;
    align-items: center;
    width: 100%;
    padding: 14px 0;
    gap: 14px;
    font-weight: 800;
    border-bottom: 1px solid var(--kh-palette-sage);
  }
  .row:last-child {
    border: none;
  }
  .row span {
    flex: 1;
  }
  .row img {
    width: 52px;
    height: 52px;
    object-fit: cover;
    border-radius: 14px;
  }
  small {
    display: block;
    font-weight: 600;
  }
  b,
  .impact {
    background: var(--kh-palette-mist);
    border-radius: 14px;
    padding: 4px 10px;
    font-size: 0.875rem;
  }
  .impact {
    padding: 20px;
    margin-top: 18px;
  }
  .detail {
    margin-left: 12px;
    color: var(--kh-palette-rose);
  }
  @container (max-width:860px) {
    .grid {
      grid-template-columns: 100%;
      gap: 16px;
    }
  }
  @container (max-width:560px) {
    .feature {
      display: block;
    }
    .feature .action {
      width: auto;
      padding-inline: 20px;
    }
    .feature > img {
      width: 100%;
      height: 170px;
    }
    .feature > img + div {
      width: 100%;
    }
  }
</style>
