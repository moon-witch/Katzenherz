<script lang="ts">
  import { scrollPanelTo } from '$lib/motion/scroll'
  import { slide } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import Icon from '$lib/Icon.svelte'
  import { findCapabilities, examples, guidance } from '$lib/kai/capabilities'
  import { tasks, type Intent } from '$lib/kai/workspace'
  let {
    choose,
    tryExample,
    favorites = [],
    favorite,
  }: {
    favorites?: Intent[]
    favorite?: (id: Intent) => void
    choose: (id: Intent) => void
    tryExample: (question: string) => void
  } = $props()
  let query = $state('')
  let topics = $derived(findCapabilities(query))
  let searching = $derived(!!query.trim())
  let open = $state<string>()
  let collapsed = $state<string[]>([])
  function toggle(title: string) {
    if (searching)
      collapsed = collapsed.includes(title)
        ? collapsed.filter((t) => t !== title)
        : [...collapsed, title]
    else open = open === title ? undefined : title
  }
  const expanded = (title: string) => (searching ? !collapsed.includes(title) : open === title)
  const prefix = $props.id()
</script>

<section class="capabilities" aria-label="Alle Aufgabenbereiche">
  <h3>Alle Aufgabenbereiche</h3>
  <p>
    Mit dem Stern heftest du bis zu vier Aufgaben an den Start. Fragen kannst du vor dem Senden
    anpassen.
  </p>
  <input
    type="search"
    aria-label="Funktionen und Beispiele durchsuchen"
    placeholder="Suchen, z. B. Galerie oder Paten"
    bind:value={query}
    oninput={() => (collapsed = [])}
  />
  {#each topics as topic, i (topic.title)}
    <div class={['topic', { expanded: expanded(topic.title) }]}>
      <button
        class="toggle"
        aria-expanded={expanded(topic.title)}
        aria-controls={prefix + '-topic-' + i}
        onclick={() => toggle(topic.title)}
      >
        <span class="icon"><Icon name={topic.icon} size={19} /></span>
        <span>{topic.title}</span>
        <small aria-hidden="true">{topic.items.length + topic.questions.length}</small>
        <span class="chevron" aria-hidden="true"></span>
      </button>
      <div id={prefix + '-topic-' + i} inert={!expanded(topic.title)}>
        {#if expanded(topic.title)}
          <div
            class="items"
            transition:slide={{ duration: prefersReducedMotion.current ? 0 : 180 }}
            onintroend={(e) => {
              const topicNode = e.currentTarget.closest('.topic')
              const body = topicNode?.closest<HTMLElement>('.body')
              if (!searching && expanded(topic.title) && body && topicNode)
                scrollPanelTo(body, topicNode)
            }}
          >
            {#each topic.items as id (id)}
              <div class="choice">
                {#if favorite}<button
                    class="pin"
                    aria-label={'Anheften · ' + tasks[id].label}
                    aria-pressed={favorites.includes(id)}
                    onclick={() => favorite?.(id)}>{favorites.includes(id) ? '★' : '☆'}</button
                  >{/if}
                <button onclick={() => choose(id)}
                  ><span
                    ><strong>{tasks[id].label}</strong><span class="hint">{guidance[id]}</span
                    ></span
                  ><Icon name="arrow" size={16} /></button
                >
              </div>{/each}
            {#if topic.questions.length}
              <div class="examples">
                <strong>Frag mich zum Beispiel</strong>
                {#each topic.questions as question (question)}
                  <button onclick={() => tryExample(question)}
                    >{question}<Icon name="chat" size={16} /></button
                  >
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <p role="status">Keine Treffer. Versuche ein anderes Stichwort.</p>
    <button onclick={() => (query = '')}>Alle Funktionen anzeigen</button>
  {/each}
  {#if !searching && !open}
    <div class="examples">
      <strong>Das kannst du mich fragen</strong>
      {#each [examples['Katzen & Profile'][0], examples['Patenschaften & Nachrichten'][0], examples['Entwürfe & Freigaben'][0]] as question (question)}
        <button onclick={() => tryExample(question)}
          >{question}<Icon name="chat" size={16} /></button
        >
      {/each}
    </div>
  {/if}
</section>

<style>
  .choice {
    display: flex;
    align-items: center;
  }
  .choice .pin {
    flex: none;
    width: 44px;
    min-height: 44px;
    color: var(--kh-text-accent);
    font-size: 1.35rem;
  }
  p {
    margin: 0 0 4px;
    line-height: 1.45;
    font-size: var(--kh-size-label);
  }
  input {
    min-width: 0;
    width: 100%;
    font-size: var(--kh-size-body);
    margin: 0 0 4px;
    padding: 10px 12px;
  }
  .examples {
    display: grid;
    gap: 4px;
    padding: 12px;
    border-radius: 12px;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-fern);
  }
  .examples strong {
    font-size: var(--kh-size-small);
  }
  .examples button {
    padding: 7px 8px;
    font-weight: 600;
    background: white;
    color: var(--kh-text-accent);
  }
  button {
    width: 100%;
  }
  button :global(svg) {
    flex: none;
  }
  section {
    display: grid;
    gap: 8px;
    padding: 4px 0 12px;
  }
  h3 {
    margin: 0 0 4px;
    font-size: var(--kh-size-lead);
  }
  .topic {
    border: 1px solid var(--kh-field-border);
    border-radius: 16px;
    background: white;
    scroll-margin-block: 8px;
  }
  .expanded {
    border-color: var(--kh-palette-fern);
  }
  button {
    display: flex;
    align-items: center;
    text-align: left;
    gap: 10px;
    justify-content: space-between;
    color: inherit;
    background: transparent;
    min-height: 46px;
    font-size: var(--kh-size-label);
    line-height: 1.3;
    border-radius: 12px;
    overflow-wrap: anywhere;
  }
  .toggle {
    display: grid;
    grid-template-columns: 32px 1fr auto 16px;
    padding: 10px;
    font-weight: 850;
    border-radius: 15px;
  }
  .icon {
    display: grid;
    place-items: center;
    background: var(--kh-palette-mist);
    color: var(--kh-palette-fern);
    height: 32px;
    border-radius: 50%;
  }
  small {
    font-size: var(--kh-size-small);
    font-weight: 700;
  }
  .chevron {
    width: 9px;
    height: 9px;
    border: solid currentColor;
    border-width: 0 2px 2px 0;
    transform: translateY(-2px) rotate(45deg);
  }
  .expanded .chevron {
    transform: translateY(2px) rotate(225deg);
  }
  .expanded .toggle,
  button:hover {
    background: var(--kh-palette-mist);
    color: var(--kh-palette-fern);
  }
  .expanded .toggle {
    border-radius: 15px 15px 0 0;
  }
  .expanded .icon {
    background: white;
  }
  .items {
    padding: 4px 6px;
  }
  .hint {
    display: block;
    font-weight: 500;
    line-height: 1.35;
    color: var(--kh-text-secondary);
    font-size: var(--kh-size-small);
    margin-top: 2px;
  }
  .items button {
    padding: 7px 10px;
    font-weight: 700;
  }
  .items button:hover {
    color: var(--kh-palette-berry);
  }
  @media (prefers-reduced-motion: no-preference) {
    .chevron {
      transition: transform 180ms ease;
    }
  }
</style>
