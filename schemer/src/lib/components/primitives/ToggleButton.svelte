<script lang="ts">
  /**
   * Expand/collapse button that reveals additional controls when active.
   *
   * Inactive: [icon Label]
   * Active:   [icon Label | ...content... | Off]
   *
   * @component
   * @example
   * <ToggleButton label="Vision" icon={svgString} bind:active>
   *   <select>...</select>
   * </ToggleButton>
   */
  import type { Snippet } from 'svelte';

  let {
    label = '',
    icon = '',
    active = $bindable(false),
    children = null as Snippet | null,
  }: {
    label?: string;
    icon?: string;
    active?: boolean;
    children?: Snippet | null;
  } = $props();

  function toggle() {
    active = !active;
  }

  function deactivate() {
    active = false;
  }
</script>

<div class="toggle-control">
  <button class="button toggle-button" class:is-active={active} onclick={toggle}>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    {#if icon}{@html icon}{/if}
    {label}
  </button>
  {#if active}
    <div class="expanded-panel">
      <div class="slot-content">
        {@render children?.()}
      </div>
      <button class="button collapse-button" onclick={deactivate}>Off</button>
    </div>
  {/if}
</div>

<style>
  .toggle-control {
    display: flex;
    align-items: stretch;
    gap: 0;
  }

  /* Base button style (matches Button.svelte but scoped here) */
  .button {
    background: var(--bg);
    color: var(--text);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 5px 12px;
    font-family: var(--font-sans);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition:
      background 0.15s,
      border-color 0.15s;
  }

  .button:hover {
    background: var(--bg-hover);
    border-color: var(--text-subtle);
  }

  .toggle-button {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .toggle-button :global(svg) {
    color: var(--text-subtle);
  }

  .toggle-button.is-active {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
    border-right: none;
    background: var(--bg-hover);
  }

  .toggle-button.is-active :global(svg) {
    color: var(--accent);
  }

  .expanded-panel {
    display: flex;
    align-items: stretch;
    border: 1px solid var(--border);
    border-left: none;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }

  .slot-content {
    display: flex;
    align-items: stretch;
  }

  .collapse-button {
    border: none;
    border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  }

  /* Override compact select borders inside toggle — container provides outer border */
  .slot-content :global(.dropdown-select.compact) {
    border: none;
  }

  /* Label between controls (e.g., "of", "as" in contrast toggle) */
  .slot-content :global(.toggle-label) {
    padding: 5px 8px;
    font-size: 12px;
    font-weight: 500;
    color: var(--text-muted);
    display: flex;
    align-items: center;
  }
</style>
