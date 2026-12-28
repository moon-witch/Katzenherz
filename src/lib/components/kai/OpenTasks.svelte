<script lang="ts">
  import { taskCount } from '$lib/kai/chat'
  let {
    queue,
    base,
    start,
  }: {
    queue: { path: string; title: string; at: string }[]
    base: string
    start?: (path: string) => void
  } = $props()
  const date = new Intl.DateTimeFormat('de-CH', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Europe/Zurich',
  })
  const byTitle = $derived(Map.groupBy(queue, (item) => item.title))
</script>

<div class="task-answer">
  <p role="status">{taskCount(queue.length)}</p>
  {#if queue.length}
    <ul aria-label="Offene Aufgaben">
      {#each queue as item (item.path)}
        <li>
          <a
            href={base + item.path}
            onclick={(event) => {
              if (!start || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              start(item.path)
            }}
          >
            <span
              >{item.title}{#if (byTitle.get(item.title)?.length ?? 0) > 1}
                <small>· {date.format(new Date(item.at))}</small>{/if}</span
            >
            <span aria-hidden="true">→</span>
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  p {
    margin: 8px 0;
    line-height: 1.5;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  a {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    width: fit-content;
    overflow-wrap: anywhere;
    color: var(--kh-palette-berry);
    font-weight: 750;
    text-decoration: none;
  }
  a:is(:hover, :focus-visible) span:first-child {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  small {
    margin-inline-start: 0.3em;
    color: var(--kh-text-secondary);
    font-weight: 500;
  }
</style>
