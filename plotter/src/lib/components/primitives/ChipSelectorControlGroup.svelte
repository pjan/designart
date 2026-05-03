<script lang="ts">
  /**
   * Grid wrapper for independent ChipSelectorControl children. The group mirrors
   * ChipGroup's wrapping layout while each child remains its own binary toggle.
   *
   * @component
   * @example
   * <ChipSelectorControlGroup>
   *   <ChipSelectorControl bind:checked={grid} label="Grid" />
   *   <ChipSelectorControl bind:checked={axes} label="Axes" />
   * </ChipSelectorControlGroup>
   */

  import { setContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import {
    CHIP_SELECTOR_CONTROL_GROUP_CONTEXT,
    type ChipSelectorControlGroupContextValue,
  } from './chip-selector-control-context.ts';

  let {
    disabled = false,
    readonly = false,
    chipSize = 64,
    columns = undefined as number | undefined,
    gap = 6,
    children = null as Snippet | null,
    ...rest
  }: {
    disabled?: boolean;
    readonly?: boolean;
    chipSize?: number;
    columns?: number;
    gap?: number;
    children?: Snippet | null;
    [key: string]: unknown;
  } = $props();

  const gridCols = $derived(
    columns ? `repeat(${columns}, 1fr)` : `repeat(auto-fill, minmax(${chipSize / 10}rem, 1fr))`,
  );

  setContext<ChipSelectorControlGroupContextValue>(CHIP_SELECTOR_CONTROL_GROUP_CONTEXT, {
    get disabled() {
      return disabled;
    },
    get readonly() {
      return readonly;
    },
  });
</script>

<div
  class="chip-selector-control-group"
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  style:--cscg-cols={gridCols}
  style:--cscg-gap="{gap / 10}rem"
  role="group"
  aria-disabled={disabled || undefined}
  {...rest}
>
  {@render children?.()}
</div>

<style>
  .chip-selector-control-group {
    display: grid;
    grid-template-columns: var(--cscg-cols);
    gap: var(--cscg-gap);
    width: 100%;
  }

  .is-readonly > :global(.chip-selector-control) {
    cursor: default;
  }

  .chip-selector-control-group > :global(.chip-selector-control.is-icon-only) {
    width: 100%;
  }
</style>
