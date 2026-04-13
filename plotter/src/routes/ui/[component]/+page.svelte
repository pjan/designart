<script lang="ts">
  import { components } from '../_registry.js';
  import PropsTable from '../_PropsTable.svelte';

  // Demo components — one import per primitive
  import ButtonGroupDemo from '../_demos/ButtonGroup.svelte';
  import ButtonDemo from '../_demos/Button.svelte';
  import SliderDemo from '../_demos/Slider.svelte';
  import SelectDemo from '../_demos/Select.svelte';
  import ToggleSwitchDemo from '../_demos/ToggleSwitch.svelte';
  import ToggleButtonDemo from '../_demos/ToggleButton.svelte';
  import ChipGroupDemo from '../_demos/ChipGroup.svelte';
  import SegmentedControlDemo from '../_demos/SegmentedControl.svelte';
  import CollapsibleSectionDemo from '../_demos/CollapsibleSection.svelte';
  import TagsInputDemo from '../_demos/TagsInput.svelte';
  import PinInputDemo from '../_demos/PinInput.svelte';
  import PasswordInputDemo from '../_demos/PasswordInput.svelte';
  import NumberInputDemo from '../_demos/NumberInput.svelte';
  import ColorSelectorDemo from '../_demos/ColorSelector.svelte';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const demoMap: Record<string, any> = {
    'button-group': ButtonGroupDemo,
    button: ButtonDemo,
    slider: SliderDemo,
    select: SelectDemo,
    'toggle-switch': ToggleSwitchDemo,
    'toggle-button': ToggleButtonDemo,
    'chip-group': ChipGroupDemo,
    'segmented-control': SegmentedControlDemo,
    'collapsible-section': CollapsibleSectionDemo,
    'tags-input': TagsInputDemo,
    'pin-input': PinInputDemo,
    'password-input': PasswordInputDemo,
    'number-input': NumberInputDemo,
    'color-selector': ColorSelectorDemo,
  };

  let { data } = $props();

  const entry = $derived(components.find((c) => c.slug === data.component));
  const DemoComponent = $derived(demoMap[data.component]);
</script>

{#if entry && DemoComponent}
  <div class="component-page">
    <header class="component-header">
      <h1 class="component-title">{entry.label}</h1>
      <p class="component-desc">{entry.description}</p>
    </header>

    <div class="component-demos">
      <!-- Svelte 5: dynamic components are native — no svelte:component needed -->
      <DemoComponent />
    </div>

    {#if entry.props.length > 0}
      <div class="component-props">
        <h2 class="props-heading">Props</h2>
        <PropsTable props={entry.props} />
      </div>
    {/if}
  </div>
{:else}
  <div class="not-found">
    <p>No component matched <code>{data.component}</code>.</p>
  </div>
{/if}

<style>
  .component-page {
    padding: 40px 48px;
    display: flex;
    flex-direction: column;
    gap: 48px;
    min-height: 100%;
  }

  .component-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .component-title {
    font-size: 26px;
    font-weight: 700;
    color: var(--text);
    font-family: var(--font-sans);
    letter-spacing: -0.03em;
    margin: 0;
  }

  .component-desc {
    font-size: 13px;
    color: var(--text-muted);
    line-height: 1.6;
    max-width: 480px;
    margin: 0;
  }

  /* DemoSection instances are direct flex children — gap applies between them */
  .component-demos {
    display: flex;
    flex-direction: column;
    gap: 40px;
  }

  .component-props {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-bottom: 48px;
  }

  .props-heading {
    font-size: 13px;
    font-weight: 600;
    font-family: var(--font-sans);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    margin: 0;
  }

  .not-found {
    padding: 40px 48px;
    font-size: 13px;
    color: var(--text-muted);
  }

  .not-found code {
    font-family: var(--font-mono);
    font-size: 11px;
    background: var(--bg-neutral);
    padding: 1px 4px;
    border-radius: 3px;
  }
</style>
