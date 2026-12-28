<script lang="ts">
  const paths = {
    expand: 'M2 12h20m-5-5 5 5-5 5M7 7l-5 5 5 5',
    close: 'M6 6l12 12M6 18L18 6',
    pen: 'M4 16 16 4l4 4L8 20l-5 1zM14 6l4 4',
    pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    shuffle: 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3',
    save: 'M4 3h12l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M7 3v6h9V3M8 15l3 3 5-6',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    home: 'M3 11 12 3 21 11V21H14V14H10V21H3Z',
    person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 7 0 0 1 16 0',
    settings: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
    up: 'M12 20V4m-7 7 7-7 7 7',
    image: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 7h1v1h-1z',
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    left: 'M20 12H4m7-7-7 7 7 7',
    gift: 'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C10 1 4 2 6 6Q7 9 12 9C14 1 20 2 18 6Q17 9 12 9',
    bowl: 'M2 12h20q-1 8-7 8H9q-6 0-7-8ZM5 11Q4 7 9 7Q11 2 15 7Q20 7 19 11',
    care: 'M12 22S3 19 3 12V5l9-3 9 3v7q0 7-9 10ZM8 12h8m-4-4v8',
    mail: 'M2 5h20v14H2zM2 5l10 8L22 5',
    paw: 'M5 10c-3 0-4-6-1-6s4 6 1 6ZM10 7C7 7 6 1 9 1s4 6 1 6ZM15 7c-3 0-2-6 1-6s2 6-1 6ZM20 11c-3 0-2-6 1-6s2 6-1 6ZM6 14q6-10 12 0c5 7-1 9-6 6-5 3-11 1-6-6Z',
    check: 'M4 12l5 5L20 6',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    catChat:
      'M4 16Q2 14 3 10L4 3l5 3q3-1 6 0l5-3 1 7c2 8-6 12-13 9l-5 2zM8 11v1m8-1v1m-5 2 1 1 1-1',
    chat: 'M4 16A9 8 0 1 1 9 19L3 21Z M8 10h8m-8 4h5',
    lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
    heart: 'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5Z',
    menu: 'M3 5h18M3 12h18M3 19h18',
  }
  let {
    name,
    size = 21,
    filled = false,
  }: { name: keyof typeof paths; size?: number; filled?: boolean } = $props()
</script>

<svg
  aria-hidden="true"
  viewBox="0 0 24 24"
  width={size}
  height={size}
  stroke="currentColor"
  fill={filled ? 'currentColor' : 'none'}
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"><path d={paths[name]} /></svg
>

<style>
  svg {
    flex: none;
  }
</style>
