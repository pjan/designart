<script lang="ts">
  /**
   * Two clickable color strips:
   * - Left: all levels of the selected hue
   * - Right: all chromatic hues at the selected level
   */

  import type { GeneratedPalette } from '../../types.js';

  let {
    palette,
    selectedHue,
    selectedLevel,
    onselect = null as ((hueIdx: number, levelIdx: number) => void) | null,
  }: {
    palette: GeneratedPalette;
    selectedHue: number;
    selectedLevel: number;
    onselect?: ((hueIdx: number, levelIdx: number) => void) | null;
  } = $props();

  let row = $derived(palette.rows[selectedHue]!);
  let chromaRows = $derived(palette.rows.filter((r) => r.hue !== null));
  let chromaRowIndices = $derived(
    palette.rows.map((r, i) => (r.hue !== null ? i : -1)).filter((i) => i >= 0),
  );
</script>

<div class="color-strips">
  <!-- Left: all levels of selected hue -->
  <div class="strip-column">
    <h4>{row.name}</h4>
    <div class="strip">
      {#each row.colors as color, i (i)}
        <div
          class="swatch"
          role="button"
          tabindex="0"
          class:is-selected={i === selectedLevel}
          style="background-color: {color.hex}"
          onclick={() => onselect?.(selectedHue, i)}
          onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onselect?.(selectedHue, i)}
        ></div>
      {/each}
    </div>
  </div>

  <!-- Right: all chromatic hues at selected level -->
  <div class="strip-column">
    <h4>{row.colors[selectedLevel]!.label}</h4>
    <div class="strip">
      {#each chromaRows as cr, i (chromaRowIndices[i]!)}
        <div
          class="swatch"
          role="button"
          tabindex="0"
          class:is-selected={cr.hue === row.hue}
          style="background-color: {cr.colors[selectedLevel]!.hex}"
          onclick={() => onselect?.(chromaRowIndices[i]!, selectedLevel)}
          onkeydown={(e) =>
            (e.key === 'Enter' || e.key === ' ') && onselect?.(chromaRowIndices[i]!, selectedLevel)}
        ></div>
      {/each}
    </div>
  </div>
</div>

<style>
  .color-strips {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-bottom: 16px;
  }

  .strip-column h4 {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 6px;
  }

  .strip {
    display: flex;
    gap: 0;
    border-radius: 4px;
    overflow: hidden;
  }

  .swatch {
    flex: 1;
    height: 28px;
    position: relative;
    cursor: pointer;
  }

  .swatch:hover {
    opacity: 0.85;
  }

  .swatch.is-selected::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid white;
    pointer-events: none;
  }
</style>
