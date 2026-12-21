<script lang="ts">
  import AreaShell from '$lib/AreaShell.svelte'
  import { impact } from '$lib/impact'
  import { questions } from '$lib/questions'
  import { gifts } from '$lib/gifts'
  import { messages } from '$lib/i18n'
  import { giving } from '$lib/giving'
  let { data, children } = $props()
  let t = $derived(giving[data.locale]),
    m = $derived(messages[data.locale]),
    base = $derived('/' + data.locale + '/mein-bereich')
  let links = $derived([
    ['', data.locale === 'en' ? 'Overview' : data.locale === 'el' ? 'Επισκόπηση' : 'Übersicht'],
    ['/patenschaften', data.locale.startsWith('de') ? 'Patenschaften' : t.plans],
    ['/fragen', questions[data.locale].list],
    ['/favoriten', m.saved],
    ['/wirkung', impact[data.locale].link],
    ['/geschenke', gifts[data.locale].mine],
    ['/zahlungen', data.locale.startsWith('de') ? 'Zahlungen' : t.billing],
    ['/benachrichtigungen', t.preferences],
    ['/konto', data.locale === 'el' ? 'Λογαριασμός' : data.locale === 'en' ? 'Account' : 'Konto'],
  ])
  let section = $derived(data.path.split('/')[2])
</script>

{#if !section}
  {@render children()}
{:else}
  <AreaShell
    title={m.login}
    links={links.map(([path, label]) => [base + path, label])}
    current={base + '/' + section}>{@render children()}</AreaShell
  >
{/if}
