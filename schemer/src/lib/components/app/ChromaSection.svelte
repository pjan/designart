<script lang="ts">
  import SidebarCard from '../primitives/SidebarCard.svelte';
  import ControlGroup from '../primitives/ControlGroup.svelte';
  import DropdownSelect from '../primitives/DropdownSelect.svelte';
  import ChromaEqualizer from './ChromaEqualizer.svelte';
  import { findOverridesExceedingCaps } from '../../chroma-mode-logic.js';
  import { store } from '../../store.svelte.js';
  import type { ChromaMode } from '../../types.js';

  const chromaOptions: Array<{ value: ChromaMode; label: string }> = [
    { value: 'even', label: 'Even Chroma' },
    { value: 'max', label: 'Max Chroma' },
  ];

  function handleModeChange(val: ChromaMode) {
    if (val === 'even' && store.colorOverrides && store.palette) {
      const exceeding = findOverridesExceedingCaps(store.colorOverrides, store.palette.chromaCaps);
      if (exceeding.length > 0) {
        const n = exceeding.length;
        const msg = `Switching to Even Chroma will clear ${n} cell override${n > 1 ? 's' : ''} whose chroma exceeds the system cap. Continue?`;
        if (!window.confirm(msg)) return;
        const overrides = store.colorOverrides;
        exceeding.forEach((key) => delete overrides[key]);
        if (Object.keys(overrides).length === 0) store.colorOverrides = null;
      }
    }
    store.chromaMode = val;
    store.chromaOverrides = null;
  }
</script>

<SidebarCard>
  <ControlGroup label="Chroma Limit">
    <DropdownSelect value={store.chromaMode} options={chromaOptions} onchange={handleModeChange} />
  </ControlGroup>
  {#if store.chromaMode === 'even' && store.palette}
    <ChromaEqualizer
      chromaCaps={store.palette.chromaCaps}
      chromaValues={store.palette.chromaValues}
      stops={store.palette.stops}
      firstHueColors={store.palette.rows.find((r) => !r.isGray)?.colors}
    />
  {/if}
</SidebarCard>
