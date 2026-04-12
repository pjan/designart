<script lang="ts">
  import RangeSlider from '$lib/components/primitives/RangeSlider.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';

  let stepLength = $state(8);
  let maxWidth = $state(100);
  let spawnAttempts = $state(5000);
</script>

<SidebarCard>
  <ControlGroup label="Step length — {stepLength}">
    <RangeSlider bind:value={stepLength} min={1} max={20} step={1} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Max width — {maxWidth}">
    <RangeSlider bind:value={maxWidth} min={5} max={200} step={1} />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Spawn attempts — {spawnAttempts}">
    <RangeSlider bind:value={spawnAttempts} min={100} max={10000} step={100} />
  </ControlGroup>
</SidebarCard>
