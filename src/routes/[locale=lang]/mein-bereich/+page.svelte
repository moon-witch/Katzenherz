<script lang="ts">
  import { goToHelp } from '$lib/motion/scroll'
  import { messages } from '$lib/i18n'

  import { money, campaignMoney } from '$lib/giving'
  import { impact } from '$lib/impact'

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
          'These are estimates. Each example shows what your total donations could cover if spent on that alone.',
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
            'Τα ποσά είναι ενδεικτικά. Κάθε παράδειγμα δείχνει τι θα μπορούσαν να καλύψουν όλες οι δωρεές σου μαζί, αν τις διαθέταμε μόνο γι’ αυτόν τον σκοπό.',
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
  const words = $derived(
    l === 'en'
      ? [
          'or',
          'bowls of food',
          'flea treatments',
          'vet visits',
          'operations',
          'Your share',
          'Featured campaign',
          'Donate',
          'All campaigns & results',
          'Raised',
          'Goal',
          'Closed',
        ]
      : l === 'el'
        ? [
            'ή',
            'μπολ τροφής',
            'αντιπαρασιτικές θεραπείες',
            'επισκέψεις στον κτηνίατρο',
            'επεμβάσεις',
            'Η συμβολή σου',
            'Τρέχουσα δράση',
            'Δωρεά',
            'Όλες οι δράσεις & αποτελέσματα',
            'Σύνολο',
            'Στόχος',
            'Έληξε',
          ]
        : [
            'oder',
            'Näpfe Futter',
            'Flohbehandlungen',
            'Tierarztbesuche',
            'Operationen',
            'Dein Beitrag',
            'Aktuelle Aktion',
            'Jetzt spenden',
            'Alle Aktionen & Ergebnisse',
            'Gesammelt',
            'Ziel',
            'Abgeschlossen',
          ],
  )
  const units = $derived(
    l === 'en'
      ? ['bowl of food', 'flea treatment', 'vet visit', 'operation']
      : l === 'el'
        ? ['μπολ τροφής', 'αντιπαρασιτική θεραπεία', 'επίσκεψη στον κτηνίατρο', 'επέμβαση']
        : ['Napf Futter', 'Flohbehandlung', 'Tierarztbesuch', 'Operation'],
  )
  const estimates = $derived(
    examples
      .map((cost, i) => ({ cost, i, count: Math.floor(data.total / cost) }))
      .filter((e) => !data.total || e.count > 0),
  )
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
      <strong
        >{#each data.amounts as item (item.currency)}<span
            >{money(l, item.amount, item.currency)}</span
          >{/each}</strong
      >
      <p>
        {l === 'en'
          ? 'Thank you for being by our side. You help us fill food bowls and take sick cats to the vet. Together, we make a real difference!'
          : l === 'el'
            ? 'Σ’ ευχαριστούμε που είσαι δίπλα μας. Με τη βοήθειά σου γεμίζουμε τα μπολ και πηγαίνουμε τις άρρωστες γάτες στον κτηνίατρο. Μαζί καταφέρνουμε πολλά!'
            : l === 'de-CH'
              ? 'Danke, dass du an unserer Seite bist. Mit deiner Hilfe füllen wir die Näpfe und bringen kranke Katzen zum Tierarzt. Gemeinsam bewirken wir Grosses!'
              : 'Danke, dass du an unserer Seite bist. Mit deiner Hilfe füllen wir die Näpfe und bringen kranke Katzen zum Tierarzt. Gemeinsam bewirken wir Großes!'}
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

    <a class="impact" href={base + '/zahlungen?period=all'}>{labels[9]} →</a>
  </section>
  <section class="paper">
    <h2>{labels[2]}</h2>
    {#each estimates as e, j (e.cost)}
      {#if j && data.total}<div class="or">{words[0]}</div>{/if}
      <div class="equivalent">
        <Icon name={(['bowl', 'paw', 'care', 'heart'] as const)[e.i]} />
        {#if data.total}<b>{new Intl.NumberFormat(l).format(e.count)}</b>
          {e.count === 1 ? units[e.i] : words[e.i + 1]}
        {:else}{labels[e.i + 3]}
          <small
            >~ {money(
              l,
              data.currency === 'EUR' && data.eurRate ? Math.round(e.cost / data.eurRate) : e.cost,
              data.currency === 'EUR' && data.eurRate ? 'EUR' : 'CHF',
            )}</small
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
<section class="paper campaigns">
  <h2>{impact[l].campaigns} &amp; {impact[l].results}</h2>
  {#each data.campaigns as c (c.id)}
    <article class={{ featured: c.featured }}>
      <div>
        <small
          >{c.featured ? words[6] : c.open ? impact[l].campaigns : words[11]} · {new Intl.DateTimeFormat(
            l,
            { timeZone: 'Europe/Zurich' },
          ).format(new Date(c.closedAt ?? c.closes))}</small
        >
        <a href={data.prefix + '/aktionen/' + c.slug}
          >{(l !== 'de' && c.translations?.[l]?.title) || c.title} →</a
        >
        {#if c.report}<p>
            <a href={data.prefix + '/aktuelles/' + c.report.entry}
              >{l === 'en' ? 'What happened next' : l === 'el' ? 'Η συνέχεια' : 'Was daraus wurde'} ·
              <span lang={c.report.language}>{c.report.title}</span> →</a
            >
          </p>{/if}
        {#if c.donated}<p>
            {words[5]} <b>{c.donated.map((a) => money(l, a.amount, a.currency)).join(' + ')}</b>
          </p>{/if}
      </div>
      <div>
        <small>{words[9]} · {campaignMoney(l, c.total, data)}</small>
        <progress max={c.target} value={Math.max(0, c.total)} aria-label={words[9]}></progress>
        <small>{words[10]} · {campaignMoney(l, c.target, data)}</small>
      </div>
      {#if c.featured}<a class="action" href={data.prefix + '/spenden?donation=' + c.id}
          >{words[7]} →</a
        >{/if}
    </article>
  {/each}
  <div class="more">
    <a onclick={goToHelp} href={data.prefix + '/helfen#aktionen'}>{words[8]} →</a>
  </div>
</section>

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
  .amount strong span {
    display: block;
  }
  .amount strong {
    display: block;
    color: var(--kh-text-accent);
    font: 600 var(--kh-size-figure)/1.2 var(--kh-family-display);
    overflow-wrap: anywhere;
  }
  .amount {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-self: stretch;
  }
  .equivalent {
    padding: 8px 0;
    font-size: var(--kh-size-body);
  }
  .equivalent b {
    font: 600 var(--kh-size-entry) var(--kh-family-display);
    color: var(--kh-text-accent);
  }
  .or {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: var(--kh-size-small);
    color: var(--kh-text-secondary);
  }
  .or:after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--kh-border-divider);
  }
  small {
    display: block;
    color: var(--kh-text-secondary);
    font-size: var(--kh-size-small);
  }
  section > small,
  .campaigns {
    margin-top: 18px;
  }
  article {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto;
    gap: 20px;
    align-items: center;
    padding: 20px 0;
    background: transparent;
    border-radius: 0;
    box-shadow: none;
    border: 0;
    border-bottom: 1px solid var(--kh-border-divider);
    overflow-wrap: anywhere;
  }
  article p {
    margin: 4px 0 0;
  }
  progress {
    width: 100%;
    height: 8px;
    accent-color: var(--kh-text-accent);
  }
  .featured {
    background: var(--kh-surface-private);
    border-radius: 18px;
    padding: 20px;
    border: 0;
  }
  .featured .action {
    width: fit-content;
  }
  @container (max-width:720px) {
    article {
      grid-template-columns: 1fr;
      gap: 10px;
    }
  }
  .more {
    font-size: var(--kh-size-body);
  }
</style>
