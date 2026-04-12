<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';
</script>

<SidebarCard>
  <ControlGroup label="Default">
    <Button onclick={() => {}}>Click me</Button>
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Full width">
    <Button variant="full" onclick={() => {}}>Full width button</Button>
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Disabled">
    <Button disabled>Disabled</Button>
  </ControlGroup>
</SidebarCard>
