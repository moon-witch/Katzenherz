<script lang="ts">
  import { assistantName } from '$lib/kai/workspace'
</script>

<div role="status" aria-label={assistantName + ' antwortet'}><i></i><i></i><i></i></div>

<style>
  div {
    display: flex;
    gap: 5px;
    align-items: center;
    width: fit-content;
    padding: 14px 18px;
    background: var(--kh-palette-mist);
    border-radius: 18px 18px 18px 5px;
    margin: 10px 0;
  }
  i {
    border-radius: 50%;
    width: 7px;
    height: 7px;
    background: var(--kh-palette-pine);
  }
  @media (prefers-reduced-motion: no-preference) {
    i {
      animation: pulse 1.05s ease-in-out infinite;
    }
    i:nth-child(2) {
      animation-delay: 0.14s;
    }
    i:nth-child(3) {
      animation-delay: 0.28s;
    }
  }
  @keyframes pulse {
    0%,
    60%,
    100% {
      transform: translateY(0);
      opacity: 0.55;
    }
    30% {
      transform: translateY(-4px);
      opacity: 1;
    }
  }
</style>
