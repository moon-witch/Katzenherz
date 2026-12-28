<script lang="ts">
  import AccountSearch from '../../uebernahme/AccountSearch.svelte'
  import type { PageProps } from './$types'
  let { data, form }: PageProps = $props()
  let selection = $state<HTMLFormElement>()
  let target = $state<HTMLInputElement>()
  let changing = $state.raw<typeof form>()
  let year = $state<number>()
  let selected = $derived(year ?? data.current - 1)
  let account = $derived(form?.account)
  let existing = $derived(form?.uploads?.find((item) => item.year === selected))
</script>

<section class="certificate finance">
  <h1>Spenden&shy;bescheinigung hochladen</h1>
  {#if !data.allowed}
    <p>Nur Pascale kann Bescheinigungen im Mitgliederbereich bereitstellen oder entfernen.</p>
  {:else}
    {#if form?.message}<p role="alert">{form.message}</p>{/if}
    {#if !account || changing === form}
      <p>Wähle den Account, der das PDF erhalten soll. Auch frühere Spendenjahre sind möglich.</p>
      <form bind:this={selection} method="post" action="?/selectAccount">
        <input type="hidden" name="member" bind:this={target} />
      </form>
      <AccountSearch
        path={data.prefix + '/admin/uebernahme'}
        invitations={false}
        choose={(user) => {
          if (!target || !selection) return
          target.value = user.id
          year = undefined
          selection.requestSubmit()
        }}
      />
    {:else}
      {#if form?.notice}<p role="status">{form.notice}</p>{/if}
      <div class="recipient">
        <strong>{account.name}</strong>
        {account.email}
        <button type="button" class="chip" onclick={() => (changing = form)}
          >Account wechseln</button
        >
      </div>
      {#if form?.uploads?.length}<div class="years">
          Bereits hochgeladen
          {#each form.uploads as upload (upload.year)}
            <button
              type="button"
              class="chip"
              aria-pressed={selected === upload.year}
              onclick={() => (year = upload.year)}>{upload.year}</button
            >
          {/each}
        </div>{/if}
      <label
        >Spendenjahr<input
          type="number"
          min="1900"
          max={data.current}
          value={selected}
          oninput={(e) => (year = e.currentTarget.valueAsNumber)}
        /></label
      >
      {#key selected}
        <form
          method="post"
          enctype="multipart/form-data"
          action={existing ? '?/removeCertificate' : '?/uploadCertificate'}
        >
          <input type="hidden" name="member" value={account.id} />
          <input type="hidden" name="email" value={account.email} />
          <input type="hidden" name="year" value={selected} />
          {#if existing}
            <input type="hidden" name="document" value={existing.id} />
            <p>
              Für dieses Jahr ist schon ein PDF hinterlegt. Um es zu ersetzen, entferne zuerst den
              bisherigen Upload.
            </p>
          {:else}
            <label
              >Bescheinigung als PDF · max. 5 MB<input
                type="file"
                name="pdf"
                accept="application/pdf,.pdf"
                required
              /></label
            >
            <p>
              Das PDF erscheint sofort unter „Spendenbescheinigungen“. Es wird keine E-Mail
              verschickt. Der Jahresabschluss bleibt unverändert.
            </p>
          {/if}
          <label
            ><input type="checkbox" name="confirmed" value="yes" required />
            {existing
              ? 'Ich möchte diesen Upload endgültig entfernen.'
              : 'Ich habe Account, Spendenjahr und PDF geprüft.'}</label
          >
          <button
            class="action"
            disabled={!Number.isInteger(selected) || selected < 1900 || selected > data.current}
            >{existing ? 'Upload entfernen' : 'Im Mitgliederbereich bereitstellen'}</button
          >
        </form>
      {/key}
    {/if}
  {/if}
</section>

<style>
  .years {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    font-size: var(--kh-size-label);
  }
  .years button[aria-pressed='true'] {
    background: var(--kh-palette-mist);
    color: var(--kh-palette-pine);
  }

  .certificate {
    max-width: 38rem;
    overflow-wrap: anywhere;
  }
  .recipient,
  form,
  label {
    display: grid;
    gap: 0.65rem;
    min-width: 0;
  }
  .recipient {
    background: var(--kh-surface-soft, #faf5ee);
    border-radius: 1rem;
    padding: 1rem;
    justify-items: start;
  }
  label:has(input[type='checkbox']) {
    display: flex;
    align-items: flex-start;
  }
  input {
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }
  form {
    margin-top: 1rem;
  }
</style>
