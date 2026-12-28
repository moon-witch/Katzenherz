<script lang="ts">
  import { inbox } from '$lib/account/inbox'
  import SearchHead from '$lib/SearchHead.svelte'
  import { association } from '$lib/association'
  import PageIntro from '$lib/components/common/PageIntro.svelte'
  import Postcard from '$lib/Postcard.svelte'
  let { data, form } = $props()
  let t = $derived(association[data.locale])
  let labels = $derived(t.form)
  let values = $derived(form?.values)
  let metaFields = $derived(data.pages.kontakt?.fields ?? association[data.locale].kontakt)
</script>

<SearchHead
  heading={metaFields[0]}
  body={metaFields[1]}
  language={data.pages.kontakt?.language}
  type="ContactPage"
  photo="/photos/onkel.webp"
  alt="Onkel auf Kreta"
/>

<div class="split">
  <div>
    <PageIntro
      locale={data.locale}
      fields={data.pages.kontakt?.fields ?? t.kontakt}
      language={data.pages.kontakt?.language ?? data.locale}
    />
    <Postcard scene="onkel" />
  </div>
  {#key form}
    <form method="POST" class={['paper', { 'workflow-enter': !!form }]}>
      {#if form?.state === 'sent'}<p role="status">{data.testInbox ? t.testSent : labels[12]}</p>
        {#if form.thread}<a href={data.prefix + '/mein-bereich/fragen/kontakt/' + form.thread}
            >{inbox[data.locale].saved} →</a
          >
        {:else if !data.member}<a href={data.prefix + '/anmelden?next=fragen'}
            >{inbox[data.locale].guest} →</a
          >{/if}
      {:else if form?.state === 'preview' && values}
        <h2>{labels[8]}</h2>
        <p>{values.name}<br />{values.email}<br />{labels[Number(values.topic)]}</p>
        <p>{values.message}</p>
        {#each Object.entries(values) as [key, value] (key)}<input
            type="hidden"
            name={key}
            {value}
          />{/each}
        <input type="hidden" name="token" value={form.token} />
        <div class="workflow-actions">
          <button class="secondary" name="step" value="edit">{labels[9]}</button>
          <button name="step" value="send">{labels[10]}</button>
        </div>
      {:else}
        {#if form && form.state !== 'edit'}<p role="alert">
            {labels[form.state === 'failed' ? 13 : 11]}
          </p>{/if}
        <label
          >{labels[0]}<input
            name="name"
            autocomplete="name"
            maxlength="100"
            required
            value={values?.name ?? data.person?.name}
          /></label
        >
        <label
          >{labels[1]}<input
            name="email"
            type="email"
            autocomplete="email"
            maxlength="254"
            required
            value={values?.email ?? data.person?.email}
          /></label
        >
        <label
          >{labels[2]}<select name="topic"
            >{#each [3, 4, 5] as i (i)}<option selected={values?.topic === String(i)} value={i}
                >{labels[i]}</option
              >{/each}</select
          ></label
        >
        <label
          >{labels[6]}<textarea
            name="message"
            rows="3"
            required
            maxlength="2000"
            value={values?.message}
          ></textarea></label
        >
        <small
          >{labels[7]}
          {#if data.member}{inbox[data.locale].hint}{/if}{#if data.testInbox}
            {t.testInbox}{/if}</small
        >
        <button name="step" value="preview">{labels[8]} →</button>
      {/if}
    </form>
  {/key}
</div>

<style>
  textarea {
    font: inherit;
    color: inherit;
    width: 100%;
    padding: 12px;
    border: 1px solid var(--kh-palette-fern);
    border-radius: 14px;
    resize: vertical;
  }
  form,
  .split > div {
    min-width: 0;
    width: 100%;
  }
  form p {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.55;
    margin: 0;
  }
  label {
    font-weight: 800;
  }
</style>
