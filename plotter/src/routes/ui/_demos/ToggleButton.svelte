<script lang="ts">
  import ToggleButton from '$lib/components/primitives/ToggleButton.svelte';
  import DropdownSelect from '$lib/components/primitives/DropdownSelect.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let visionActive = $state(false);
  let visionType = $state('protanopia');

  const visionTypes = [
    { value: 'protanopia', label: 'Protanopia' },
    { value: 'deuteranopia', label: 'Deuteranopia' },
    { value: 'tritanopia', label: 'Tritanopia' },
  ];
</script>

<DemoSection
  title="Default"
  description="Clicking the button toggles active. With no children, it acts as a simple on/off control."
  usage={'<ToggleButton label="Vision" bind:active={active} />'}
>
  <ControlGroup label="Vision simulation">
    <ToggleButton label="Vision" active={false} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="With embedded controls"
  description="When active, the panel expands to reveal the children slot. An Off button at the right collapses it again. Combine with a compact DropdownSelect to build parameter toggles."
  usage={`<ToggleButton label="Vision" bind:active={active}>
  <DropdownSelect bind:value={type} {options} variant="compact" />
</ToggleButton>`}
>
  <ControlGroup label="Vision simulation">
    <ToggleButton label="Vision" bind:active={visionActive}>
      <DropdownSelect bind:value={visionType} options={visionTypes} variant="compact" />
    </ToggleButton>
  </ControlGroup>
</DemoSection>
