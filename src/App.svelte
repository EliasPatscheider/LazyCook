<script lang="ts">
  import { onMount, tick } from "svelte";
  import { initialize, request, lines, type Recipe, type Page } from "./recipes";
  import HoldButton from "./HoldButton.svelte";
  import ActionIcon from "./ActionIcon.svelte";
  import RecipeEditor from "./RecipeEditor.svelte";
  import Pantry from "./Pantry.svelte";
  import ThemePicker from "./ThemePicker.svelte";
  import "./app.css";

  let page = $state.raw<Page>();
  let broken = $state(false);
  let query = $state("");
  let favorites = $state(false);
  let error = $state("");
  let limit = $state(40);
  let results = $state<HTMLDivElement>();
  let selected = $state.raw<Recipe>();
  type Mode = "home" | "detail" | "form";
  let mode = $state<Mode>("home");
  let random = $state(false);
  let busy = $state(false);
  let loading = $state(false);
  let revision = 0;
  let navigation = 0;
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

  type View = {
    screen: Destination["id"];
    mode: Mode;
    menu: boolean;
    top: number;
    id?: number;
    random: boolean;
  };

  function snapshot(): View {
    return {
      screen: currentScreen.id, mode, menu: drawer.open, top: window.scrollY,
      id: mode === "home" ? undefined : selected?.id, random
    };
  }

  // Tauri delegates Android Back to WebView history. Store only navigation
  // metadata here, never recipe contents or unsaved form fields.
  function visit(view: View, replace = false) {
    if (replace) history.replaceState(view, "");
    else {
      history.replaceState(snapshot(), "");
      history.pushState(view, "");
    }
    void renderView(view);
  }

  async function renderView(view: View) {
    const current = ++navigation;
    if (drawer.open && !view.menu) drawer.close();
    if (!pantry && view.screen === "pantry") listScroll = results?.scrollTop ?? 0;
    const returningToList = pantry && view.screen === "recipes";
    currentScreen = destinations.find(item => item.id === view.screen) ?? destinations[0];
    if (view.id !== undefined && selected?.id !== view.id) {
      // Forward navigation can revisit a recipe after a save or deletion.
      try {
        const recipe = await request<Recipe>("detail", {id: view.id});
        if (current !== navigation) return;
        selected = recipe;
      } catch {
        if (current !== navigation) return;
        view = { ...view, mode: "home", id: undefined, random: false };
        history.replaceState(view, "");
      }
    }
    if (view.id === undefined) selected = undefined;
    random = view.random;
    mode = view.mode;
    error = "";
    await tick();
    if (current !== navigation) return;
    if (view.menu && !drawer.open) drawer.showModal();
    menuOpen = drawer.open;
    if (returningToList && results) results.scrollTop = listScroll;
    window.scrollTo(0, view.top);
  }

  function navigate(next: Destination) {
    if (next.id === currentScreen.id) return back();
    // Choosing a destination consumes the drawer entry.
    visit({screen: next.id, mode: "home", menu: false, top: 0, random: false}, true);
  }

  function back() {
    if (!busy && (drawer.open || mode !== "home" || pantry)) history.back();
  }

  onMount(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    history.replaceState(snapshot(), "");
    const restore = (event: PopStateEvent) => {
      if (event.state) void renderView(event.state);
    };
    window.addEventListener("popstate", restore);
    initialize().then(refresh).catch(() => broken = true);
    return () => {
      window.removeEventListener("popstate", restore);
      history.scrollRestoration = previous;
    };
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
    if (results) results.scrollTop = 0;
    favorites = onlyFavorites;
    query = term;
    limit = 40;
    void refresh();
  }

  function show(recipe?: Recipe, surprise = false) {
    const reroll = mode === "detail";
    selected = recipe;
    visit({screen: currentScreen.id, mode: recipe ? "detail" : "form",
      menu: false, top: 0, id: recipe?.id, random: surprise}, reroll);
  }

  async function openRecipe(id?: number, previous?: number) {
    if (busy || loading) return;
    const current = revision;
    const source = navigation;
    busy = true;
    try {
      const recipe = id === undefined
        ? await request<Recipe | null>("pick", { filter: filter(), previous })
        : await request<Recipe>("detail", { id });
      if (recipe && source === navigation && current === revision && (previous === undefined || mode === "detail")) {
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
    const source = navigation;
    const creating = op === "save" && !selected;
    error = "";
    try {
      await request(op, args);
      if (creating) {
        favorites = false;
        query = "";
        limit = 40;
      }
      if (creating && results) results.scrollTop = 0;
      await refresh();
      if (op !== "favorite" && source === navigation) {
        history.go(mode === "form" && selected ? -2 : -1);
      }
    } catch (reason) {
      error = typeof reason === "string" ? reason : "Speichern fehlgeschlagen.";
    } finally {
      busy = false;
    }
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

<svelte:window onkeydown={e => { if (e.key === "Escape" && !drawer.open && mode !== "form") back(); }} />

<main hidden={mode !== "home"} class={{collection: !pantry && !!page && !broken}}>
  <header class="topbar">
    <button aria-label="Menü öffnen" aria-expanded={menuOpen} aria-controls="menu" aria-haspopup="dialog"
      disabled={busy} onclick={() => visit({...snapshot(), menu: true})}>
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
    <div class="results" bind:this={results}>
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
        {#if page.total}<button onclick={() => reset()}>Alle Rezepte anzeigen</button>{/if}
      {/each}
      {#if page.count > limit}<button onclick={() => { limit += 40; void refresh(); }}>Mehr anzeigen</button>{/if}
    </div>
  {/if}
</main>

<!-- Wait for click so a touch on the backdrop cannot activate the button beneath it. -->
<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_noninteractive_element_interactions (Escape and close button are available) -->
<dialog id="menu" class="drawer" aria-label="Hauptmenü" bind:this={drawer}
  oncancel={event => { event.preventDefault(); back(); }}
  onclick={event => {
    if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) back();
  }}>
  <header>
    <strong>Menü</strong>
    <button aria-label="Menü schließen" onclick={back}><ActionIcon name="close" /></button>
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

{#if mode === "form"}
  <main>
    <RecipeEditor recipe={selected} {busy} {error} cancel={back}
      save={fields => change("save", {id: selected?.id, fields})} />
  </main>
{:else if mode !== "home" && selected}
  <main class="detail">
    <header class="topbar">
      <button aria-label="Zurück" disabled={busy} onclick={back}><ActionIcon name="back" /> Zurück</button>
      <strong>{random ? "Zufallsauswahl" : "Rezept"}</strong>
    </header>
    <h1 aria-live="polite">{selected.name}</h1>
    <span>{selected.minutes} Min. {selected.cuisine && " · " + selected.cuisine}</span>
    {#if random && page && page.count > 1}
      <button class="primary" disabled={busy} onclick={() => openRecipe(undefined, selected?.id)}>{@render shuffle()} Nochmal würfeln</button>
    {/if}
    <h2>Zutaten</h2>
    <ul>{#each lines(selected.ingredients) as line}<li>{line}</li>{/each}</ul>
    <h2>Zubereitung</h2>
    <ol>{#each lines(selected.steps) as line}<li>{line}</li>{/each}</ol>
    <div class="detail-actions">
      <button disabled={busy} onclick={() => visit({...snapshot(), mode: "form", top: 0})}>
        <ActionIcon name="edit" /> Bearbeiten
      </button>
      {#key selected.id}
        <HoldButton label="Löschen" disabled={busy} onconfirm={() => change("delete", {id: selected?.id})}>
          <ActionIcon name="trash" /> Löschen
        </HoldButton>
      {/key}
    </div>
    {#if error}<p role="alert">{error}</p>{/if}
  </main>
{/if}
