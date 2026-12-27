<script lang="ts">
  import FormSection from '$lib/components/common/FormSection.svelte'
  import { deserialize } from '$app/forms'
  import { invalidateAll } from '$app/navigation'
  import { fromAction } from 'svelte/attachments'
  import { tick, getContext, untrack } from 'svelte'
  import { keyboard } from '$lib/navigation/keyboard'
  import Icon from '$lib/Icon.svelte'
  import WritingHelp from '$lib/components/editorial/WritingHelp.svelte'
  import MobileAttachments from '$lib/components/editorial/MobileAttachments.svelte'
  let {
    task,
    writing,
    offline,
    edit,
    refresh,
  }: {
    task: {
      id: string
      key: string
      version: string
      name: string | null
      story: string
      image: boolean
      video: boolean
      alt: string
      notes: { id: string; body: string }[]
    }
    writing: boolean
    offline: boolean
    edit: string
    refresh?: (note: boolean) => Promise<void>
  } = $props()
  import { revealTab } from '$lib/navigation/tabMotion'
  let revising = $state(false)
  let trigger: HTMLButtonElement
  let widget = $state<HTMLElement>()
  async function toggle(open: boolean) {
    problem = ''
    revising = open
    await tick()
    if (open && widget) {
      revealTab(widget)
      widget.focus({ preventScroll: true })
      widget.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    } else trigger.focus()
  }
  const drafts = getContext<Map<string, string>>('noteDrafts')
  let body = $state(untrack(() => drafts?.get(task.id) ?? '')),
    busy = $state(false),
    problem = $state(''),
    status = $state('')
  let prompt = $derived('Notiz zu ' + (task.name ?? 'Mitfutter-Katze'))
  async function send(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    if (busy || offline) return
    const form = event.currentTarget
    const note = form.name === 'note'
    const fields = new FormData(form)
    busy = true
    problem = status = ''
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: fields,
        headers: { 'x-sveltekit-action': 'true', accept: 'application/json' },
      })
      const result = deserialize(await response.text())
      if (result.type !== 'success') {
        problem =
          result.type === 'failure'
            ? String(result.data?.problem ?? 'Eingaben prüfen.')
            : 'Bitte Anmeldung und Entwurf prüfen.'
        return
      }
      if (note) drafts?.delete(task.id)
      await (refresh ? refresh(note) : invalidateAll())
      if (note) body = ''
      else revising = false
      status = note ? 'Als private Notiz gespeichert.' : 'Entwurf gespeichert. Bitte erneut prüfen.'
      await tick()
      if (note) form.scrollIntoView({ block: 'nearest' })
    } catch {
      problem = 'Speicherung nicht bestätigt. Bitte erneut versuchen.'
    } finally {
      busy = false
    }
  }
</script>

{#snippet identity()}
  <input type="hidden" name="task" value={task.id} />
  <input type="hidden" name="version" value={task.version} />
{/snippet}
<div class="notes" aria-label="Private Notizen" role="log">
  {#each task.notes as item (item.id)}
    <p class="bubble">{item.body}</p>
  {/each}
</div>
<div class="bottom">
  {#if status}<small role="status">{status}</small>{/if}
  {#if problem && !revising}<p role="alert">{problem}</p>{/if}
  <form
    class="composer"
    name="note"
    method="POST"
    action={edit.split('/entwuerfe/')[0] + '?/note'}
    onsubmit={send}
    {@attach fromAction(keyboard)}
  >
    {@render identity()}<input type="hidden" name="key" value={task.key} />
    <button
      type="button"
      class="attach"
      aria-label="Text, Foto oder Video bearbeiten"
      bind:this={trigger}
      aria-expanded={revising}
      onclick={() => toggle(!revising)}><Icon name="image" /></button
    >
    <textarea
      name="body"
      placeholder={prompt + ' …'}
      aria-label={prompt + ' · nur für dich'}
      rows="1"
      maxlength="2000"
      required
      readonly={busy}
      oninput={(e) => drafts?.set(task.id, e.currentTarget.value)}
      bind:value={body}
      onkeydown={(e) => {
        if (!e.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          e.currentTarget.form?.requestSubmit()
        }
      }}
    ></textarea>
    <button aria-label="Notiz speichern" disabled={busy || offline}><Icon name="up" /></button>
  </form>
</div>
{#if revising}<section
    class="revision kaiWidget"
    bind:this={widget}
    tabindex="-1"
    aria-label="Entwurf bearbeiten"
  >
    {#key task.version}
      <form
        method="POST"
        name="revise"
        action={edit.split('/entwuerfe/')[0] + '?/revise'}
        enctype="multipart/form-data"
        onsubmit={send}
        {@attach fromAction(keyboard)}
      >
        {@render identity()}
        <button type="button" class="close" onclick={() => toggle(false)}>Schliessen ×</button>
        <h2>Entwurf · {task.name ?? 'Mitfutter-Katze'}</h2>
        <FormSection title="Nachricht"
          ><label
            >Nachricht<textarea name="story" rows="4" required maxlength="8000" value={task.story}
            ></textarea></label
          >
          <WritingHelp
            section="update"
            language="de"
            version={task.version}
            task={task.id}
            enabled={writing}
          />
        </FormSection><FormSection title="Foto und Video"
          ><MobileAttachments
            draft={{
              id: task.id,
              image: task.image,
              video: task.video,
              content: { alt: task.alt },
            }}
          />
        </FormSection>
        <p>
          Speichern setzt die Freigabe zurück. Bei Medienwechsel Bildtexte und Rechte neu prüfen.
          Übersetzungen vor Veröffentlichung abgleichen.
        </p>
        {#if problem}<p role="alert">{problem}</p>{/if}
        <button disabled={busy || offline}>Entwurf speichern</button>
        <a href={edit}>Sprachen, Rechte und Ziel bearbeiten →</a>
      </form>
    {/key}
  </section>{/if}

<style>
  .notes {
    flex: 1;
  }
  .bubble {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    border-radius: 20px 20px 3px 20px;
    padding: 14px 20px;
    margin: 16px 0 16px auto;
    background: var(--kh-surface-feature);
    width: fit-content;
    max-width: 76%;
  }
  .bottom {
    position: sticky;
    bottom: 0;
    padding: 12px 5px max(16px, env(safe-area-inset-bottom));
    background: var(--kh-surface-canvas);
    z-index: 2;
  }
  .composer {
    display: flex;
    align-items: center;
    padding: 7px;
    gap: 6px;
    border-radius: 22px;
    border: 1px solid var(--kh-field-border);
    background: white;
    box-shadow: 0 5px 16px #674d3110;
  }
  .composer textarea {
    border: 0;
    field-sizing: content;
    resize: none;
    padding: 10px 4px;
    max-height: 24dvh;
  }
  .composer button {
    color: white;
    display: grid;
    place-items: center;
    min-height: 46px;
    width: 46px;
    flex: none;
    padding: 0;
  }
  .composer .attach,
  .close {
    color: var(--kh-text-accent);
    background: white;
  }
  .revision {
    scroll-margin: 12px;
  }
  .close {
    justify-self: end;
    width: auto;
  }
</style>
