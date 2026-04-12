<script lang="ts">
  import DropdownSelect from '$lib/components/primitives/DropdownSelect.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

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

<DemoSection
  title="Default"
  description={'Full-width select. Accepts an options array of {value, label} pairs and a bindable value.'}
  usage={'<DropdownSelect bind:value={v} {options} />'}
>
  <ControlGroup label="Render mode">
    <DropdownSelect bind:value={renderMode} options={renderModes} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Compact"
  description="Borderless inline variant. Intended for use inside ToggleButton or other compound controls — see Toggle Button for a live example."
  usage={'<DropdownSelect bind:value={v} {options} variant="compact" />'}
>
  <ControlGroup label="Field type">
    <div class="inline-row">
      <span class="inline-label">Type</span>
      <DropdownSelect bind:value={fieldType} options={fieldTypes} variant="compact" />
    </div>
  </ControlGroup>
</DemoSection>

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
