<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';
</script>

<DemoSection
  title="Default"
  description="Standard button. Width is determined by its content."
  usage={'<Button onclick={handler}>Label</Button>'}
>
  <ControlGroup label="Primary action">
    <Button onclick={() => {}}>Click me</Button>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Full width"
  description={'variant="full" stretches the button to fill its container. Use for primary actions in a sidebar panel.'}
  usage={'<Button variant="full" onclick={handler}>Label</Button>'}
>
  <ControlGroup label="Generate">
    <Button variant="full" onclick={() => {}}>Generate artwork</Button>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="The disabled prop prevents interaction and reduces opacity."
  usage={'<Button disabled>Label</Button>'}
>
  <ControlGroup label="Primary action">
    <Button disabled>Disabled</Button>
  </ControlGroup>
</DemoSection>
