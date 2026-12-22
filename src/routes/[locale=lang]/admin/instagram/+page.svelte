<script lang="ts">
  import AreaSplit from '$lib/AreaSplit.svelte'
  import Postcard from '$lib/Postcard.svelte'
  import Icon from '$lib/Icon.svelte'
  import { mediaURL } from '$lib/profile'
  import { page } from '$app/state'
  let { data, form } = $props()
  let post = $derived(data.post)
  let base = $derived('/' + data.locale + '/admin')
  let selected = $state<string>(),
    position = $state<number>()
  let chosen = $derived(selected ?? form?.id ?? data.evidence.choice?.id ?? '')
  let cat = $derived(data.cats.find((c) => c.id === chosen))
  let locations = $derived([...new Set(data.cats.map((c) => c.location))])
  let index = $derived(position ?? form?.position ?? 0)
  function date(value: Date, time = false) {
    return new Date(value).toLocaleString('de-DE', {
      timeZone: 'Europe/Zurich',
      ...(time ? { hour: '2-digit', minute: '2-digit' } : { month: 'long', day: 'numeric' }),
    })
  }
</script>

{#if !data.assistant}<h1>Instagram</h1>
  <p>
    {data.queue.length} offen · {data.account?.denied
      ? 'Zugriff verweigert'
      : data.account?.synced
        ? 'Synchronisiert'
        : 'Noch nicht verbunden'}
  </p>
  {#each data.queue as q (q)}<a
      class="paper"
      href={base + '/instagram?post=' + encodeURIComponent(q)}>{q}</a
    >{/each}{#if post}<p>{post.caption}</p>{/if}{:else}
  <h1>Von <em>Instagram</em></h1>
  {#if data.account}
    <p class="intro">
      @{data.handle} · {data.account.synced
        ? 'Zuletzt synchronisiert um ' + date(data.account.synced, true)
        : 'Noch nicht synchronisiert'} · {data.queue.length} offen
    </p>
    {#if data.account.denied}<p role="alert">
        Zugriff verweigert. Lokale Testverbindung erneut herstellen.
      </p>
      <form method="POST" action="?/sync">
        <button name="reconnect">Erneut verbinden</button>
      </form>{/if}
  {:else}<p>Kein Instagram-Zugang eingerichtet. Bitte lade Medien manuell hoch.</p>{/if}
  {#if page.url.searchParams.has('ignored')}<p role="status">
      Vorschlag verworfen. Kein Versand.
    </p>{/if}
  {#if post}
    <AreaSplit>
      <section>
        {#if post.kind === 'reel'}
          <video
            controls
            muted
            playsinline
            aria-label="Stummes Beispielvideo"
            src="/photos/sample-reel.mp4"
          ></video>
        {:else}
          <Postcard
            variant="poster"
            src={'/photos/' + post.media[index] + '.webp'}
            alt={'Instagram · ' + post.source + ' · Bild ' + (index + 1)}
            city={data.evidence.places[0] ?? ''}
            caption={[...data.evidence.places, date(post.posted)].join(' · ')}
          />
        {/if}
        <h2>Originalbeitrag</h2>
        <p>„{post.caption}“</p>
        <small>Beispiel {post.source} · Auf Instagram öffentlich</small>
      </section>
      <div>
        <form
          class="paper"
          method="POST"
          action={'?/review&post=' + encodeURIComponent(post.source)}
        >
          <input type="hidden" name="source" value={post.source} />
          <h2>Zuordnung prüfen</h2>
          <p>
            {data.evidence.choice
              ? (data.evidence.places.length
                  ? 'Name und Ortsangabe passen zu '
                  : 'Name passt zu ') +
                data.evidence.choice.name +
                '.'
              : data.evidence.named.length
                ? 'Zuordnung offen · ' +
                  data.evidence.named.map((c) => c.name + ' (' + c.location + ')').join(', ') +
                  '.'
                : 'Kein eindeutiger Name.'} Bitte vergleiche das Foto mit dem Profil.
          </p>
          {#if cat}<div class="candidate">
              {#if cat.photo}<img
                  src={mediaURL(cat.photo, false, 480)}
                  alt={'Profil ' + cat.name}
                />{:else}<Icon name="paw" />{/if}
              <div>
                <strong>{cat.name} · Nr. {cat.id.slice(-8)}</strong><small>{cat.location}</small>
              </div>
            </div>{/if}
          {#if post.media.length > 1}<label
              >Bild auswählen<select
                name="position"
                value={index}
                onchange={(e) => (position = Number(e.currentTarget.value))}
                >{#each post.media as item, i (item + i)}<option value={i}
                    >Bild {i + 1} von {post.media.length}</option
                  >{/each}</select
              ></label
            >{/if}
          <label
            >Katze<select
              name="match"
              value={chosen}
              onchange={(e) => (selected = e.currentTarget.value)}
            >
              <option value="">Keine Zuordnung</option>
              {#each data.cats as c (c.id)}<option value={c.id}
                  >{c.name} · {c.location} · {c.id.slice(-8)}</option
                >{/each}
            </select></label
          >
          <label
            >Ort<select
              name="region"
              value={form?.region ??
                data.evidence.places[0] ??
                data.evidence.choice?.location ??
                ''}
            >
              <option value="">Unbekannt</option>
              {#each locations as loc (loc)}<option>{loc}</option>{/each}
            </select></label
          >
          <label
            >Ziel<select name="target" value={form?.target ?? 'private'}
              ><option value="private">Privates Update für Paten</option><option
                value="public"
                disabled={post.kind === 'reel'}>Öffentliche Geschichte</option
              ></select
            ></label
          >
          <small>Der Import versendet keine Nachrichten.</small>
          {#if form?.problem}<p role="alert">{form.problem}</p>{/if}
          <button>Entwurf öffnen <Icon name="arrow" /></button>
          <label class="multiple"
            ><input type="checkbox" name="split" checked={form?.split} />Für weitere Katzen offen
            lassen</label
          >
        </form>
        <form method="POST" action={'?/review&post=' + encodeURIComponent(post.source)}>
          <input name="source" type="hidden" value={post.source} />
          <button class="more" name="ignore">Vorschlag verwerfen</button>
        </form>
        {#each data.drafts as d (d.draft)}<a
            href={base + (d.destination === 'private' ? '?task=' : '/inhalte/') + d.draft}
            >Entwurf {d.draft.slice(-8)} →</a
          >{/each}
      </div>
    </AreaSplit>
  {:else if data.account}<p>Keine offenen Beiträge.</p>{/if}
  <nav aria-label="Importe">
    {#each data.queue as key (key)}<a
        data-sveltekit-reload
        href={base + '/instagram?post=' + encodeURIComponent(key)}
        aria-current={key === data.post?.source ? 'page' : undefined}>{key}</a
      >{/each}
    {#if data.account && !data.account.denied}<form method="POST" action="?/sync">
        <button class="more">Testdaten synchronisieren</button>
      </form>{/if}
    <a href={base + '/entwuerfe'}>Manuell hochladen →</a>
  </nav>
{/if}

<style>
  .intro {
    font-size: var(--kh-size-lead);
  }
  section {
    padding: 16px 14px 0;
  }
  section h2 {
    margin: 36px -14px 12px;
  }
  section p,
  section small {
    margin: 0 -14px 12px;
  }
  small {
    display: block;
    font-size: 14px;
  }
  video {
    width: 100%;
  }
  form h2,
  form p {
    margin: 0;
  }
  form.paper {
    gap: 16px;
  }
  .candidate {
    display: flex;
    align-items: center;
    gap: 14px;
    border-bottom: 1px solid var(--kh-border-divider);
    padding-bottom: 16px;
  }
  .candidate img {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    object-fit: cover;
  }
  .candidate div {
    flex: 1;
  }
  .candidate small {
    text-align: center;
    margin-top: 8px;
  }
  nav,
  .multiple {
    display: flex;
    gap: 14px;
    align-items: center;
    flex-wrap: wrap;
  }
  nav {
    margin: 30px 0;
  }
  nav a,
  .more {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    background: transparent;
    padding: 0;
    width: fit-content;
    color: var(--kh-text-accent);
  }
  [aria-current] {
    text-decoration: underline;
  }
  .multiple input {
    width: 22px;
    height: 22px;
  }
  @media (max-width: 760px) {
    h1 {
      margin-top: -6px;
      margin-bottom: 12px;
    }
    .intro {
      font-size: 1rem;
    }
    section {
      padding: 11px 0 0;
    }
    section h2 {
      margin: 18px 0 12px;
    }
    section p,
    section small {
      margin: 0 0 6px;
    }
    .candidate img {
      width: 44px;
      height: 44px;
    }
  }
</style>
