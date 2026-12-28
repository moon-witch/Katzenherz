<script lang="ts">
  import { messages } from '$lib/i18n'
  import { localStory } from '$lib/editorial/story'
  import { money, campaignMoney } from '$lib/giving'
  import { impact } from '$lib/impact'
  import { copyFor } from '$lib/account/updates'
  import Direct from '$lib/components/account/Direct.svelte'
  import Icon from '$lib/Icon.svelte'
  let { data, form } = $props()
  let l = $derived(data.locale),
    base = $derived(data.prefix + '/mein-bereich'),
    m = $derived(messages[l]),
    saved = $derived(data.saved[0]),
    name = $derived(data.displayName?.trim())
  const examples = [50, 1500, 3500, 15000]
  let labels = $derived(
    l === 'en'
      ? [
          'Thank you',
          'Your donations so far',
          'What that could cover',
          'A bowl of food',
          'Flea protection',
          'A vet visit',
          'An operation',
          'Illustrative costs. Each line uses your whole donation separately.',
          'News from',
          'Donations and terms',
        ]
      : l === 'el'
        ? [
            'Ευχαριστούμε',
            'Οι δωρεές σου',
            'Τι θα μπορούσαν να καλύψουν',
            'Ένα μπολ τροφή',
            'Αντιπαρασιτική αγωγή',
            'Επίσκεψη στον κτηνίατρο',
            'Επέμβαση',
            'Ενδεικτικά ποσά. Κάθε γραμμή υπολογίζεται χωριστά.',
            'Νέα από',
            'Δωρεές και διάρκεια',
          ]
        : [
            'Danke',
            'Bisher hast du gespendet',
            'Was du möglich machst',
            'Ein Napf Futter',
            'Flohschutz',
            'Ein Tierarztbesuch',
            'Eine Operation',
            'Beispielkosten zur Orientierung. Jede Zeile zeigt, wie weit dein gesamter Beitrag für diesen einen Zweck reichen könnte.',
            'Neues von',
            'Spenden und Laufzeiten',
          ],
  )
  const copy = $derived(data.post ? copyFor(data.post.content, l) : null)
</script>

<div class="welcome">
  <h1>
    {data.total > 0
      ? labels[0]
      : l === 'en'
        ? 'Welcome'
        : l === 'el'
          ? 'Καλώς ήρθες'
          : 'Willkommen'}{#if name}, <em>{name}</em>{/if}!
  </h1>
  <a class="favourites" href={base + '/favoriten'}>
    <Icon name="heart" size={19} />{m.saved}
    {#if saved}<span>{saved.total}</span>{/if}
  </a>
</div>
<Direct {data} overview problem={form?.directError} />

<div class="member-columns">
  <section class="paper soft amount">
    {#if data.total > 0}<p>{labels[1]}</p>
      <strong>{money(l, data.total)}</strong>
      <p>
        {l === 'en'
          ? 'Thank you for helping us fill bowls and care for sick cats.'
          : l === 'el'
            ? 'Ευχαριστούμε που μας βοηθάς να γεμίζουμε τα μπολ και να φροντίζουμε τις άρρωστες γάτες.'
            : 'Danke, dass du an unserer Seite bist. Mit deiner Hilfe füllen wir die Näpfe und bringen kranke Katzen zum Tierarzt.'}
      </p>
    {:else}
      <h2>
        {l === 'en'
          ? 'Good to have you here'
          : l === 'el'
            ? 'Χαιρόμαστε που είσαι εδώ'
            : 'Schön, dass du da bist!'}
      </h2>
      <p>
        {l === 'en'
          ? 'Once your first donation is confirmed, you’ll see your total here.'
          : l === 'el'
            ? 'Μόλις επιβεβαιωθεί η πρώτη σου δωρεά, εδώ θα βλέπεις το σύνολο.'
            : 'Sobald deine erste Spende bestätigt ist, siehst du hier, wie viel du schon für die Katzen gespendet hast.'}
      </p>
      <a href={data.prefix + '/helfen'}
        >{l === 'en' ? 'How to help' : l === 'el' ? 'Πώς να βοηθήσεις' : 'So kannst du helfen'} →</a
      >
    {/if}
    <small>{impact[l].together}</small>
    <a class="impact" href={base + '/zahlungen?period=all'}>{labels[9]} →</a>
  </section>
  <section class="paper">
    <h2>{labels[2]}</h2>
    {#each examples as cost, i (cost)}
      <div class="equivalent">
        <Icon name={i === 0 ? 'bowl' : i === 1 ? 'paw' : i === 2 ? 'care' : 'heart'} /><span
          >{labels[i + 3]}<small> ~ {money(l, cost)}</small></span
        >{#if data.total > 0}<b
            >{new Intl.NumberFormat(l, { maximumFractionDigits: 2 }).format(data.total / cost)} ×</b
          >{/if}
      </div>
    {/each}
    <small
      >{data.total > 0
        ? labels[7]
        : l === 'en'
          ? 'Illustrative costs'
          : l === 'el'
            ? 'Ενδεικτικά ποσά'
            : 'Beispielkosten zur Orientierung'}</small
    >
  </section>
</div>
{#if data.post && copy}
  <section class="paper sage news" id="updates">
    <h2>{labels[8]} <em>{data.post.name ?? m.colony}</em></h2>
    <p lang={copy.language}>{copy.story.slice(0, 200)}{copy.story.length > 200 ? '…' : ''}</p>
    <a href={base + '/katzen/' + data.post.animal}>Timeline →</a>
  </section>
{/if}
<div class="community">
  {#if data.campaigns.length}
    <section class="paper">
      <h2>{impact[l].campaigns} &amp; {impact[l].results}</h2>
      <small
        >{l === 'en'
          ? 'All supporters · entire campaign'
          : l === 'el'
            ? 'Όλοι οι υποστηρικτές · όλη η διάρκεια'
            : 'Alle Unterstützenden · gesamte Laufzeit'}</small
      >
      {#each data.campaigns as campaign (campaign.id)}
        <a class="member-link" href={data.prefix + '/aktionen/' + campaign.slug}>
          <span
            >{(l !== 'de' && campaign.translations?.[l]?.title) || campaign.title}
            <small
              >{campaignMoney(l, campaign.total, data)} / {campaignMoney(
                l,
                campaign.target,
                data,
              )}</small
            ></span
          ><Icon name="arrow" />
        </a>
      {/each}
    </section>
  {/if}
  {#if data.story}
    <section class="paper soft">
      <h2>{impact[l].news}</h2>
      <p lang={localStory(data.story, l).language}>{localStory(data.story, l).title}</p>
      <a href={data.prefix + '/aktuelles/' + data.story.entry}>{impact[l].read} →</a>
    </section>
  {/if}
</div>
<div class="more">
  <a href={data.prefix + '/helfen#ergebnisse'}>{impact[l].campaigns} &amp; {impact[l].results} →</a
  ><a href={data.prefix + '/aktuelles'}>{impact[l].news} →</a>
</div>

<style>
  .welcome,
  .more,
  .equivalent,
  .favourites {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .welcome,
  .more {
    justify-content: space-between;
    flex-wrap: wrap;
    margin-block: 16px;
  }
  .welcome h1 {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .member-columns {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @container (max-width:740px) {
    .member-columns {
      grid-template-columns: 1fr;
    }
  }
  .impact {
    margin-top: 14px;
    color: var(--kh-text-accent);
  }
  .amount strong {
    display: block;
    color: var(--kh-text-accent);
    font: 600 clamp(32px, 5cqw, 60px)/1.2 var(--kh-family-display);
    overflow-wrap: anywhere;
  }
  .amount {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-self: stretch;
  }
  .equivalent {
    border-bottom: 1px solid var(--kh-border-divider);
    padding: 12px 0;
    font-size: 1rem;
  }
  .equivalent b {
    margin-left: auto;
    white-space: nowrap;
    color: var(--kh-text-accent);
  }
  small {
    display: block;
    color: var(--kh-text-secondary);
    font-size: 0.87rem;
  }
  section > small,
  .news {
    margin-top: 18px;
  }
  .community {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
    gap: 18px;
    margin-top: 18px;
  }
  .community .member-link {
    padding: 10px 0;
  }
  .more {
    font-size: 1rem;
  }
</style>
