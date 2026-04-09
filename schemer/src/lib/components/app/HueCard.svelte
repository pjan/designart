<script lang="ts">
  /**
   * Per-hue card: name, mode select (hue/key), and the appropriate controller.
   */

  import SidebarCard from '../primitives/SidebarCard.svelte';
  import SidebarCardHeader from '../primitives/SidebarCardHeader.svelte';
  import CompoundSelector from '../primitives/CompoundSelector.svelte';
  import RangeSlider from '../primitives/RangeSlider.svelte';
  import ColorSelector from '../primitives/ColorSelector.svelte';
  import ColorInput from '../primitives/ColorInput.svelte';
  import { parseColorToHex } from '$color/convert.js';
  import { applyKeyColor, clearRowOverrides, hueNameFromAngle } from '$state/overrides.js';
  import { registerPicker } from '../../picker-registry.svelte.js';
  import { store } from '../../store.svelte.js';
  import { ICON_PICKER } from '../../icons.js';
  import type { Hue } from '../../types.js';

  let { hue, idx, onremove }: { hue: Hue; idx: number; onremove: () => void } = $props();

  const modes: Array<{ value: 'hue' | 'key'; label: string }> = [
    { value: 'hue', label: 'hue' },
    { value: 'key', label: 'key' },
  ];

  let mode = $derived<'hue' | 'key'>(hue.keyColor ? 'key' : 'hue');
  let midColor = $derived(store.palette?.rows[idx + 1]?.colors[4]);

  let picker = $state<ColorInput | null>(null);
  let pickerBtnEl = $state<HTMLButtonElement | null>(null);
  const pickerReg = registerPicker(() => picker?.close());

  function handleModeChange(newMode: 'hue' | 'key') {
    mode = newMode;
    if (newMode === 'hue') {
      clearRowOverrides(store, idx + 1);
      hue.keyColor = null;
    }
  }

  function handleAngleChange(val: number) {
    const newH = Math.round(val);
    // Auto-update name if user hasn't manually edited it
    if (!hue.nameOverridden) {
      hue.name = hueNameFromAngle(newH);
    }
    hue.H = newH;
    store.chromaOverrides = null;
  }

  function handleKeyColorChange(hex: string) {
    applyKeyColor(store, idx, hex, () => {});
  }

  function openPicker() {
    pickerReg.open();
    picker!.open(pickerBtnEl!);
  }
</script>

<ColorInput
  bind:this={picker}
  hex={hue.keyColor ?? midColor?.hex ?? '#808080'}
  format="oklch"
  onchange={handleKeyColorChange}
  onclose={() => pickerReg.close()}
/>

<SidebarCard>
  <SidebarCardHeader
    color={midColor?.hex}
    name={hue.name}
    {onremove}
    onnamechange={() => {
      hue.nameOverridden = true;
    }}
  />
  <CompoundSelector {mode} {modes} onmodechange={handleModeChange}>
    {#snippet content()}
      {#if mode === 'hue'}
        <div class="hue-swatch" style="background: {midColor?.hex ?? 'var(--gray-400)'}"></div>
        <div class="slider-wrapper">
          <RangeSlider value={hue.H ?? 0} min={0} max={360} step={1} onchange={handleAngleChange} />
        </div>
      {:else}
        <ColorSelector
          hex={hue.keyColor ?? midColor?.hex ?? ''}
          parse={parseColorToHex}
          onchange={handleKeyColorChange}
          placeholder="Pick a color…"
          inline
        >
          {#snippet trailing()}
            <button
              class="picker-button"
              title="Open color picker"
              bind:this={pickerBtnEl}
              onclick={openPicker}
            >
              <!-- eslint-disable-next-line svelte/no-at-html-tags -->
              {@html ICON_PICKER}
            </button>
          {/snippet}
        </ColorSelector>
      {/if}
    {/snippet}
  </CompoundSelector>
</SidebarCard>

<style>
  .hue-swatch {
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-right: 1px solid var(--border-control);
  }

  .slider-wrapper {
    flex: 1;
    display: flex;
    align-items: center;
    margin: 0 8px;
  }

  .picker-button {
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

  .picker-button:hover {
    background: var(--bg-hover);
    color: var(--text);
  }
</style>
