<script lang="ts">
  const paths = {
    back: "M20 12H4m7-7-7 7 7 7",
    edit: "M15 5l4 4M4 20l5-1L20 8a2.8 2.8 0 0 0-4-4L5 15z",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 13q0 2 2 2h8q2 0 2-2l1-13M10 10v7m4-7v7",
    check: "M4 12l5 5L20 6",
    add: "M12 4v16M4 12h16",
    close: "M6 6l12 12M18 6 6 18"
  };
  let { name }: { name: keyof typeof paths } = $props();
</script>

<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
  <path d={paths[name]} />
</svg>
