<script lang="ts">
  import { components } from '../_registry.js';
  import PropsTable from '../_PropsTable.svelte';

  // Demo components — one import per primitive
  import ButtonGroupDemo from '../_demos/ButtonGroup.svelte';
  import ButtonDemo from '../_demos/Button.svelte';
  import FieldDemo from '../_demos/Field.svelte';
  import FieldGroupDemo from '../_demos/FieldGroup.svelte';
  import ShuffleFieldDemo from '../_demos/ShuffleField.svelte';
  import InputDemo from '../_demos/Input.svelte';
  import SliderDemo from '../_demos/Slider.svelte';
  import SelectDemo from '../_demos/Select.svelte';
  import SelectorControlDemo from '../_demos/SelectorControl.svelte';
  import ToggleSwitchDemo from '../_demos/ToggleSwitch.svelte';
  import ToggleButtonDemo from '../_demos/ToggleButton.svelte';
  import ChipSelectorControlDemo from '../_demos/ChipSelectorControl.svelte';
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
    field: FieldDemo,
    'field-group': FieldGroupDemo,
    'shuffle-field': ShuffleFieldDemo,
    input: InputDemo,
    slider: SliderDemo,
    select: SelectDemo,
    'selector-control': SelectorControlDemo,
    'toggle-switch': ToggleSwitchDemo,
    'toggle-button': ToggleButtonDemo,
    'chip-selector-control': ChipSelectorControlDemo,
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
    padding: 4rem 4.8rem;
    display: flex;
    flex-direction: column;
    gap: 4.8rem;
    min-height: 100%;
  }

  .component-header {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }

  .component-title {
    font-size: 2.6rem;
    font-weight: 700;
    color: var(--text);
    font-family: var(--font-sans);
    letter-spacing: -0.03em;
    margin: 0;
  }

  .component-desc {
    font-size: 1.3rem;
    color: var(--text-muted);
    line-height: 1.6;
    max-width: 48rem;
    margin: 0;
  }

  /* DemoSection instances are direct flex children — gap applies between them */
  .component-demos {
    display: flex;
    flex-direction: column;
    gap: 4rem;
  }

  .component-props {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
    padding-bottom: 4.8rem;
  }

  .props-heading {
    font-size: 1.3rem;
    font-weight: 600;
    font-family: var(--font-sans);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    margin: 0;
  }

  .not-found {
    padding: 4rem 4.8rem;
    font-size: 1.3rem;
    color: var(--text-muted);
  }

  .not-found code {
    font-family: var(--font-mono);
    font-size: 1.1rem;
    background: var(--bg-neutral);
    padding: 0.1rem 0.4rem;
    border-radius: 0.3rem;
  }
</style>
