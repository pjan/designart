<script lang="ts">
  /**
   * Detail panel: color info header, color strips, and chart columns.
   */

  import ColorInfo from './ColorInfo.svelte';
  import ColorStrips from './ColorStrips.svelte';
  import ChartColumn from './ChartColumn.svelte';
  import { applyOverride } from '$state/overrides.js';
  import { store } from '../../store.svelte.js';
  import { viewState } from '../../view-state.svelte.js';

  function handleSelect(hueIdx: number, levelIdx: number) {
    viewState.selectedHue = hueIdx;
    viewState.selectedLevel = levelIdx;
  }

  function handleClearOverride(hueIdx: number, levelIdx: number) {
    applyOverride(store, hueIdx, levelIdx, null);
  }

  function handleOverrideUpdate(
    hueIdx: number,
    levelIdx: number,
    override: { H: number; C: number },
  ) {
    applyOverride(store, hueIdx, levelIdx, override);
  }
</script>

<div class="detail-panel">
  {#if store.palette}
    <ColorInfo
      palette={store.palette}
      selectedHue={viewState.selectedHue}
      selectedLevel={viewState.selectedLevel}
      colorOverrides={store.colorOverrides}
      onclearoverride={handleClearOverride}
      onoverrideupdate={handleOverrideUpdate}
    />
    <div class="panel-divider"></div>
    <ColorStrips
      palette={store.palette}
      selectedHue={viewState.selectedHue}
      selectedLevel={viewState.selectedLevel}
      onselect={handleSelect}
    />
    <div class="chart-columns">
      <ChartColumn
        palette={store.palette}
        hueIndex={viewState.selectedHue}
        levelIndex={viewState.selectedLevel}
        mode="hue"
        onDragCommit={handleOverrideUpdate}
      />
      <ChartColumn
        palette={store.palette}
        hueIndex={viewState.selectedHue}
        levelIndex={viewState.selectedLevel}
        mode="level"
        onDragCommit={handleOverrideUpdate}
      />
    </div>
  {/if}
</div>

<style>
  .detail-panel {
    flex: 1;
    min-width: 500px;
    overflow-y: auto;
    max-height: calc(100vh - 48px);
    padding: 16px 20px;
  }

  .panel-divider {
    height: 1px;
    background: var(--border-light);
    margin: 16px 0;
  }

  .chart-columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
</style>
