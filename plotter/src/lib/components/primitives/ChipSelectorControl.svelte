<script lang="ts">
  /**
   * Binary selector rendered as one ChipGroup-style chip. Standalone it behaves
   * as a single chip; inside ChipSelectorControlGroup several independent chips
   * can be toggled on at the same time.
   *
   * @component
   * @example
   * <ChipSelectorControl bind:checked={showGrid} label="Grid" />
   */

  import { getContext, hasContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import {
    CHIP_SELECTOR_CONTROL_GROUP_CONTEXT,
    type ChipSelectorControlGroupContextValue,
  } from './chip-selector-control-context.ts';

  let {
    checked = $bindable(false),
    label = '',
    icon = '',
    badge = '',
    onchange = null as ((v: boolean) => void) | null,
    disabled = false,
    readonly = false,
    chipSize = 64,
    name = '',
    value = 'on',
    children = null as Snippet | null,
    ...rest
  }: {
    checked?: boolean;
    label?: string;
    /** Raw SVG string rendered as the chip icon. */
    icon?: string;
    /** Short badge text overlaid top-right. */
    badge?: string;
    onchange?: ((v: boolean) => void) | null;
    disabled?: boolean;
    readonly?: boolean;
    chipSize?: number;
    name?: string;
    value?: string;
    children?: Snippet | null;
    [key: string]: unknown;
  } = $props();

  const group = hasContext(CHIP_SELECTOR_CONTROL_GROUP_CONTEXT)
    ? getContext<ChipSelectorControlGroupContextValue>(CHIP_SELECTOR_CONTROL_GROUP_CONTEXT)
    : null;

  const isIconOnly = $derived(Boolean(icon) && !label && !children);
  const resolvedDisabled = $derived(disabled || group?.disabled || false);
  const resolvedReadonly = $derived(readonly || group?.readonly || false);

  function toggle() {
    if (resolvedDisabled || resolvedReadonly) return;
    checked = !checked;
    onchange?.(checked);
  }
</script>

{#if name}
  <input
    class="chip-selector-hidden-input"
    type="checkbox"
    {name}
    {value}
    {checked}
    tabindex="-1"
    aria-hidden="true"
  />
{/if}

<button
  class="chip-selector-control"
  class:is-selected={checked}
  class:has-icon={Boolean(icon)}
  class:is-icon-only={isIconOnly}
  class:is-readonly={resolvedReadonly}
  type="button"
  style:--csc-size="{chipSize / 10}rem"
  aria-pressed={checked}
  aria-disabled={resolvedDisabled || resolvedReadonly || undefined}
  disabled={resolvedDisabled || undefined}
  {...rest}
  onclick={toggle}
>
  {#if icon}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <span class="chip-selector-icon" aria-hidden="true">{@html icon}</span>
  {/if}
  {#if children}
    {@render children()}
  {:else if label}
    <span class="chip-selector-label">{label}</span>
  {/if}
  {#if badge}
    <span class="chip-selector-badge">{badge}</span>
  {/if}
</button>

<style>
  .chip-selector-hidden-input {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .chip-selector-control {
    position: relative;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.6rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--text-muted);
    cursor: pointer;
    outline: none;
    font-family: var(--font-sans);
    transition:
      border-color 0.1s,
      background 0.1s,
      color 0.1s;
  }

  .chip-selector-control:not(.has-icon):not(.is-icon-only) {
    height: 3rem;
    padding: 0 1rem;
  }

  .chip-selector-control.has-icon:not(.is-icon-only) {
    min-height: var(--csc-size);
    padding: 0.8rem 0.6rem;
  }

  .chip-selector-control.is-icon-only {
    width: var(--csc-size);
    aspect-ratio: 1;
  }

  .chip-selector-control:hover:not(:disabled):not(.is-selected):not(.is-readonly) {
    border-color: var(--text-subtle);
    background: var(--bg-hover);
    color: var(--text);
  }

  .chip-selector-control.is-selected {
    border-color: var(--accent);
    background: var(--blue-100);
    color: var(--accent);
  }

  .chip-selector-control:focus-visible {
    box-shadow:
      0 0 0 2px var(--bg),
      0 0 0 4px var(--accent);
  }

  .chip-selector-control:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .chip-selector-control.is-readonly {
    cursor: default;
  }

  .chip-selector-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .chip-selector-control.is-icon-only .chip-selector-icon {
    width: 60%;
    height: 60%;
  }

  .chip-selector-control.is-icon-only .chip-selector-icon :global(svg) {
    width: 100%;
    height: 100%;
    display: block;
  }

  .chip-selector-control.has-icon:not(.is-icon-only) .chip-selector-icon :global(svg) {
    width: 2rem;
    height: 2rem;
    display: block;
  }

  .chip-selector-label {
    font-size: 1.1rem;
    font-weight: 400;
    line-height: 1;
    white-space: nowrap;
    user-select: none;
  }

  .chip-selector-control.is-selected .chip-selector-label {
    font-weight: 500;
  }

  .chip-selector-badge {
    position: absolute;
    top: 0.3rem;
    right: 0.4rem;
    font-size: 0.9rem;
    font-family: var(--font-sans);
    color: var(--text-muted);
    line-height: 1;
    opacity: 0.7;
    pointer-events: none;
    user-select: none;
  }
</style>
