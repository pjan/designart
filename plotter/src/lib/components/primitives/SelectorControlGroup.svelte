<script lang="ts">
  /**
   * Visual group for independent SelectorControl children. The group supplies
   * the shared segmented shell while each child remains its own binary toggle.
   *
   * @component
   * @example
   * <SelectorControlGroup aria-label="Visible layers">
   *   <SelectorControl bind:checked={grid} label="Grid" />
   *   <SelectorControl bind:checked={labels} label="Labels" />
   * </SelectorControlGroup>
   */

  import { setContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import {
    SELECTOR_CONTROL_GROUP_CONTEXT,
    type SelectorControlGroupContextValue,
  } from './selector-control-context.ts';

  let {
    disabled = false,
    readonly = false,
    orientation = 'horizontal' as 'horizontal' | 'vertical',
    size = 'md' as 'sm' | 'md' | 'lg',
    fullWidth = false,
    children = null as Snippet | null,
    ...rest
  }: {
    disabled?: boolean;
    readonly?: boolean;
    orientation?: 'horizontal' | 'vertical';
    size?: 'sm' | 'md' | 'lg';
    fullWidth?: boolean;
    children?: Snippet | null;
    [key: string]: unknown;
  } = $props();

  setContext<SelectorControlGroupContextValue>(SELECTOR_CONTROL_GROUP_CONTEXT, {
    get disabled() {
      return disabled;
    },
    get readonly() {
      return readonly;
    },
    get orientation() {
      return orientation;
    },
    get size() {
      return size;
    },
    get fullWidth() {
      return fullWidth;
    },
  });
</script>

<div
  class="selector-control-group"
  class:is-vertical={orientation === 'vertical'}
  class:is-fullwidth={fullWidth}
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
  class:size-lg={size === 'lg'}
  role="group"
  aria-disabled={disabled || undefined}
  {...rest}
>
  {@render children?.()}
</div>

<style>
  .selector-control-group {
    display: inline-flex;
    flex-direction: row;
    gap: 0;
    padding: 0.2rem;
    overflow: hidden;
    background: var(--bg-neutral);
    border-radius: var(--radius-sm);
  }

  .selector-control-group.is-vertical {
    flex-direction: column;
  }

  .selector-control-group.is-fullwidth {
    display: flex;
    width: 100%;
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

  .is-fullwidth > :global(.selector-control-button) {
    flex: 1;
  }

  .is-disabled {
    opacity: 0.5;
    pointer-events: none;
  }

  .is-readonly > :global(.selector-control-button) {
    cursor: default;
  }
</style>
