<script lang="ts">
  /**
   * 9 vertical range sliders for per-level chroma control.
   * Only rendered when chromaMode is 'even'.
   */

  import RangeSlider from '../primitives/RangeSlider.svelte';
  import { store } from '../../store.svelte.js';
  import type { GeneratedCell, Stop } from '../../types.js';

  let {
    chromaCaps,
    chromaValues,
    stops,
    firstHueColors,
  }: {
    chromaCaps: number[];
    chromaValues: number[];
    stops: Stop[];
    firstHueColors?: GeneratedCell[];
  } = $props();

  // Local display values — update live during drag, commit on change.
  let displayValues = $state<number[]>([]);
  let dragging = $state(false);

  // Sync from prop only when not dragging (avoids clobbering live drag values).
  $effect(() => {
    if (!dragging) displayValues = chromaValues.map((v) => v);
  });

  function handleInput(idx: number, val: number) {
    dragging = true;
    displayValues[idx] = val;
  }

  function handleChange(idx: number, val: number) {
    dragging = false;
    if (!store.chromaOverrides) {
      store.chromaOverrides = [...chromaValues];
    }
    store.chromaOverrides[idx] = val;
  }
</script>

<div class="chroma-equalizer">
  <div class="values">
    {#each displayValues as val, i (i)}
      <span>{(val * 100).toFixed(1)}</span>
    {/each}
  </div>
  <div class="sliders">
    {#each chromaCaps as cap, i (i)}
      <div class="channel-slot">
        <RangeSlider
          value={displayValues[i]}
          min={0}
          max={cap}
          step={0.001}
          orientation="vertical"
          oninput={(v) => handleInput(i, v)}
          onchange={(v) => handleChange(i, v)}
        />
      </div>
    {/each}
  </div>
  <div class="labels">
    {#each stops as stop (stop.index)}
      <span>{stop.label}</span>
    {/each}
  </div>
  {#if firstHueColors}
    <div class="color-swatches">
      {#each firstHueColors as color (color.index)}
        <span style="background-color: {color.hex}"></span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .chroma-equalizer {
    background: var(--background-offset);
    border: 1px solid var(--gray-100);
    border-radius: var(--radius);
    padding: 12px 8px 8px;
  }

  .values {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .values span,
  .labels span {
    flex: 1;
    text-align: center;
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--text-muted);
  }

  .sliders {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 140px;
    margin-bottom: 4px;
  }

  .channel-slot {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    height: 100%;
    position: relative;
  }

  .labels {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .color-swatches {
    display: flex;
    gap: 1px;
    border-radius: 3px;
    overflow: hidden;
  }

  .color-swatches span {
    flex: 1;
    height: 8px;
  }
</style>
