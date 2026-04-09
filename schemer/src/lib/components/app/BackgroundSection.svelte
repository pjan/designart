<script lang="ts">
  import SidebarCard from '../primitives/SidebarCard.svelte';
  import ControlGroup from '../primitives/ControlGroup.svelte';
  import CardDivider from '../primitives/CardDivider.svelte';
  import ColorSelector from '../primitives/ColorSelector.svelte';
  import ColorInput from '../primitives/ColorInput.svelte';
  import DropdownSelect from '../primitives/DropdownSelect.svelte';
  import { parseColorToHex } from '$color/convert.js';
  import { registerPicker } from '../../picker-registry.svelte.js';
  import { store } from '../../store.svelte.js';
  import { ICON_PICKER } from '../../icons.js';
  import type { GrayMode, PaletteMode } from '../../types.js';

  const grayOptions: Array<{ value: GrayMode; label: string }> = [
    { value: 'tinted', label: 'Tinted' },
    { value: 'neutral', label: 'Neutral' },
  ];

  const paletteOptions: Array<{ value: PaletteMode; label: string }> = [
    { value: 'neutral', label: 'Neutral' },
    { value: 'tinted', label: 'Tinted' },
  ];

  let lightPicker = $state<ColorInput | null>(null);
  let darkPicker = $state<ColorInput | null>(null);
  let lightBtnEl = $state<HTMLButtonElement | null>(null);
  let darkBtnEl = $state<HTMLButtonElement | null>(null);

  const lightReg = registerPicker(() => lightPicker?.close());
  const darkReg = registerPicker(() => darkPicker?.close());

  function handleLightChange(hex: string) {
    store.bgLight = hex;
    store.chromaOverrides = null;
  }

  function handleDarkChange(hex: string) {
    store.bgDark = hex;
    store.chromaOverrides = null;
  }

  function openLightPicker() {
    lightReg.open();
    lightPicker!.open(lightBtnEl!);
  }

  function openDarkPicker() {
    darkReg.open();
    darkPicker!.open(darkBtnEl!);
  }
</script>

<ColorInput
  bind:this={lightPicker}
  hex={store.bgLight}
  format="oklch"
  onchange={handleLightChange}
  onclose={() => lightReg.close()}
/>

<ColorInput
  bind:this={darkPicker}
  hex={store.bgDark}
  format="oklch"
  onchange={handleDarkChange}
  onclose={() => darkReg.close()}
/>

<SidebarCard>
  <ControlGroup label="Light Background (level 0)">
    <ColorSelector hex={store.bgLight} parse={parseColorToHex} onchange={handleLightChange}>
      {#snippet trailing()}
        <button
          class="picker-button"
          title="Open color picker"
          bind:this={lightBtnEl}
          onclick={openLightPicker}
        >
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html ICON_PICKER}
        </button>
      {/snippet}
    </ColorSelector>
  </ControlGroup>
  <ControlGroup label="Dark Background (level 1000)">
    <ColorSelector hex={store.bgDark} parse={parseColorToHex} onchange={handleDarkChange}>
      {#snippet trailing()}
        <button
          class="picker-button"
          title="Open color picker"
          bind:this={darkBtnEl}
          onclick={openDarkPicker}
        >
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html ICON_PICKER}
        </button>
      {/snippet}
    </ColorSelector>
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Gray tint">
    <DropdownSelect
      value={store.grayMode}
      options={grayOptions}
      onchange={(v) => {
        store.grayMode = v;
      }}
    />
  </ControlGroup>
  <ControlGroup label="Palette tint">
    <DropdownSelect
      value={store.paletteMode}
      options={paletteOptions}
      onchange={(v) => {
        store.paletteMode = v;
      }}
    />
  </ControlGroup>
</SidebarCard>

<style>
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
