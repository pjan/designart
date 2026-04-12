<script lang="ts">
  import ToggleButton from '$lib/components/primitives/ToggleButton.svelte';
  import DropdownSelect from '$lib/components/primitives/DropdownSelect.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';

  let visionActive = $state(false);
  let visionType = $state('protanopia');

  const visionTypes = [
    { value: 'protanopia', label: 'Protanopia' },
    { value: 'deuteranopia', label: 'Deuteranopia' },
    { value: 'tritanopia', label: 'Tritanopia' },
  ];
</script>

<SidebarCard>
  <ControlGroup label="Inactive">
    <ToggleButton label="Vision" active={false} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Active with inline compact select">
    <ToggleButton label="Vision" bind:active={visionActive}>
      <DropdownSelect bind:value={visionType} options={visionTypes} variant="compact" />
    </ToggleButton>
  </ControlGroup>
</SidebarCard>
