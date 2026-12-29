<script lang="ts">
  import TaskChat from '$lib/components/kai/TaskChat.svelte'
  import { when } from '$lib/giving'
  import Icon from '$lib/Icon.svelte'
  import { mediaURL } from '$lib/profile'
  import { getContext } from 'svelte'
  const refreshTask = getContext<(note: boolean) => Promise<void>>('refreshTask')
  let { data, form } = $props()
  let base = $derived(data.prefix + '/admin')
  let letters = $derived(data.queue.filter((q) => q.path.startsWith('/posteingang/')).length)
  let plan = $derived(data.queue.find((q) => q.path === '/werkstatt/wochenplan'))
  let photos = $derived(data.queue.filter((q) => q.path.startsWith('/instagram')).length)
  let active = $derived(data.drafts[0])
  let offline = $state(false)
  import { association } from '$lib/association'
  import { activity } from '$lib/editorial/activity'
  let photo = $derived(data.roster.find((c) => c.photo))
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if data.stalled.length}
  <section class="paper" role="status">
    <h2>Aufgaben prüfen</h2>
    {#each data.stalled as issue (issue.kind + issue.interrupted)}
      <p>{issue.kind} · {issue.total} {issue.interrupted ? 'unterbrochen' : 'fehlgeschlagen'}</p>
    {/each}
    <p>
      Vor einem neuen Versuch den Versand oder die Ausführung prüfen. Bitte bei unklarem Ergebnis
      den technischen Support kontaktieren.
    </p>
    <a href={base + '/beitraege'}>Zahlungen und Kündigungen prüfen</a>
  </section>
{/if}
{#if data.assistant}
  {#if active}
    <h2>{active.name ?? 'Mitfutter-Katze'} · {active.location}</h2>
    <p>{active.personal ? 'Persönlich' : 'Für Paten'} · Entwurf</p>
    <article class="paper draft">
      {#if active.image}<img
          width="120"
          src={'/api/updates/' + active.id + '?preview=1&v=' + active.version}
          alt={active.alt}
        />{/if}
      <p>{active.story}</p>
      <a href={base + '/entwuerfe/' + active.id}>Bearbeiten</a>
      <a class="action" href={base + '/entwuerfe/' + active.id + '?step=review'}>Prüfen</a>
    </article>
    <TaskChat
      refresh={refreshTask}
      task={active}
      writing={data.writing && !active.personal}
      {offline}
      edit={base + '/entwuerfe/' + active.id}
    />
  {:else if data.device}
    <h2>Zweites Gerät einrichten</h2>
    <p>Nur die Anfrage vom eigenen Gerät bestätigen. Die Freigabe gilt fünf Minuten.</p>
    <form method="POST" action="?/approve">
      <label>Anfrage vom zweiten Gerät<input name="session" required /></label>
      <button>Registrierung erlauben</button>
    </form>
    {#if form && 'approved' in form}<p role="status">
        {form.approved ? 'Freigabe erteilt' : 'Anfrage prüfen und erneut anmelden'}
      </p>{/if}
  {/if}
{:else}
  <h1>Heute <em>in der Redaktion</em></h1>
  <div class="brief">
    <div>
      <h2>
        {data.queue.length || 'Keine'}
        {data.queue.length === 1
          ? 'offene Aufgabe'
          : data.queue.length
            ? 'offene Aufgaben'
            : 'offenen Aufgaben'}
      </h2>
      {#if data.queue.length}<p role={data.queue[0].priority === 1 ? 'alert' : undefined}>
          {data.queue[0].title}
        </p>{/if}
    </div>
    {#if photo?.photo}<img src={mediaURL(photo.photo, false, 480)} alt={photo.name} />{/if}
  </div>
  {#each data.thanks as post (post.id)}<p>
      <a href={base + '/entwuerfe/' + post.id}
        >♥ {post.n} Mal Danke für das Update von {post.name}</a
      >
    </p>{/each}
  <nav class="briefing" aria-label="Heute für dich">
    {#if letters}<a href={base + '/posteingang?offen=1'}>Post beantworten · {letters} →</a>{/if}
    {#if plan}<a href={base + plan.path + '?assistant=1'}>{plan.title} →</a>{/if}
    {#if photos}<a href={base + '/instagram?assistant=1'}>Instagram prüfen · {photos} →</a>{/if}
    <a href={base + '/beitraege/personen'}>Spender finden →</a>
    <a href={base + '/werkstatt/entwuerfe?assistant=1'}>Entwürfe fortsetzen →</a>
  </nav>
  <div class="pair">
    <section class="paper">
      <h2>Offen</h2>
      {#each data.queue as item (item.path)}
        <a
          class="line"
          href={base +
            (item.path.startsWith('?task=') ? '/entwuerfe/' + item.path.slice(6) : item.path)}
          ><Icon name="chat" /><span>{item.title}<small>{when(data.locale, item.at)}</small></span
          ></a
        >
      {:else}<p>Alles erledigt. Danke für deine Zeit! ♡</p>{/each}
    </section>
    <section class="paper">
      <h2>Zuletzt passiert</h2>
      {#each data.recent as item (item.id)}
        <a class="line recent" href={base + '/verlauf?event=' + item.id}>
          <Icon name={activity(item.action).icon} /><span
            >{activity(item.action).label}<small
              >{#if item.section}{association.de.nav[item.section]} ·
              {:else if item.title}{item.title} ·
              {/if}{when(data.locale, item.at)}</small
            ></span
          ><Icon name="arrow" size={18} />
        </a>{:else}<p>Noch keine abgeschlossenen Aufgaben.</p>{/each}
      <a class="history-link" href={base + '/verlauf?view=activity'}
        >Zum Verlauf <Icon name="arrow" size={16} /></a
      >
    </section>
  </div>
{/if}

<style>
  .briefing {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 0 0 20px;
  }
  .briefing a {
    padding: 10px 14px;
    border-radius: 20px;
    background: #eef2e8;
    color: #284738;
    font-weight: 700;
    transition: background 0.2s;
  }
  .briefing a:hover {
    background: #f9e3df;
  }
  .pair section:first-child {
    max-height: 30rem;
    overflow: auto;
  }
  .recent span {
    flex: 1;
  }
  .recent:hover,
  .recent:focus-visible {
    color: var(--kh-palette-rose);
  }
  .history-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    margin-top: 8px;
    font-weight: 700;
  }
  .brief,
  .line {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brief {
    background: var(--kh-palette-postcard);
    justify-content: space-between;
    padding: 24px;
    border-radius: 22px;
    margin-bottom: 24px;
  }
  .brief img {
    width: 26%;
    max-width: 125px;
    aspect-ratio: 1.15;
    object-fit: cover;
    border: 6px solid white;
    box-shadow: var(--kh-shadow-entry);
    transform: rotate(5deg);
  }
  .line {
    padding-block: 14px;
    border-bottom: 1px solid var(--kh-palette-sage);
    font-weight: 800;
    width: 100%;
  }
  small {
    display: block;
    font-weight: 600;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
    gap: 20px;
  }
  h2 {
    font-size: var(--kh-size-compact-section);
  }
</style>
