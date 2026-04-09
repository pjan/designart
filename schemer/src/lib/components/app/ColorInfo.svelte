<script lang="ts">
  /**
   * Color info header: selected color name, L/C/H values, hex display,
   * override badge, clear button, and color picker button.
   */

  import ColorSelector from '../primitives/ColorSelector.svelte';
  import ColorInput from '../primitives/ColorInput.svelte';
  import { hexToSrgb, srgbToOklch } from '$color/oklch.js';
  import { registerPicker } from '../../picker-registry.svelte.js';
  import { ICON_PICKER } from '../../icons.js';
  import type { GeneratedPalette, ColorOverrides, OverrideKey } from '../../types.js';

  let {
    palette,
    selectedHue,
    selectedLevel,
    colorOverrides = null as ColorOverrides | null,
    onclearoverride = null as ((hueIdx: number, levelIdx: number) => void) | null,
    onoverrideupdate = null as
      | ((hueIdx: number, levelIdx: number, override: { H: number; C: number }) => void)
      | null,
  }: {
    palette: GeneratedPalette;
    selectedHue: number;
    selectedLevel: number;
    colorOverrides?: ColorOverrides | null;
    onclearoverride?: ((hueIdx: number, levelIdx: number) => void) | null;
    onoverrideupdate?:
      | ((hueIdx: number, levelIdx: number, override: { H: number; C: number }) => void)
      | null;
  } = $props();

  let row = $derived(palette.rows[selectedHue]!);
  let color = $derived(row.colors[selectedLevel]!);
  let overrideKey = $derived(`${selectedHue},${selectedLevel}` as OverrideKey);
  let hasOverride = $derived(!!colorOverrides?.[overrideKey]);
  let isChromatic = $derived(selectedHue > 0);

  let picker = $state<ColorInput | null>(null);
  let pickerBtnEl = $state<HTMLButtonElement | null>(null);
  const pickerReg = registerPicker(() => picker?.close());

  function handlePickerChange(hex: string) {
    const srgb = hexToSrgb(hex);
    const [, C, H] = srgbToOklch(srgb);
    onoverrideupdate?.(selectedHue, selectedLevel, { H: Math.round(H), C });
  }

  function handlePickerClose() {
    pickerReg.close();
  }

  function openPicker() {
    pickerReg.open();
    picker!.open(pickerBtnEl!);
  }

  function clearOverride() {
    onclearoverride?.(selectedHue, selectedLevel);
  }
</script>

{#if isChromatic}
  <ColorInput
    bind:this={picker}
    hex={color.hex}
    format="oklch"
    onchange={handlePickerChange}
    onclose={handlePickerClose}
  />
{/if}

<div class="color-info">
  <div class="header">
    <div>
      <div class="title">
        {row.name} - {color.label}
        {#if hasOverride}
          <span class="override-badge">Adjusted</span>
        {/if}
      </div>
      <div class="color-stats">
        L: {(color.L * 100).toFixed(1)} | C: {color.C.toFixed(4)} | H: {color.H.toFixed(1)}°
      </div>
    </div>
    <div class="hex-section">
      <ColorSelector hex={color.hex} readonly>
        {#snippet leading()}
          {#if hasOverride}
            <button
              class="clear-button action-button"
              onclick={clearOverride}
              title="Reset to generated">&times;</button
            >
          {/if}
        {/snippet}
        {#snippet trailing()}
          {#if isChromatic}
            <button
              class="hex-button action-button"
              bind:this={pickerBtnEl}
              onclick={openPicker}
              title="Open color picker"
            >
              <!-- eslint-disable-next-line svelte/no-at-html-tags -->
              {@html ICON_PICKER}
            </button>
          {/if}
        {/snippet}
      </ColorSelector>
    </div>
  </div>
</div>

<style>
  .color-info {
    margin-bottom: 0;
  }

  .header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
  }

  .hex-section {
    min-width: 180px;
  }

  .color-stats {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
  }

  .override-badge {
    font-size: 10px;
    font-weight: 500;
    color: var(--text-muted);
    background: var(--bg-neutral);
    border-radius: 4px;
    padding: 1px 6px;
    margin-left: 8px;
    vertical-align: middle;
  }

  .action-button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 28px;
    background: none;
    border: none;
    border-left: 1px solid var(--border-control);
    color: var(--text-subtle);
    cursor: pointer;
    flex-shrink: 0;
  }

  .action-button:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  .clear-button {
    font-size: 16px;
    line-height: 1;
    border-left: none;
    border-right: 1px solid var(--border-control);
  }
</style>
