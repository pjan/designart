<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';
</script>

{#snippet plusIcon()}
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
  </svg>
{/snippet}

{#snippet arrowIcon()}
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{/snippet}

{#snippet refreshIcon()}
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M12.7 6.2A5 5 0 1 0 13 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    <path d="M12.8 2.8v3.6H9.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{/snippet}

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
  description='variant="full" stretches the button to fill its container. Use for primary actions in a sidebar panel.'
  usage={'<Button variant="full" onclick={handler}>Label</Button>'}
>
  <ControlGroup label="Generate">
    <Button variant="full" onclick={() => {}}>Generate artwork</Button>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Leading icon"
  description="Pass an icon snippet to render a decorative SVG before the label. Icons inherit the button text color."
  usage={`{#snippet plusIcon()}
  <svg viewBox="0 0 16 16" aria-hidden="true">...</svg>
{/snippet}

<Button icon={plusIcon} onclick={handler}>Add layer</Button>`}
>
  <ControlGroup label="Create">
    <Button icon={plusIcon} onclick={() => {}}>Add layer</Button>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Trailing icon"
  description='Set iconPosition="after" when the icon clarifies forward motion or an external action.'
  usage={`<Button icon={arrowIcon} iconPosition="after" onclick={handler}>
  Continue
</Button>`}
>
  <ControlGroup label="Next step">
    <Button icon={arrowIcon} iconPosition="after" onclick={() => {}}>Continue</Button>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Icon only"
  description="Icon-only buttons use the same 3rem control height. Provide aria-label so the button has an accessible name."
  usage={'<Button icon={refreshIcon} aria-label="Refresh preview" onclick={handler} />'}
>
  <ControlGroup label="Preview">
    <Button icon={refreshIcon} aria-label="Refresh preview" onclick={() => {}} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="The disabled prop prevents interaction and reduces opacity."
  usage="<Button disabled>Label</Button>"
>
  <ControlGroup label="Primary action">
    <Button disabled>Disabled</Button>
  </ControlGroup>
</DemoSection>
