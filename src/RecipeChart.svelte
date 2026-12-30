<script lang="ts">
  import { lines, type Recipe } from "./recipes";

  let { recipe, onassign }: { recipe: Recipe; onassign: () => void } = $props();
  const steps = $derived(lines(recipe.steps));
  const rows = $derived(lines(recipe.ingredients).map((text, i) =>
    ({ text, start: recipe.first_use[i] || 0 })));
  const pending = $derived(rows.filter(row => !row.start));
  const sorted = $derived(rows.filter(row => row.start).sort((a, b) => a.start - b.start));
  const first = $derived(sorted[0]?.start ?? steps.length + 1);
  const columns = $derived.by(() => {
    let count = 0;
    return steps.slice(first - 1).map((text, i) => {
      const number = first + i;
      while (count < sorted.length && sorted[count].start <= number) count++;
      return { text, number, count };
    });
  });
</script>

{#if sorted.length}
  <p>Von links nach rechts lesen. Jede Zutat kommt im Schritt direkt daneben dazu.</p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling for wide tables) -->
  <div class="scroll" role="region" aria-label="Ablauf von links nach rechts" tabindex="0">
    <table aria-label="Zutaten und Arbeitsschritte">
      <colgroup>
        <col style="width: 8rem" />
        {#each columns as col}
          <col style:width={col.text.length > 28 ? "10rem" : "6rem"} />
        {/each}
      </colgroup>
      <tbody>
        {#each steps.slice(0, first - 1) as step, i}
          <tr><td colspan={columns.length + 1}><b>{i+1}</b> {step}</td></tr>
        {/each}
        {#each sorted as row, i}
          <tr>
            <th scope="row" colspan={row.start - first + 1}>{row.text}</th>
            {#if i === 0}
              {#each columns as col}
                <td rowspan={col.count}><b>{col.number}</b>{col.text}</td>
              {/each}
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{:else}
  <p>Ordne die Zutaten den Schritten zu, um den Ablaufplan zu sehen.</p>
{/if}
{#if pending.length}
  <h3>Noch nicht zugeordnet</h3>
  <ul>{#each pending as row}<li>{row.text}</li>{/each}</ul>
  <button class="primary" onclick={onassign}>Zutaten zuordnen</button>
{/if}

<style>
  p { font-size: .9rem; }
  .scroll { overflow-x: auto; margin-bottom: 1rem; }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: .9rem;
    hyphens: auto;
  }
  td, th { padding: .45rem .5rem; border: 1px solid var(--quiet); }
  th { font-weight: 500; text-align: left; }
  td { text-align: center; background: var(--surface); }
  b { color: var(--accent); }
  td[rowspan] b { display: block; margin-bottom: .35rem; }
</style>
