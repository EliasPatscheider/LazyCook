<script lang="ts">
  import { request, type Page } from "./recipes";

  let { collection, open, disabled, draft = $bindable() }: {
    collection: Page; open: (id: number) => void; disabled: boolean; draft: string;
  } = $props();

  type Suggestions = {
    count: number;
    ideas: string[];
    rows: { id: number; name: string; minutes: number; total: number; missing: string[] }[];
  };

  const storageKey = "lazycook.pantry.v1";
  let storageError = $state(false);
  function restore(): string[] {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      if (Array.isArray(data) && data.every(item => typeof item === "string")) return data;
    } catch { /* Storage may be unavailable in a WebView. */ }
    storageError = true;
    return [];
  }

  let items = $state.raw(restore());
  let input: HTMLInputElement;
  let limit = $state(20);
  let result = $state.raw<Suggestions>();
  let pending = $state(false);
  let failed = $state(false);
  let retry = $state(0);
  let notice = $state("");

  $effect(() => {
    // Reload when a recipe is edited or deleted from the detail dialog.
    if (!collection.total) return;
    retry;
    let active = true;
    failed = false;
    pending = true;
    if (limit === 20) result = undefined;
    request<Suggestions>("suggest", { items, limit }).then(data => {
      if (active) result = data;
    }).catch(() => { if (active) failed = true; })
      .finally(() => { if (active) pending = false; });
    return () => { active = false; };
  });

  function update(next: string[]) {
    items = next;
    limit = 20;
    notice = "";
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      storageError = false;
    } catch { storageError = true; }
  }

  function add(text: string) {
    const unique = new Map(items.map(item => [item.toLowerCase(), item]));
    for (const part of text.split(/[,;\n]+/)) {
      const name = part.trim().replace(/\s+/g, " ");
      if (name && !unique.has(name.toLowerCase())) unique.set(name.toLowerCase(), name);
    }
    if (unique.size > items.length) update([...unique.values()]);
    else notice = "Keine neue Zutat hinzugefügt.";
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    add(draft);
    draft = "";
    input.focus();
  }
</script>

<form onsubmit={submit}>
  <label for="ingredient">Was hast du zu Hause?</label>
  <div class="entry">
    <input id="ingredient" bind:this={input} bind:value={draft} placeholder="z. B. Eier, Milch, Mehl"
      enterkeyhint="done" autocomplete="off" aria-describedby="hint"
      onpaste={event => {
        const text = event.clipboardData?.getData("text");
        if (text?.includes("\n") && !draft.trim()) {
          event.preventDefault();
          add(text);
        }
      }} />
    <button class="add" aria-label="Zutaten hinzufügen" disabled={!draft.trim()}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-linecap="round" stroke-width="2"/>
      </svg>
    </button>
  </div>
  <p id="hint">Mehrere Zutaten mit Komma trennen.</p>
</form>
{#if storageError}<p role="alert">Vorrat kann nicht dauerhaft gespeichert werden.</p>{/if}
{#if notice}<p role="status">{notice}</p>{/if}

{#if items.length}
  <div class="selected" role="group" aria-label="Vorhandene Zutaten">
    {#each items as item (item)}
      <button class="ingredient" aria-label={item + " entfernen"} onclick={() => update(items.filter(s => s !== item))}>
        <span>{item}
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
          <path d="M4 4l8 8M4 12l8-8" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"/>
        </svg></span>
      </button>
    {/each}
  </div>
{/if}

{#if !collection.total}
  <p>Speichere ein Rezept, um Vorschläge zu erhalten.</p>
{:else if failed}
  <p role="alert">Vorschläge konnten nicht geladen werden.</p>
  <button onclick={() => retry++}>Erneut versuchen</button>
{:else if result}
  {#if items.length}
    <h2 role="status">Rezeptvorschläge <small>({result.count})</small></h2>
    {#if result.count}
      <p>Mengen werden nicht geprüft.</p>
      {#each result.rows as row (row.id)}
        <article>
          <button class="row" disabled={disabled} onclick={() => open(row.id)}>
            {row.name}
            <span>{row.minutes} Min. · {row.total - row.missing.length} von {row.total} Zutaten</span>
            {#if row.missing.length}
              <span>Fehlt noch: {row.missing.join(", ")}</span>
            {:else}
              <span class="complete">✓ Alle Zutaten vorhanden</span>
            {/if}
          </button>
        </article>
      {/each}
      {#if result.count > result.rows.length}<button disabled={pending} onclick={() => limit += 20}>Mehr anzeigen</button>{/if}
    {:else}
      <p>Noch kein Treffer. Probiere eine Zutat aus deinen Rezepten.</p>
    {/if}
  {/if}
  {#if result.ideas.length}
    <h2>Aus deinen Rezepten</h2>
    <div class="chips">
      {#each result.ideas as idea (idea)}
        <button onclick={() => add(idea)}><span aria-hidden="true">+</span>{idea}</button>
      {/each}
    </div>
  {/if}
{:else}
  <p role="status">Rezepte werden verglichen …</p>
{/if}

<style>
  label { font-weight: 600; }
  .entry, .chips { display: flex; gap: 8px; margin-top: 8px; }
  .entry input {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  p { margin: 6px 0 12px; font-size: .9rem; }
  .chips { flex-wrap: wrap; gap: 6px; }
  .chips button {
    padding-inline: 10px;
    max-width: 100%;
    border-radius: 24px;
    border: 1px solid var(--line);
    font-size: .95rem;
    gap: 5px;
  }
  .chips span { color: var(--accent); font-size: 1.25rem; margin: 0; }
  .selected { display: flex; flex-wrap: wrap; column-gap: 6px; margin-block: -6px -10px; }
  .ingredient { max-width: 100%; padding: 0; border-radius: 7px; }
  .ingredient span {
    margin: 0;
    padding: 5px 7px 5px 9px;
    border-radius: 7px;
    background: var(--surface);
    color: var(--text);
    font-size: .8125rem;
    font-weight: 500;
    line-height: 1.4;
    gap: 4px;
  }
  .ingredient svg { color: var(--quiet); }
  h2 { margin: 26px 0 8px; font-size: 1.22rem; letter-spacing: -.02em; }
  small { color: var(--quiet); font-size: 1rem; }
  .complete { font-weight: 650; color: var(--accent); }
</style>
