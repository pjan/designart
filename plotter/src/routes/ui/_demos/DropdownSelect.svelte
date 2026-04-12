<script lang="ts">
  import DropdownSelect from '$lib/components/primitives/DropdownSelect.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';

  let renderMode = $state('superBlocks');
  let fieldType = $state('perlin');

  const renderModes = [
    { value: 'superBlocks', label: 'Super Blocks' },
    { value: 'outline', label: 'Outline' },
    { value: 'softShapes', label: 'Soft Shapes' },
    { value: 'dots', label: 'Dots' },
  ];

  const fieldTypes = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
  ];
</script>

<SidebarCard>
  <ControlGroup label="Default — full width">
    <DropdownSelect bind:value={renderMode} options={renderModes} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Default — full width">
    <DropdownSelect bind:value={fieldType} options={fieldTypes} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Compact — borderless inline variant">
    <div class="inline-row">
      <span class="inline-label">Mode</span>
      <DropdownSelect bind:value={renderMode} options={renderModes} variant="compact" />
    </div>
  </ControlGroup>
</SidebarCard>

<style>
  .inline-row {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .inline-row :global(.dropdown-select.compact) {
    border: none;
  }

  .inline-label {
    padding: 6px 10px;
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--text-muted);
    white-space: nowrap;
  }
</style>
