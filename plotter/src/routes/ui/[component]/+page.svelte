<script lang="ts">
  import { onMount } from 'svelte';
  import { components } from '../_registry.js';

  // Demo components — one import per primitive
  import ButtonDemo from '../_demos/Button.svelte';
  import RangeSliderDemo from '../_demos/RangeSlider.svelte';
  import DropdownSelectDemo from '../_demos/DropdownSelect.svelte';
  import ToggleButtonDemo from '../_demos/ToggleButton.svelte';
  import CollapsibleSectionDemo from '../_demos/CollapsibleSection.svelte';
  import NumberInputDemo from '../_demos/NumberInput.svelte';
  import ColorSelectorDemo from '../_demos/ColorSelector.svelte';

  const demoMap: Record<string, unknown> = {
    button: ButtonDemo,
    'range-slider': RangeSliderDemo,
    'dropdown-select': DropdownSelectDemo,
    'toggle-button': ToggleButtonDemo,
    'collapsible-section': CollapsibleSectionDemo,
    'number-input': NumberInputDemo,
    'color-selector': ColorSelectorDemo,
  };

  let { data } = $props();

  const entry = $derived(components.find((c) => c.slug === data.component));
  const DemoComponent = $derived(demoMap[data.component]);

  let panelEl = $state<HTMLElement | undefined>();
  let panelWidth = $state(300);

  onMount(() => {
    if (!panelEl) return;
    const observer = new ResizeObserver((entries) => {
      const e = entries[0];
      if (e) panelWidth = Math.round(e.contentRect.width);
    });
    observer.observe(panelEl);
    return () => observer.disconnect();
  });
</script>

{#if entry && DemoComponent}
  <div class="component-page">
    <header class="component-header">
      <h1 class="component-title">{entry.label}</h1>
    </header>

    <div class="demo-panel" bind:this={panelEl}>
      <div class="panel-header">
        <span class="panel-label">Preview</span>
        <span class="panel-width">{panelWidth}px</span>
      </div>
      <div class="panel-content">
        <svelte:component this={DemoComponent} />
      </div>
    </div>
  </div>
{:else}
  <div class="not-found">
    <p>No component matched <code>{data.component}</code>.</p>
  </div>
{/if}

<style>
  .component-page {
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-height: 100%;
  }

  .component-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .component-title {
    font-size: 22px;
    font-weight: 700;
    color: var(--text);
    font-family: var(--font-sans);
    letter-spacing: -0.02em;
  }

  /* Resizable demo panel — mirrors the sidebar at its natural width */
  .demo-panel {
    width: 300px;
    min-width: 180px;
    max-width: 520px;
    resize: horizontal;
    overflow: auto;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    flex-shrink: 0;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px 8px;
    border-bottom: 1px solid var(--border-light);
    position: sticky;
    top: 0;
    background: var(--bg);
    z-index: 1;
  }

  .panel-label {
    font-size: 11px;
    font-weight: 500;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .panel-width {
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--accent);
  }

  .panel-content {
    padding: 16px 14px;
    display: flex;
    flex-direction: column;
  }

  .not-found {
    padding: 32px;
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
