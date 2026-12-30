<script lang="ts">
  import { onMount } from "svelte";
  import { initialize, request, type Recipe, type Page } from "./recipes";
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
    mode = recipe ? "detail" : "form";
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
      fields: { ...Object.fromEntries(data), minutes: Number(data.get("minutes")) }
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
  <header>
    <strong><i class="brand" aria-hidden="true"></i> LazyCook</strong>
    <button class="add" aria-label="Rezept hinzufügen" disabled={broken || !page || busy} onclick={() => show()}>
      {@render icon("M12 5v14M5 12h14", 26)}
    </button>
  </header>
  <h1>Meine Rezepte</h1>
  {#if broken}
    <p role="alert">Die Sammlung konnte nicht geladen werden. Die gespeicherten Daten bleiben unverändert.</p>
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
      <label>Zutaten<textarea name="ingredients" required rows="3" placeholder="Eine Zutat pro Zeile" value={selected?.ingredients ?? ""}></textarea></label>
      <label>Zubereitung<textarea name="steps" required rows="4" placeholder="Ein Schritt pro Zeile" value={selected?.steps ?? ""}></textarea></label>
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
      <h3>Zutaten</h3>
      <ul>{#each selected.ingredients.split("\n").filter(s => s.trim()) as line}<li>{line}</li>{/each}</ul>
      <h3>Zubereitung</h3>
      <ol>{#each selected.steps.split("\n").filter(s => s.trim()) as line}<li>{line}</li>{/each}</ol>
      <button onclick={() => { mode = "form"; dialog.scrollTop = 0; }}>Bearbeiten</button>
      <button class="danger" onclick={() => mode = "delete"}>Löschen</button>
    {/if}
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</dialog>
