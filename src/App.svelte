<script lang="ts">
  import { onMount, tick } from "svelte";
  import { initialize, request, lines, type Recipe, type Page } from "./recipes";
  import RecipeChart from "./RecipeChart.svelte";
  import Pantry from "./Pantry.svelte";
  import ThemePicker from "./ThemePicker.svelte";
  import "./app.css";

  let page = $state.raw<Page>();
  let broken = $state(false);
  let query = $state("");
  let favorites = $state(false);
  let error = $state("");
  let limit = $state(40);
  let dialog: HTMLDialogElement;
  let selected = $state.raw<Recipe>();
  let mode = $state<"detail" | "form" | "delete">("detail");
  let random = $state(false);
  let busy = $state(false);
  let loading = $state(false);
  let revision = 0;
  let chart = $state(false);
  let ingredients = $state("");
  let steps = $state("");
  let uses = $state<number[]>([]);
  let assign = $state(false);
  const destinations = [
    { id: "recipes", label: "Rezepte", title: "Meine Rezepte", icon: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15" },
    { id: "pantry", label: "Vorrat", title: "Mein Vorrat", icon: "M2 10h20l-2.5 10h-15L2 10Zm4 0 4-6m8 6-4-6M9 14v2m6-2v2" }
  ] as const;
  type Destination = typeof destinations[number];
  let currentScreen = $state.raw<Destination>(destinations[0]);
  let drawer: HTMLDialogElement;
  let menuOpen = $state(false);
  let pantry = $derived(currentScreen.id === "pantry");
  let pantryDraft = $state("");
  let listScroll = 0;

  async function navigate(next: Destination) {
    drawer.close();
    if (next.id === currentScreen.id) return;
    if (!pantry) listScroll = window.scrollY;
    currentScreen = next;
    error = "";
    await tick();
    window.scrollTo(0, pantry ? 0 : listScroll);
  }

  function edit(expand = false) {
    ingredients = selected?.ingredients ?? "";
    steps = selected?.steps ?? "";
    uses = lines(ingredients).map((_, i) => selected?.first_use[i] ?? 0);
    assign = expand || uses.some(Boolean);
    mode = "form";
    dialog.scrollTop = 0;
  }

  // Keep links when lines move. A changed or deleted line needs a new assignment.
  function updateLines(kind: "ingredients" | "steps", value: string) {
    const before = lines(kind === "ingredients" ? ingredients : steps);
    const after = lines(value);
    const positions = new Map<string, number[]>();
    before.forEach((line, i) => {
      if (!positions.has(line)) positions.set(line, []);
      positions.get(line)!.push(i);
    });
    const indices = after.map(line => positions.get(line)?.shift());
    if (kind === "ingredients") {
      ingredients = value;
      uses = indices.map(i => i === undefined ? 0 : uses[i]);
    } else {
      steps = value;
      const moved = new Map<number, number>();
      indices.forEach((old, i) => { if (old !== undefined) moved.set(old + 1, i + 1); });
      uses = uses.map(n => moved.get(n) ?? 0);
    }
  }

  onMount(() => {
    initialize().then(refresh).catch(() => broken = true);
  });

  function filter() { return { query, favorites }; }

  async function refresh() {
    const current = ++revision;
    loading = true;
    try {
      const result = await request<Page>("list", { filter: filter(), limit });
      if (current === revision) page = result;
    } catch {
      if (current === revision) broken = true;
    } finally {
      if (current === revision) loading = false;
    }
  }

  function reset(onlyFavorites = false, term = "") {
    favorites = onlyFavorites;
    query = term;
    limit = 40;
    void refresh();
  }

  function show(recipe?: Recipe, surprise = false) {
    selected = recipe;
    chart = false;
    if (recipe) mode = "detail";
    else edit();
    error = "";
    random = surprise;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  async function openRecipe(id?: number, previous?: number) {
    if (busy || loading) return;
    const current = revision;
    busy = true;
    try {
      const recipe = id === undefined
        ? await request<Recipe | null>("pick", { filter: filter(), previous })
        : await request<Recipe>("detail", { id });
      if (recipe && current === revision && (previous === undefined || dialog.open)) {
        show(recipe, id === undefined);
      }
    } catch {
      error = "Rezept konnte nicht geladen werden.";
    } finally {
      busy = false;
    }
  }

  async function change(op: "save" | "delete" | "favorite", args: Record<string, unknown>) {
    if (busy) return;
    busy = true;
    error = "";
    try {
      await request(op, args);
      if (op === "save" && !selected) {
        favorites = false;
        query = "";
        limit = 40;
      }
      if (dialog.open) dialog.close();
      await refresh();
    } catch (reason) {
      error = typeof reason === "string" ? reason : "Speichern fehlgeschlagen.";
    } finally {
      busy = false;
    }
  }

  function save(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void change("save", {
      id: selected?.id,
      fields: { ...Object.fromEntries(data), minutes: Number(data.get("minutes")), first_use: uses }
    });
  }
</script>

{#snippet icon(path: string, size = 22, filled = false)}
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
    fill={filled ? "currentColor" : "none"}><path d={path}/></svg>
{/snippet}

{#snippet shuffle()}
  {@render icon("M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3.5m4-5Q16 6 19 6h2m-3-3 3 3-3 3")}
{/snippet}

<main>
  <header class="topbar">
    <button aria-label="Menü öffnen" aria-expanded={menuOpen} aria-controls="menu" aria-haspopup="dialog"
      disabled={busy} onclick={() => { drawer.showModal(); menuOpen = true; }}>
      {@render icon("M3 6h18M3 12h18M3 18h18", 24)}
    </button>
    <strong><i class="brand" aria-hidden="true"></i> LazyCook</strong>
    {#if !pantry}
    <button class="add" aria-label="Rezept hinzufügen" disabled={broken || !page || busy} onclick={() => show()}>
      {@render icon("M12 5v14M5 12h14", 26)}
    </button>
    {/if}
  </header>
  <h1 aria-live="polite">{currentScreen.title}</h1>
  {#if broken}
    <p role="alert">Die Sammlung konnte nicht geladen werden. Die gespeicherten Daten bleiben unverändert.</p>
  {:else if page && pantry}
    {#if error}<p role="alert">{error}</p>{/if}
    <Pantry collection={page} open={openRecipe} disabled={busy || loading} bind:draft={pantryDraft} />
  {:else if page}
    <div class="search">
      {@render icon("M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6")}
      <input type="search" aria-label="Rezepte suchen" placeholder="Rezept oder Zutat suchen" value={query} oninput={e => reset(favorites, e.currentTarget.value)}/>
    </div>
    <button class="primary" disabled={!page.count || loading || busy} onclick={() => openRecipe()}>
      {@render shuffle()} Zufälliges Rezept
    </button>
    <nav aria-label="Rezeptfilter">
      <button aria-pressed={!favorites} onclick={() => reset(false, query)}>Alle <small>{page.total}</small></button>
      <button aria-pressed={favorites} onclick={() => reset(true, query)}>Favoriten <small>{page.favorites}</small></button>
    </nav>
    {#if error}<p role="alert">{error}</p>{/if}
    {#each page.rows as recipe (recipe.id)}
      <article>
        <button class="row" onclick={() => openRecipe(recipe.id)}>
          {recipe.name}
          <span>{@render icon("M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2", 15)}
            {recipe.minutes} Min.{recipe.cuisine ? "  ·  " + recipe.cuisine : ""}
          </span>
        </button>
        <button class="heart" aria-label={"Favorit: " + recipe.name} aria-pressed={recipe.favorite}
          disabled={busy || loading} onclick={() => change("favorite", {id: recipe.id, favorite: !recipe.favorite})}>
          {@render icon("M12 21 4 13C-2 6 6 0 12 6 18 0 26 6 20 13Z", 23, recipe.favorite)}
        </button>
      </article>
    {:else}
      <p>{!page.total ? "Deine Sammlung ist leer." : favorites && !query ? "Tippe auf ein Herz, um Favoriten zu speichern." : "Keine passenden Rezepte."}</p>
      {#if !page.total}<button onclick={() => show()}>Erstes Rezept hinzufügen</button>
      {:else}<button onclick={() => reset()}>Alle Rezepte anzeigen</button>{/if}
    {/each}
    {#if page.count > limit}<button onclick={() => { limit += 40; void refresh(); }}>Mehr anzeigen</button>{/if}
  {/if}
</main>

<!-- Wait for click so a touch on the backdrop cannot activate the button beneath it. -->
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions (Escape and close button are available) -->
<dialog id="menu" class="drawer" aria-label="Hauptmenü" bind:this={drawer}
  onclose={() => menuOpen = false}
  onclick={event => {
    if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) drawer.close();
  }}>
  <header>
    <strong>Menü</strong>
    <button aria-label="Menü schließen" onclick={() => drawer.close()}>{@render icon("M6 6l12 12M18 6 6 18")}</button>
  </header>
  <nav aria-label="Bereiche">
    {#each destinations as item (item.id)}
      <button aria-current={item.id === currentScreen.id ? "page" : undefined} onclick={() => navigate(item)}>
        {@render icon(item.icon)} {item.label}
      </button>
    {/each}
  </nav>
  <ThemePicker />
</dialog>

<dialog bind:this={dialog} aria-labelledby="title" onclose={() => error = ""}>
  <header>
    <strong>{mode === "form" ? "LazyCook" : random ? "Zufallsauswahl" : "Rezept"}</strong>
    <button aria-label="Schließen" onclick={() => dialog.close()}>{@render icon("M6 6l12 12M18 6 6 18")}</button>
  </header>
  {#if mode === "form"}
    <h2 id="title">{selected ? "Rezept bearbeiten" : "Neues Rezept"}</h2>
    <form onsubmit={save}>
      <label>Name<input name="name" required maxlength="100" value={selected?.name ?? ""}/></label>
      <label>Dauer (Minuten)<input name="minutes" required type="number" min="1" max="9999" inputmode="numeric" value={selected?.minutes}/></label>
      <label>Küche (optional)<input name="cuisine" maxlength="50" value={selected?.cuisine ?? ""}/></label>
      <label>Zutaten<textarea name="ingredients" required rows="3" placeholder="Eine Zutat pro Zeile" value={ingredients} oninput={e => updateLines("ingredients", e.currentTarget.value)}></textarea></label>
      <label>Zubereitung<textarea name="steps" required rows="4" placeholder="Ein Schritt pro Zeile" value={steps} oninput={e => updateLines("steps", e.currentTarget.value)}></textarea></label>
      <details bind:open={assign}>
        <summary>Ablaufplan (optional)</summary>
        <p>Wähle für jede Zutat den ersten Schritt, in dem du sie brauchst. Prüfe die Zuordnung nach Textänderungen.</p>
        {#each lines(ingredients) as line, i}
          <label>{line}
            <select bind:value={uses[i]}>
              <option value={0}>Nicht zugeordnet</option>
              {#each lines(steps) as step, j}
                <option value={j+1}>{j+1}. {step}</option>
              {/each}
            </select>
          </label>
        {/each}
      </details>
      <button class="primary" disabled={busy}>Speichern</button>
    </form>
  {:else if selected}
    <h2 id="title">{selected.name}</h2>
    {#if mode === "delete"}
      <p>Dieses Rezept endgültig löschen?</p>
      <button onclick={() => mode = "detail"}>Abbrechen</button>
      <button class="danger" disabled={busy} onclick={() => change("delete", {id: selected?.id})}>Endgültig löschen</button>
    {:else}
      <span>{selected.minutes} Min. {selected.cuisine && " · " + selected.cuisine}</span>
      {#if random && page && page.count > 1}
        <button class="primary" disabled={busy} onclick={() => openRecipe(undefined, selected?.id)}>{@render shuffle()} Nochmal würfeln</button>
      {/if}
      <nav aria-label="Rezeptansicht">
        <button aria-pressed={!chart} onclick={() => chart = false}>Liste</button>
        <button aria-pressed={chart} onclick={() => chart = true}>Ablaufplan</button>
      </nav>
      {#if chart}
        <RecipeChart recipe={selected} onassign={() => edit(true)} />
      {:else}
      <h3>Zutaten</h3>
      <ul>{#each selected.ingredients.split("\n").filter(s => s.trim()) as line}<li>{line}</li>{/each}</ul>
      <h3>Zubereitung</h3>
      <ol>{#each selected.steps.split("\n").filter(s => s.trim()) as line}<li>{line}</li>{/each}</ol>
      {/if}
      <button onclick={() => edit()}>Bearbeiten</button>
      <button class="danger" onclick={() => mode = "delete"}>Löschen</button>
    {/if}
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</dialog>
