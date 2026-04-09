<script lang="ts">
  /**
   * Compact palette grid: rows = hues, columns = levels.
   * Square swatches, selected cell has white inner border,
   * optional contrast overlay shows APCA values per cell.
   */

  import { computeOverlayData } from '$ui/contrast-overlay.js';
  import { store } from '../../store.svelte.js';
  import { viewState } from '../../view-state.svelte.js';

  let overlayData = $derived(
    computeOverlayData(
      store.palette,
      viewState.selectedHue,
      viewState.selectedLevel,
      viewState.contrastOverlay,
    ),
  );

  function selectCell(hueIdx: number, lvl: number) {
    viewState.selectedHue = hueIdx;
    viewState.selectedLevel = lvl;
  }
</script>

{#if store.palette}
  {@const { rows, stops } = store.palette}
  <div
    class="palette-grid"
    style="grid-template-columns: auto repeat({stops.length}, 48px)"
    role="grid"
  >
    <div class="corner"></div>
    {#each stops as stop (stop.index)}
      <div class="column-header" role="columnheader">{stop.label}</div>
    {/each}

    {#each rows as row, hueIdx (hueIdx)}
      <div class="row-label" role="rowheader">{row.name}</div>
      {#each row.colors as color, lvl (lvl)}
        {@const selected = viewState.selectedHue === hueIdx && viewState.selectedLevel === lvl}
        {@const hasOverride = !!store.colorOverrides?.[`${hueIdx},${lvl}`]}
        {@const overlay = overlayData?.[hueIdx]?.[lvl]}
        <button
          class="cell"
          class:is-selected={selected}
          class:is-override={hasOverride}
          style="background-color: {color.hex}"
          onclick={() => selectCell(hueIdx, lvl)}
          role="gridcell"
          aria-label="{row.name} {stops[lvl]!.label}"
        >
          {#if overlay}
            <span class="overlay" style="color: {overlay.color}">{overlay.text}</span>
          {/if}
        </button>
      {/each}
    {/each}
  </div>
{/if}

<style>
  .palette-grid {
    display: grid;
  }

  .column-header {
    background: var(--bg-surface);
    padding: 4px 2px;
    font-size: 9px;
    font-weight: 600;
    font-family: var(--font-mono);
    color: var(--text-subtle);
    text-align: center;
    white-space: nowrap;
  }

  .corner {
    background: var(--bg-surface);
  }

  .row-label {
    background: var(--bg-surface);
    padding: 0 8px;
    display: flex;
    align-items: center;
    font-size: 10px;
    font-weight: 500;
    white-space: nowrap;
    color: var(--text-muted);
  }

  .cell {
    width: 48px;
    height: 48px;
    cursor: pointer;
    position: relative;
    border: none;
    padding: 0;
    font: inherit;
  }

  .cell:hover {
    opacity: 0.85;
  }

  .cell.is-selected::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid white;
    pointer-events: none;
  }

  .cell.is-override::before {
    content: '';
    position: absolute;
    top: 4px;
    right: 4px;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.85);
    pointer-events: none;
    z-index: 1;
  }

  .overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    pointer-events: none;
  }
</style>
