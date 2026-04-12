<script lang="ts">
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';

  let numBasic = $state(50);
  let numConstrained = $state(5);
  let numDecimal = $state(1.0);
</script>

<SidebarCard>
  <ControlGroup label="Default — {numBasic}">
    <NumberInput bind:value={numBasic} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Min 0 · Max 10 · Step 1 — {numConstrained}">
    <NumberInput bind:value={numConstrained} min={0} max={10} step={1} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Step 0.01 — {numDecimal}">
    <NumberInput bind:value={numDecimal} min={0} max={5} step={0.01} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Disabled">
    <NumberInput value={42} disabled />
  </ControlGroup>
</SidebarCard>
