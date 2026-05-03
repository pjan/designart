<script lang="ts">
  /**
   * Binary selector rendered with the same segmented-pill styling as
   * SegmentedControl. Standalone it renders as a single segmented pill; inside
   * SelectorControlGroup multiple independent toggles share one shell.
   *
   * Semantically a pressed button. Use for visible on/off options where several
   * selectors may be enabled at the same time.
   *
   * @component
   * @example
   * <SelectorControl bind:checked={showGrid} label="Grid" />
   */

  import { getContext, hasContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import {
    SELECTOR_CONTROL_GROUP_CONTEXT,
    type SelectorControlGroupContextValue,
  } from './selector-control-context.ts';

  let {
    checked = $bindable(false),
    label = '',
    icon = '',
    onchange = null as ((v: boolean) => void) | null,
    disabled = false,
    readonly = false,
    size = 'md' as 'sm' | 'md' | 'lg',
    name = '',
    value = 'on',
    children = null as Snippet | null,
    ...rest
  }: {
    checked?: boolean;
    label?: string;
    /** Raw SVG string rendered before the label. */
    icon?: string;
    onchange?: ((v: boolean) => void) | null;
    disabled?: boolean;
    readonly?: boolean;
    size?: 'sm' | 'md' | 'lg';
    name?: string;
    value?: string;
    children?: Snippet | null;
    [key: string]: unknown;
  } = $props();

  const group = hasContext(SELECTOR_CONTROL_GROUP_CONTEXT)
    ? getContext<SelectorControlGroupContextValue>(SELECTOR_CONTROL_GROUP_CONTEXT)
    : null;

  const isGrouped = $derived(Boolean(group));
  const resolvedDisabled = $derived(disabled || group?.disabled || false);
  const resolvedReadonly = $derived(readonly || group?.readonly || false);
  const resolvedSize = $derived(group?.size ?? size);
  const isVerticalGroup = $derived(group?.orientation === 'vertical');

  function toggle() {
    if (resolvedDisabled || resolvedReadonly) return;
    checked = !checked;
    onchange?.(checked);
  }
</script>

{#if name}
  <input
    class="selector-hidden-input"
    type="checkbox"
    {name}
    {value}
    {checked}
    tabindex="-1"
    aria-hidden="true"
  />
{/if}

{#if isGrouped}
  <button
    class="selector-control-button"
    class:is-selected={checked}
    class:is-disabled={resolvedDisabled}
    class:is-readonly={resolvedReadonly}
    class:is-vertical-group={isVerticalGroup}
    type="button"
    aria-pressed={checked}
    aria-disabled={resolvedDisabled || resolvedReadonly || undefined}
    disabled={resolvedDisabled || undefined}
    {...rest}
    onclick={toggle}
  >
    {#if icon}
      <!-- eslint-disable-next-line svelte/no-at-html-tags -->
      <span class="selector-icon" aria-hidden="true">{@html icon}</span>
    {/if}
    {#if children}
      {@render children()}
    {:else if label}
      <span class="selector-label">{label}</span>
    {/if}
  </button>
{:else}
  <span
    class="selector-control-shell"
    class:is-disabled={resolvedDisabled}
    class:size-sm={resolvedSize === 'sm'}
    class:size-md={resolvedSize === 'md'}
    class:size-lg={resolvedSize === 'lg'}
  >
    <button
      class="selector-control-button"
      class:is-selected={checked}
      class:is-disabled={resolvedDisabled}
      class:is-readonly={resolvedReadonly}
      type="button"
      aria-pressed={checked}
      aria-disabled={resolvedDisabled || resolvedReadonly || undefined}
      disabled={resolvedDisabled || undefined}
      {...rest}
      onclick={toggle}
    >
      {#if icon}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        <span class="selector-icon" aria-hidden="true">{@html icon}</span>
      {/if}
      {#if children}
        {@render children()}
      {:else if label}
        <span class="selector-label">{label}</span>
      {/if}
    </button>
  </span>
{/if}

<style>
  .selector-hidden-input {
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

  .selector-control-shell {
    display: inline-flex;
    padding: 0.2rem;
    overflow: hidden;
    background: var(--bg-neutral);
    border-radius: var(--radius-sm);
  }

  .size-sm {
    --selector-h: 2.4rem;
    --selector-pad-h: 0.8rem;
    --selector-fs: 1.1rem;
  }

  .size-md {
    --selector-h: 3rem;
    --selector-pad-h: 1.2rem;
    --selector-fs: 1.1rem;
  }

  .size-lg {
    --selector-h: 3.2rem;
    --selector-pad-h: 1.6rem;
    --selector-fs: 1.3rem;
  }

  .selector-control-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: var(--selector-h);
    padding: 0 var(--selector-pad-h);
    font-family: var(--font-sans);
    font-size: var(--selector-fs);
    font-weight: 400;
    color: var(--text-muted);
    background: none;
    border: none;
    border-radius: calc(var(--radius-sm) - 0.2rem);
    cursor: pointer;
    white-space: nowrap;
    outline: none;
    transition:
      color 0.1s,
      background 0.15s ease,
      box-shadow 0.15s ease;
  }

  .selector-control-button.is-selected {
    color: var(--text);
    font-weight: 500;
    background: var(--bg);
    box-shadow: var(--shadow);
  }

  .selector-control-button:hover:not(:disabled):not(.is-selected):not(.is-readonly) {
    color: var(--text);
  }

  .selector-control-button:focus-visible {
    box-shadow: inset 0 0 0 2px var(--accent);
  }

  .selector-control-button.is-selected:focus-visible {
    box-shadow:
      var(--shadow),
      inset 0 0 0 2px var(--accent);
  }

  .selector-control-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .selector-control-button.is-readonly {
    cursor: default;
  }

  .selector-control-button.is-vertical-group {
    justify-content: flex-start;
  }

  .selector-control-shell.is-disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .selector-icon {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  .selector-icon :global(svg) {
    width: 1.4rem;
    height: 1.4rem;
  }

  .selector-label {
    line-height: 1;
  }
</style>
