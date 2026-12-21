<script lang="ts">
  let { scene = 0 }: { scene?: number } = $props()
</script>

<svg
  aria-hidden="true"
  viewBox="0 0 480 300"
  preserveAspectRatio="xMidYMid slice"
  xmlns="http://www.w3.org/2000/svg"
>
  <rect width="480" height="300" fill={scene % 2 ? '#f7d8b8' : '#c6e2de'} />
  <circle cx={scene % 2 ? 108 : 359} cy="77" r="44" fill="#fff1bc" />
  <path d="M0 152Q90 60 196 143T480 115V250H0Z" fill="#699498" />
  <path d="M0 166H480V258H0Z" fill="#498188" />
  <path
    d="M30 192h149m113-13h101m-48 21h82"
    stroke="#bfd6cc"
    stroke-width="4"
    stroke-linecap="round"
  />
  <g transform={scene % 2 ? 'translate(480 0) scale(-1 1)' : ''}>
    <path d="M0 129H33V91H112V172H136V126H197V253H0Z" fill="#fffaee" />
    <path
      d="M33 91a39.5 39.5 0 0 1 79 0ZM52 185v-38a20 20 0 0 1 40 0v38ZM155 151h19v32h-19Z"
      fill="#416276"
    />
    <path d="M0 232Q112 211 214 231T480 216V300H0Z" fill="#d19b77" />
    <path d="M2 255Q203 235 480 277V300H0Z" fill="#f3d9b6" />
    <g fill={['#263f38', '#b95d38', '#5d5558'][scene % 3]}>
      <path
        d="M223 250Q211 196 241 166Q212 157 224 91L254 113Q270 107 284 111L311 85Q329 147 300 164Q333 207 325 255Q275 267 223 250"
      />
      <path
        d="M303 247Q383 264 372 212T402 155"
        fill="none"
        stroke="currentColor"
        style:color={['#263f38', '#b95d38', '#5d5558'][scene % 3]}
        stroke-width="20"
        stroke-linecap="round"
      />
    </g>
    <path
      d="M241 137q8 11 17 0m21-1q8 11 17-1"
      fill="none"
      stroke="#fef6ca"
      stroke-width="4"
      stroke-linecap="round"
    />
    <path d="M262 148h11l-5 5Z" fill="#f5a78c" />
    <path d="M251 158l-47 10m45-18-53 2m91 4 47 10m-45-18 50 2" stroke="#fff9ee" stroke-width="2" />
    <path d="M232 177q17 43 12 78l50 3q-12-47 10-85-39 14-72 4" fill="#fffaee" />
    <path
      d="M0 284Q73 251 36 135M480 272Q400 231 448 100"
      fill="none"
      stroke="#304c3f"
      stroke-width="6"
    />
    <path
      d="M42 221Q-7 214 2 164Q41 172 42 221M46 205Q44 169 89 148Q96 191 46 205M432 201Q385 185 389 125Q431 151 432 201M430 181Q442 118 479 125Q475 167 430 181"
      fill="#416854"
    />
    <g fill="#b53e58"
      ><circle cx="433" cy="111" r="13" /><circle cx="454" cy="98" r="14" /><circle
        cx="456"
        cy="121"
        r="15"
      /><circle cx="36" cy="134" r="14" /><circle cx="19" cy="145" r="16" /></g
    >
  </g></svg
>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
</style>
