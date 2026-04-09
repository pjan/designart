<script lang="ts">
  import SidebarCard from '../primitives/SidebarCard.svelte';
  import ControlGroup from '../primitives/ControlGroup.svelte';
  import DropdownSelect from '../primitives/DropdownSelect.svelte';
  import { store } from '../../store.svelte.js';
  import type { SpacingMode } from '../../types.js';

  const spacingOptions: Array<{ value: SpacingMode; label: string }> = [
    { value: 'linear', label: 'Linear' },
    { value: 'anchored', label: 'Background anchored' },
  ];

  function handleChange(val: SpacingMode) {
    store.spacingMode = val;
    store.chromaOverrides = null;
  }
</script>

<SidebarCard>
  <ControlGroup label="Contrast distribution">
    <DropdownSelect value={store.spacingMode} options={spacingOptions} onchange={handleChange} />
  </ControlGroup>
</SidebarCard>
