<script lang="ts">
  let { city }: { city: string } = $props()
</script>

<svg class="seal" stroke="currentColor" fill="none" viewBox="0 0 174 114" aria-hidden="true">
  <g stroke-width="1.45">
    <circle cx="115" cy="57" r="52" /><circle cx="115" cy="57" r="47" />
    <path d="M66 54 Q48 46 31 54 T1 54 M65 63 Q48 55 31 63 T1 63 M67 72 Q48 64 31 72 T1 72" />
    <path
      d="M85 62h60m-59 6q7 4 14 0t14 0t14 0t14 0M94 61V45h42v16M90 44l25-10 25 10Z M99 47v12m8-12v12m8-12v12m8-12v12m8-12v12"
    />
  </g><g
    fill="currentColor"
    stroke="none"
    text-anchor="middle"
    font-family="Nunito"
    font-weight="850"
    font-size="10"
    letter-spacing="2"
  >
    <text x="115" y="28">{city}</text><text x="116" y="86">ΕΛΛΑΔΑ</text></g
  ></svg
>

<style>
  .seal {
    width: 24%;
    height: auto;
    position: absolute;
    right: -4%;
    bottom: -3%;
    transform: rotate(12deg);
    color: var(--kh-text-accent);
    pointer-events: none;
  }
</style>
