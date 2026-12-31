<script lang="ts">
  import { onDestroy } from "svelte";
  import type { Snippet } from "svelte";

  let { label, disabled = false, onconfirm, children }: {
    children: Snippet;
    label: string;
    disabled?: boolean;
    onconfirm: () => void;
  } = $props();

  const duration = 1500;
  const hintId = $props.id();
  // Suppress the synthetic tap on the newly exposed page when the finger lifts.
  function suppressTap(button: HTMLButtonElement) {
    const prevent = (event: TouchEvent) => event.preventDefault();
    button.addEventListener("touchstart", prevent, { passive: false });
    return () => button.removeEventListener("touchstart", prevent);
  }
  let active = $state<number | string | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    clearTimeout(timer);
    active = null;
  }

  function start(source: number | string) {
    if (disabled || active !== null) return;
    active = source;
    timer = setTimeout(() => {
      cancel();
      if (!disabled && !document.hidden) onconfirm();
    }, duration);
  }

  function release(event: PointerEvent) {
    if (active === event.pointerId) cancel();
  }

  $effect(() => { if (disabled) cancel(); });
  onDestroy(cancel);
</script>

<svelte:window onblur={cancel} onscroll={cancel} onpopstate={cancel} />
<svelte:document onvisibilitychange={cancel} />

<button {@attach suppressTap} type="button" {disabled} aria-label={label} aria-describedby={hintId}
  data-holding={active !== null} style:--duration={duration + "ms"}
  oncontextmenu={event => event.preventDefault()}
  onpointerdown={event => {
    if (!event.isPrimary || event.button !== 0 || active !== null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start(event.pointerId);
  }}
  onpointermove={event => {
    if (active !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) cancel();
  }}
  onpointerup={release} onpointercancel={release} onlostpointercapture={release}
  onblur={cancel}
  onkeydown={event => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) start(event.key);
  }}
  onkeyup={event => { if (event.key === active) cancel(); }}>
  {@render children()}
</button>
<small hidden id={hintId}>{(duration / 1000).toLocaleString("de-DE")} Sekunden gedrückt halten</small>

<style>
  button {
    position: relative;
    color: var(--danger);
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
    touch-action: manipulation;
  }
  button[data-holding=true] { background: color-mix(in srgb, currentColor 18%, var(--panel)); opacity: 1; }
  button[data-holding=true]::after {
    content: "";
    position: absolute;
    inset: auto 12px 3px;
    height: 3px;
    background: currentColor;
    border-radius: 3px;
    transform-origin: left;
    animation: fill var(--duration) linear forwards;
  }
  @keyframes fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @media (prefers-reduced-motion: reduce) {
    button[data-holding=true]::after { animation-timing-function: steps(3, end); }
  }
</style>
