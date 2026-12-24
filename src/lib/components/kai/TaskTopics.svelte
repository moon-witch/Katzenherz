<script lang="ts">
  import { slide } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import Icon from '$lib/Icon.svelte'
  import { taskTopics, tasks, type Intent } from '$lib/kai/workspace'
  let { choose }: { choose: (id: Intent) => void } = $props()
  let open = $state<string>()
  const prefix = $props.id()
</script>

<section aria-label="Alle Aufgabenbereiche">
  <h3>Alle Aufgabenbereiche</h3>
  {#each taskTopics as topic, i (topic.title)}
    <div class={['topic', { expanded: open === topic.title }]}>
      <button
        class="toggle"
        aria-expanded={open === topic.title}
        aria-controls={prefix + '-topic-' + i}
        onclick={() => (open = open === topic.title ? undefined : topic.title)}
      >
        <span class="icon"><Icon name={topic.icon} size={19} /></span>
        <span>{topic.title}</span>
        <small aria-hidden="true">{topic.items.length}</small>
        <span class="chevron" aria-hidden="true"></span>
      </button>
      <div id={prefix + '-topic-' + i} inert={open !== topic.title}>
        {#if open === topic.title}
          <div
            class="items"
            transition:slide={{ duration: prefersReducedMotion.current ? 0 : 180 }}
            onintroend={(e) => {
              if (open === topic.title)
                e.currentTarget.closest('.topic')?.scrollIntoView({
                  block: 'nearest',
                  behavior: prefersReducedMotion.current ? 'instant' : 'smooth',
                })
            }}
          >
            {#each topic.items as id (id)}
              <button onclick={() => choose(id)}
                >{tasks[id].label}<Icon name="arrow" size={16} /></button
              >
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {/each}
</section>

<style>
  section {
    display: grid;
    gap: 8px;
    padding: 4px 0 12px;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 1.15rem;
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
    font-size: 15px;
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
    font-size: 14px;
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
  .items button {
    padding: 10px;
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
