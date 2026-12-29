<script lang="ts">
  import { states } from '$lib/account/noticeStates'
  import FormSection from '$lib/components/common/FormSection.svelte'
  import MediaRights from '$lib/components/editorial/MediaRights.svelte'
  import { getContext } from 'svelte'
  const step = getContext<(title: string, text: string) => void>('workflowStep')
  import EditorialReview from '$lib/components/editorial/EditorialReview.svelte'
  import { page } from '$app/state'
  import PreviewFrame from '$lib/components/editorial/PreviewFrame.svelte'
  import { fromAction } from 'svelte/attachments'
  import { enhance } from '$app/forms'
  import MobileAttachments from '$lib/components/editorial/MobileAttachments.svelte'
  import { keyboard } from '$lib/navigation/keyboard'
  import { locales } from '$lib/i18n'
  import FieldTranslations from '$lib/components/editorial/FieldTranslations.svelte'
  import Update from '$lib/components/account/Update.svelte'
  import type { PageProps } from './$types'
  let {
    data,
    form,
  }: {
    data: PageProps['data']
    form:
      | PageProps['form']
      | { message?: never; previousAudience: { count: number; emails: number; version: string } }
  } = $props()
  const previousAudience = $derived(
    form && 'previousAudience' in form ? form.previousAudience : null,
  )
  let final = $state(false)
  let d = $derived(data.draft),
    p = $derived(d?.content)
  let base = $derived(data.prefix + '/admin/entwuerfe')
  let path = $derived(base + '/' + d?.id)
  let timelineOnly = $derived(
    !d?.recipient &&
      (data.step === 'preview' || data.step === 'done'
        ? d?.review?.snapshot.readers.length === 0
        : data.sponsors.length === 0),
  )
  let busy = $state(false),
    offline = $state(typeof navigator !== 'undefined' && !navigator.onLine)
</script>

<svelte:window onoffline={() => (offline = true)} ononline={() => (offline = false)} />
{#if !data.assistant && page.url.searchParams.has('vorschau')}<PreviewFrame
    version={d?.published ? null : d?.version}
    >{#if d}<h1>{data.cat.name} · {data.cat.location}</h1>
      <Update post={d} locale={data.lang} preview />{/if}</PreviewFrame
  >{:else if !data.assistant}<h1>Update · {data.cat.name} · {data.cat.location}</h1>
  {#if d}<Update post={d} locale={data.lang} preview />{:else}<p>
      Neuer Entwurf · {data.sponsors.length} mögliche Empfänger
    </p>{/if}{:else}
  <div class="finance">
    <a class="back-link" href={base}>Paten-Entwürfe</a>
    <h1>
      {data.step === 'edit'
        ? 'Update für Paten'
        : data.step === 'review'
          ? 'Prüfung'
          : data.step === 'preview'
            ? 'Vorschau & Zusammenfassung'
            : 'Veröffentlicht'}
    </h1>
    <p>
      {data.cat.name ?? 'Mitfutter-Katze'} · {data.cat.location}
    </p>
    {#if timelineOnly}<p>
        Keine aktiven Paten. Das Update bleibt in der privaten Timeline dieser Katze für künftige
        Paten sichtbar. Es wird keine E-Mail verschickt.
      </p>{/if}
    {#if previousAudience && data.step === 'review'}
      <p class="audience" role="status">
        Bitte prüfe die aktuelle Fassung und bestätige sie erneut.
        {#if previousAudience.version !== d?.version}
          Der Entwurf wurde geändert.{/if}
        Personen: {previousAudience.count} → {data.quick?.count ?? 0} · E-Mails: {previousAudience.emails}
        → {data.quick?.emails ?? 0}
      </p>
    {/if}
    {#if form?.message}<p role="alert">
        {form.message}
        {#if data.step === 'review' && data.quick?.count}<a
            data-refresh-audience
            href={path + '?step=review'}>Empfänger neu prüfen →</a
          >
        {:else if d}<a href={path + '?step=review'}>Zur Prüfung</a>{/if}
      </p>{/if}
    {#if data.step === 'edit'}
      <form
        action={d ? '?/save' : '?/save&animal=' + data.animal}
        method="POST"
        class="paper composer"
        data-timeline-only={timelineOnly}
        enctype="multipart/form-data"
        {@attach fromAction(keyboard)}
        {@attach fromAction(enhance, () => ({ cancel }) => {
          if (busy) {
            cancel()
            return
          }
          busy = true
          return async ({ update }) => {
            try {
              await update({ reset: false })
            } finally {
              busy = false
            }
          }
        })}
      >
        <input type="hidden" name="animal" value={data.animal} />
        <input type="hidden" name="id" value={d?.id ?? data.newId} />
        <input type="hidden" name="version" value={d?.version ?? ''} />
        <FormSection title="Nachricht und Empfänger">
          <label
            >Empfänger{#if d?.correctionOf}<input
                type="hidden"
                name="recipient"
                value={d.recipient ?? 'shared'}
              />{/if}<select
              disabled={!!d?.correctionOf}
              name={d?.correctionOf ? undefined : 'recipient'}
              value={d?.recipient ?? 'shared'}
            >
              <option value="shared"
                >{timelineOnly
                  ? 'Nur private Timeline · keine E-Mail'
                  : 'Gemeinsame Neuigkeit für Paten'}</option
              >
              {#each data.sponsors as person (person.id)}<option value={person.id}
                  >Nur für {person.email}</option
                >{/each}
            </select></label
          >
          <label
            >Deutscher Text<textarea
              name="story"
              required
              rows="6"
              maxlength="8000"
              value={p?.story ?? ''}
            ></textarea></label
          >
        </FormSection><FormSection title="Foto und Video"
          ><MobileAttachments draft={d} /></FormSection
        >
        <FormSection title="Bildtexte und Untertitel">
          <label
            >Videobeschreibung bei zusätzlichem Foto<input
              name="de-videoAlt"
              maxlength="300"
              value={p?.videoAlt?.de ?? ''}
            /></label
          >
          <label
            >Text zum Video und Untertitel (Deutsch) · Pro Zeile eine Zeitmarke ab 00:00
            <textarea
              name="transcript"
              rows="4"
              maxlength="8000"
              placeholder="00:00 Elio sitzt am Fenster."
              value={p?.transcript ?? ''}
            ></textarea></label
          >
          <label>Alternativtext<input name="alt" value={p?.alt ?? ''} /></label>
          <input type="hidden" name="caption" value={p?.caption ?? ''} />
          <MediaRights
            photo={!!d?.image}
            video={!!d?.video}
            confirmed={!!p?.rights}
            recipient={d?.recipient ?? 'shared'}
          />
        </FormSection><FieldTranslations
          >{#snippet fields(lang)}
            <label
              >Untertitel mit Zeitmarken<textarea
                {lang}
                name={lang + '-transcript'}
                maxlength="8000"
                value={p?.translations[lang]?.transcript ?? ''}
              ></textarea></label
            >
            <label
              >Nachricht<textarea
                name={lang + '-story'}
                rows="4"
                value={p?.translations[lang]?.story ?? ''}
              ></textarea></label
            >
            <label
              >Alternativtext<input
                name={lang + '-alt'}
                value={p?.translations[lang]?.alt ?? ''}
              /></label
            >
            <label
              >Videobeschreibung bei zusätzlichem Foto<input
                name={lang + '-videoAlt'}
                maxlength="300"
                value={p?.videoAlt?.[lang] ?? ''}
              /></label
            >
            <input
              type="hidden"
              name={lang + '-caption'}
              value={p?.translations[lang]?.caption ?? ''}
            />
          {/snippet}</FieldTranslations
        >
        <button disabled={offline || busy}>Entwurf speichern und prüfen</button>
        {#if busy || offline}<p role="status">
            {offline
              ? 'Offline · Auswahl bleibt in diesem Formular.'
              : 'Entwurf wird gespeichert …'}
          </p>{/if}
      </form>
    {:else if d && p}
      {#if !data.quick?.count || data.step !== 'review'}<p>
          <strong
            >{d.recipient
              ? 'Persönlich · ' +
                (data.sponsors.find((s) => s.id === d?.recipient)?.email ??
                  'Empfänger nicht mehr aktiv')
              : 'Nur für Paten dieser Katze'}</strong
          >
        </p>{/if}
      {#if data.step === 'review'}
        {#if d.video && !d.duration}<p role="status">
            {d.rejected
              ? 'Video konnte nicht verarbeitet werden. Bitte ersetzen.'
              : 'Video wird verarbeitet.'}
          </p>
          <a href={path + '?step=review'}>Status aktualisieren</a>{/if}
        {#if data.quick?.count}
          <p class="audience">
            Nur für {data.quick.count}
            {data.quick.count === 1 ? 'Person' : 'Personen'} · {data.quick.emails}
            {data.quick.emails === 1 ? 'E-Mail' : 'E-Mails'} nach Einstellungen
          </p>
          <Update post={d} locale="de" preview compact />
        {:else if d.image || d.video}<details>
            <summary>Medien ansehen · {p.rights ? 'Rechte bestätigt' : 'Rechte fehlen'}</summary
            ><Update post={d} locale="de" preview />
          </details>{/if}
        <a href={path}>Bearbeiten</a>
        <form action="?/review" method="POST" class="paper">
          <input type="hidden" name="version" value={d.version} />
          {#if timelineOnly}<input type="hidden" name="timelineOnly" value="yes" />{/if}
          <EditorialReview
            compact={!!data.quick?.count}
            kind="update"
            media={d.image || d.video}
            content={p}
            audience={d.recipient ?? 'shared'}
          />
          <button
            class={{ secondary: !!data.quick?.count }}
            disabled={offline || (d.video && !d.duration)}>Zur Vorschau</button
          >
          {#if data.quick?.count}
            <button name="quick" value={data.quick.stamp} disabled={offline}
              >Jetzt für {data.quick.count}
              {data.quick.count === 1 ? 'Person' : 'Personen'} veröffentlichen →</button
            >
          {/if}
        </form>
      {:else}
        {#if !final}{#each locales as lang (lang)}<a
              aria-current={lang === data.lang ? 'page' : undefined}
              class="language"
              href={path + '?step=preview&lang=' + lang}>{lang}</a
            >{/each}
          <Update post={d} locale={data.lang} preview />
          <p>
            Privates Update · {d.image
              ? d.video
                ? '1 Foto und 1 Video · Deutsche Untertitel'
                : '1 Foto'
              : d.video
                ? '1 Video · Deutsche Untertitel'
                : 'Ohne Medien'}
          </p>
          <p>
            {d.review?.snapshot.readers.length}
            {d.review?.snapshot.readers.length === 1 ? 'aktiver Empfänger' : 'aktive Empfänger'} · {d
              .review?.snapshot.emails.length}
            {d.review?.snapshot.emails.length === 1 ? 'E-Mail' : 'E-Mails'}
            nach Einstellungen
          </p>
        {/if}{#if data.step === 'preview'}
          {#if d.image && d.video}<p>
              Videobeschreibung · {p.videoAlt?.[data.lang] || p.videoAlt?.de}
            </p>{/if}
          <a href={path + '?step=review'}>Zurück zur Prüfung</a>
          {#if !final}<button
              onclick={() => {
                final = true
                step?.(
                  'Vorschau angesehen',
                  timelineOnly
                    ? 'Prüfe jetzt den Eintrag für die private Timeline.'
                    : 'Prüfe jetzt, wer das Update erhält.',
                )
              }}>{timelineOnly ? 'Timeline prüfen' : 'Empfänger prüfen'}</button
            >{:else}
            <h2>Letzte Prüfung</h2>
            <p>
              {data.cat.name} · {data.cat.location} · Privater Verlauf · Keine öffentliche Veröffentlichung
            </p>
            <p>{p.story}</p>
            <p>
              {d.review?.snapshot.readers.length} Empfänger · {d.review?.snapshot.emails.length}
              {d.review?.snapshot.emails.length === 1 ? 'E-Mail' : 'E-Mails'}
              nach Einstellungen
            </p>
            <button onclick={() => (final = false)} class="return">Zurück zur Vorschau</button>
            <form method="POST" action="?/publish" onsubmit={() => (busy = true)}>
              <input type="hidden" name="version" value={d.version} />
              <input type="hidden" name="approval" value={d.approval} />
              {#if d?.correctionOf && timelineOnly}<input
                  type="hidden"
                  name="notify"
                  value="no"
                />{:else if d?.correctionOf}<label
                  >Korrektur · E-Mail an die geprüfte Zielgruppe<select required name="notify"
                    ><option value="">Bitte wählen</option><option value="no"
                      >Nur im Mitgliederbereich anzeigen</option
                    ><option value="yes">Auch per E-Mail benachrichtigen</option></select
                  ></label
                >{/if}
              <input type="hidden" name="confirm" value="publish" />
              <button disabled={busy || offline}
                >{timelineOnly
                  ? 'In privater Timeline veröffentlichen'
                  : 'Update für Paten freigeben'}</button
              >
            </form>{/if}
        {:else}
          {#if data.hearts}<p>♥ {data.hearts} Mal Danke für dieses Update</p>{/if}
          {#if data.nextCat}<a
              class="action"
              href={data.prefix + '/admin/entwuerfe/' + data.nextCat.path}
              >Weiter mit {data.nextCat.title} →</a
            >{:else}<a href={data.prefix + '/admin/werkstatt/wochenplan'}>Zum Wochenplan →</a>{/if}
          {#each data.delivery as item (item.state)}<p>
              {states[item.state] ?? 'Zustellung prüfen'} · {item.total}
            </p>{/each}
        {/if}
      {/if}
    {/if}
  </div>
{/if}

<style>
  button.secondary {
    background: transparent;
    color: var(--kh-palette-berry);
    border: none;
    box-shadow: none;
  }
  .audience {
    padding: 12px;
    background: #eef2e8;
    border-radius: 16px;
  }
  button[name='quick'] {
    background: var(--kh-palette-rose);
    color: white;
    margin-block: 8px;
  }
  .return {
    color: var(--kh-palette-rose);
    background: transparent;
    box-shadow: none;
  }
  details[open] {
    position: static;
    padding: 0;
    box-shadow: none;
  }
  textarea {
    width: 100%;
    display: block;
    border-radius: 12px;
    padding: 12px;
    font: inherit;
    color: inherit;
  }
  .composer {
    grid-template-columns: minmax(0, 1fr);
  }
  .composer :is(input, textarea, select) {
    font-size: max(16px, 1em);
    scroll-margin-block: 16px;
  }
  .composer textarea {
    max-height: 24dvh;
    min-height: 64px;
    resize: vertical;
  }
  @media (max-width: 1020px) {
    :global(body:has(.composer :is(input, select, textarea):focus) header nav) {
      display: none;
    }
  }
  .language {
    padding: 10px;
  }
</style>
