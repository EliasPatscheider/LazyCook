<script lang="ts">
  const choices = [
    { value: "system", label: "System" },
    { value: "light", label: "Hell" },
    { value: "dark", label: "Dunkel" }
  ];
  const root = document.documentElement;
  let selected = $state(root.dataset.theme ?? "system");
  let failed = $state(false);

  function choose(value: string) {
    selected = value;
    if (value === "system") delete root.dataset.theme;
    else root.dataset.theme = value;
    try {
      if (value === "system") localStorage.removeItem("lazycook.theme.v1");
      else localStorage.setItem("lazycook.theme.v1", value);
      failed = false;
    } catch {
      failed = true;
    }
  }
</script>

<fieldset>
  <legend>Design</legend>
  <div>
    {#each choices as choice}
      <label>
        <input type="radio" name="theme" value={choice.value} checked={selected === choice.value}
          onchange={() => choose(choice.value)} />
        {choice.label}
      </label>
    {/each}
  </div>
  {#if failed}<p role="alert">Das Design gilt nur bis zum nächsten Start.</p>{/if}
</fieldset>

<style>
  fieldset { border: 0; padding: 0; margin: 28px 0 0; min-width: 0; }
  legend { padding: 0 8px 10px; font-weight: 600; color: var(--quiet); }
  div { display: flex; flex-wrap: wrap; background: var(--surface); border-radius: 14px; padding: 4px; }
  label {
    position: relative;
    display: grid;
    place-items: center;
    flex: 1 0 4.4rem;
    min-height: 48px;
    margin: 0;
    border-radius: 11px;
    font-size: .9rem;
    font-weight: 600;
    cursor: pointer;
  }
  input { position: absolute; inset: 0; opacity: 0; height: 100%; margin: 0; cursor: pointer; }
  label:has(:checked) { background: var(--panel); color: var(--accent); box-shadow: 0 1px 3px #0002; }
  label:has(:focus-visible) { outline: 2px solid var(--accent); }
  label:active { opacity: .7; }
</style>
