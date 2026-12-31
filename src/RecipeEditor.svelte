<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import ActionIcon from "./ActionIcon.svelte";
  import { lines, request, type Recipe } from "./recipes";

  type Fields = Omit<Recipe, "id" | "favorite">;
  let { recipe, busy, error, save, cancel }: {
    recipe?: Recipe; busy: boolean; error: string;
    save: (fields: Fields) => void; cancel: () => void;
  } = $props();

  const initial = untrack(() => recipe);
  let name = $state(initial?.name ?? "");
  let minutes = $state(initial?.minutes);
  let cuisine = $state(initial?.cuisine ?? "");
  let steps = $state((initial ? lines(initial.steps) : [""]).map(text => ({ text })));
  let items = $state(lines(initial?.ingredients ?? ""));
  const defaults = ["Südtirolerisch", "Italienisch", "Österreichisch", "Deutsch", "Griechisch",
    "Indisch", "Japanisch", "Mexikanisch", "Thailändisch", "Türkisch", "Französisch", "Asiatisch"];
  let cuisines = $state.raw(defaults);
  let showCuisines = $state(false);
  let cuisineOptions = $derived(cuisines.filter(value => lower(value).includes(lower(cuisine.trim()))));
  let catalog = $state.raw<string[]>([]);
  let failed = $state(false);
  let ingredient = $state("");
  let editing = $state<number>();
  let input: HTMLInputElement;
  let submitted = $state(false);
  let stepErrors = $derived(steps.map(step => submitted && !step.text.trim()
    ? "Beschreibe, was in diesem Schritt passiert." : ""));
  let triedIngredient = $state(false);
  let nameError = $derived(submitted && !name.trim() ? "Gib deinem Rezept einen Namen." : "");
  let timeError = $derived(!submitted ? "" : minutes == null ? "Gib die Dauer an oder wähle eine Zeit."
    : !Number.isInteger(minutes) || minutes < 1 || minutes > 9999
      ? "Gib 1 bis 9999 ganze Minuten ein." : "");
  // Only split a leading quantity and complete units. Preserve free-form descriptions.
  function parseIngredient(text: string) {
    const amount = text.match(/^(?:\d+\s+\d+\/\d+|\d+(?:[.,/]\d+|[¼½¾])?|[¼½¾])/u)?.[0] ?? "";
    const rest = text.slice(amount.length).trimStart();
    const unit = rest.match(/^(?:kg|mg|g|ml|cl|l|EL|TL|Stück|Prisen?|Bund|Dosen?|Packung(?:en)?|Tassen?|Gramm|Liter)(?=\s|$)/i)?.[0] ?? "";
    return { prefix: [amount, unit].filter(Boolean).join(" "), label: rest.slice(unit.length).trim() };
  }

  const clean = (text: string) => text.trim().replace(/\s+/g, " ");
  const lower = (text: string) => text.toLowerCase();
  let parsed = $derived(parseIngredient(clean(ingredient)));
  let query = $derived(lower(parsed.label));
  let ingredientError = $derived(query || !(submitted || triedIngredient) ? ""
    : parsed.prefix ? "Ergänze den Namen der Zutat, z. B. Mehl."
    : editing !== undefined ? "Gib eine Zutat ein oder brich die Änderung ab."
    : !items.length ? "Füge mindestens eine Zutat hinzu." : "");
  function withQuantity(label: string) {
    return [parsed.prefix, label].filter(Boolean).join(" ");
  }
  let matches = $derived(catalog.filter(item => lower(item).includes(query)));
  let exact = $derived(matches.find(item => lower(item) === query));

  onMount(() => {
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", revealSuggestions);
    return () => viewport?.removeEventListener("resize", revealSuggestions);
  });

  onMount(async () => {
    let names: string[] = [];
    try {
      const options = await request<{ingredients: string[]; cuisines: string[]}>("editorOptions");
      names = options.ingredients;
      cuisines = [...new Map([...options.cuisines, ...defaults].map(s => [lower(s), s])).values()];
    }
    catch { failed = true; }
    try {
      const pantry = JSON.parse(localStorage.getItem("lazycook.pantry.v1") ?? "[]");
      if (Array.isArray(pantry)) names.push(...pantry.filter(s => typeof s === "string"));
    } catch { /* Recipe suggestions still work without local storage. */ }
    catalog = [...new Map(names.map(s => [lower(s), s])).values()];
  });

  function revealSuggestions() {
    const height = window.visualViewport?.height ?? window.innerHeight;
    if (document.activeElement === input && input.getBoundingClientRect().bottom + 150 > height) {
      input.scrollIntoView({ block: "start" });
    }
  }

  function clearEntry() {
    ingredient = "";
    editing = undefined;
    triedIngredient = false;
  }

  function add(value = exact ?? parsed.label) {
    const label = clean(value);
    if (!label) { triedIngredient = true; return; }
    const text = withQuantity(label);
    if (editing === undefined) items.push(text);
    else items[editing] = text;
    if (!catalog.some(item => lower(item) === lower(label))) catalog = [...catalog, label];
    clearEntry();
    input.focus();
  }

  function editItem(index: number) {
    editing = index;
    ingredient = items[index];
    input.focus();
    input.select();
  }

  function grow(field: HTMLTextAreaElement) {
    function resize() {
      field.style.height = "auto";
      field.style.height = field.scrollHeight + 2 + "px";
    }
    let width = 0;
    const observer = new ResizeObserver(([entry]) => {
      if (width !== entry.contentRect.width) {
        width = entry.contentRect.width;
        resize();
      }
    });
    observer.observe(field);
    field.addEventListener("input", resize);
    return () => {
      observer.disconnect();
      field.removeEventListener("input", resize);
    };
  }

  function removeStep(index: number) {
    steps.splice(index, 1);
  }

  async function appendStep() {
    steps.push({ text: "" });
    await tick();
    document.getElementById("step-" + steps.length)?.focus();
  }

  async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    submitted = true;
    await tick();
    const invalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus({ preventScroll: true });
      invalid.scrollIntoView({ block: "center" });
      return;
    }
    if (query) add();
    save({
      name, minutes: minutes!, cuisine,
      ingredients: items.join("\n"),
      steps: steps.map(step => clean(step.text)).join("\n")
    });
  }
</script>

{#snippet hint(id: string, message: string)}
  {#if message}
    <p class="hint" {id} role="alert">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
        <circle cx="10" cy="10" r="8.5"/><path d="M10 5.5v5.1M10 14v.1"/>
      </svg>
      {message}
    </p>
  {/if}
{/snippet}

<header class="topbar">
  <button type="button" aria-label="Zurück" disabled={busy} onclick={cancel}><ActionIcon name="back" /></button>
  <i class="brand" aria-hidden="true"></i>
  <button type="submit" form="recipe-editor" class="add" aria-label="Speichern" disabled={busy}><ActionIcon name="check" /></button>
  {#if error}<div class="save-error">{@render hint("save-error", error)}</div>{/if}
</header>
<h1>{recipe ? "Rezept bearbeiten" : "Neues Rezept"}</h1>
<form id="recipe-editor" novalidate onsubmit={submit}>
  <label>Name<input required maxlength="100" bind:value={name} placeholder="z. B. Pilzrisotto"
    aria-invalid={!!nameError} aria-describedby={nameError ? "name-error" : undefined} /></label>
  {@render hint("name-error", nameError)}
  <div class="pair">
    <label>Dauer (Minuten)<input required type="number" min="1" max="9999" inputmode="numeric" bind:value={minutes}
      aria-invalid={!!timeError} aria-describedby={timeError ? "time-error" : undefined} /></label>
    <div class="cuisine" onfocusout={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) showCuisines = false;
    }}>
      <label>Küche (optional)<input maxlength="50" bind:value={cuisine} autocomplete="off"
        placeholder="Auswählen" onfocus={() => showCuisines = true} onclick={() => showCuisines = true}
        oninput={() => showCuisines = true} onkeydown={e => { if (e.key === "Escape") showCuisines = false; }} /></label>
      {#if showCuisines && cuisineOptions.length}
        <div class="suggestions options" role="group" aria-label="Küchenvorschläge">
          {#each cuisineOptions as option}
            <button type="button" onclick={() => { cuisine = option; showCuisines = false; }}>{option}</button>
          {/each}
        </div>
      {/if}
    </div>
  </div>
  {@render hint("time-error", timeError)}
  <div class="choices">
    {#each [15, 30, 45, 60] as time}
      <button type="button" aria-pressed={minutes === time} onclick={() => minutes = time}>{time} Min.</button>
    {/each}
  </div>

  <h2>Zutaten</h2>
  {#each items as item, i}
    <div class="line">
      <button class="item" type="button" disabled={editing !== undefined} onclick={() => editItem(i)}>{item}</button>
      <button type="button" class="remove" aria-label={item + " entfernen"} disabled={editing !== undefined}
        onclick={() => items.splice(i, 1)}><ActionIcon name="close" /></button>
    </div>
  {/each}
  <label>{editing === undefined ? "Zutat" : "Zutat bearbeiten"}<input autocomplete="off" bind:this={input} bind:value={ingredient} placeholder="z. B. 250 g Mehl oder 2 Eier"
    aria-invalid={!!ingredientError} aria-describedby={ingredientError ? "ingredient-error" : undefined}
    oninput={revealSuggestions} enterkeyhint="done" onkeydown={event => {
      if (event.key === "Enter" && !event.isComposing) { event.preventDefault(); add(); }
    }} /></label>
  {@render hint("ingredient-error", ingredientError)}
  {#if failed}<p>Zutatenvorschläge sind nicht verfügbar. Du kannst Zutaten selbst eingeben.</p>{/if}
  {#if query}
    <div class="suggestions" role="group" aria-label="Zutatenvorschläge">
      {#each (exact ? [exact] : matches.slice(0, 5)) as match}
        <button type="button" onclick={() => add(match)}>{withQuantity(match)}</button>
      {/each}
      {#if !exact}
        <button type="button" class="new" onclick={() => add()}
          aria-label={"„" + withQuantity(parsed.label) + "“ " + (editing === undefined ? "hinzufügen" : "übernehmen")}>
          <ActionIcon name={editing === undefined ? "add" : "check"} /> {withQuantity(parsed.label)}
        </button>
      {/if}
    </div>
  {/if}
  {#if editing !== undefined}
    <button type="button" class="cancel" aria-label="Änderung abbrechen" onclick={clearEntry}><ActionIcon name="close" /></button>
  {/if}

  <h2>Zubereitung</h2>
  {#each steps as step, i (step)}
    <div class="step">
      <div class="step-title">
        <label for={"step-" + (i+1)}>Schritt {i+1}</label>
        {#if steps.length > 1}
          <button type="button" class="remove" aria-label={"Schritt " + (i+1) + " entfernen"} onclick={() => removeStep(i)}><ActionIcon name="close" /></button>
        {/if}
      </div>
      <textarea {@attach grow} id={"step-" + (i+1)} rows="3" required
        placeholder="Was ist zu tun?" bind:value={step.text}
        aria-invalid={!!stepErrors[i]} aria-describedby={stepErrors[i] ? "step-error-" + (i+1) : undefined}></textarea>
      {@render hint("step-error-" + (i+1), stepErrors[i])}
    </div>
  {/each}
  <button class="new next" type="button" aria-label="Schritt hinzufügen" onclick={appendStep}><ActionIcon name="add" /></button>
</form>

<style>
  .hint {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 6px 2px 0;
    color: var(--danger);
    font-size: .875rem;
    line-height: 1.4;
  }
  .hint svg { margin-top: 2px; }
  [aria-invalid="true"] {
    border-color: var(--danger);
    background: color-mix(in srgb, var(--danger) 5%, var(--panel));
    outline-color: var(--danger);
  }
  .save-error { grid-column: 1 / -1; background: var(--surface); border-radius: 12px; padding: 6px 10px 12px; }
  header .brand { justify-self: center; }
  header button:first-child, .new { color: var(--accent); }
  .remove, .cancel { color: var(--quiet); }
  h2 { font-size: 1.3rem; margin: 22px 0 0; }
  .pair { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; align-items: end; }
  .pair label { font-size: .9rem; }
  .pair input { font-size: 1rem; height: 50px; }
  .choices, .line { display: flex; align-items: center; gap: 6px; margin-top: 8px; }
  .choices button { flex: 1; font-size: .85rem; padding: 0; border: 1px solid var(--line); }
  .choices [aria-pressed=true] { background: var(--surface); border-color: currentColor; }
  .step { margin-top: 10px; }
  .step-title { display: flex; justify-content: space-between; align-items: center; min-height: 48px; }
  .step-title label { margin: 0; font-weight: 650; }
  textarea { margin: 0; resize: none; overflow: hidden; }
  .next { display: flex; margin: 14px auto 0; }
  .item { flex: 1; justify-content: start; text-align: left; background: var(--surface); }
  input[enterkeyhint] { scroll-margin-top: 24px; }
  .suggestions { margin-top: 6px; border-radius: 14px; border: 1px solid var(--line); background: var(--panel); }
  .suggestions button { justify-content: start; text-align: left; width: 100%; }
  .cancel { margin-top: 8px; }
  .suggestions button + button { border-top: 1px solid var(--line); border-radius: 0; }
  .cuisine { position: relative; }
  .options { position: absolute; right: 0; width: min(16rem, 85vw); max-height: 30dvh; overflow-y: auto; box-shadow: 0 6px 18px #0002; }
  .options button:hover, .options button:focus-visible { background: var(--surface); }
</style>
