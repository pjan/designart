<script lang="ts" generics="T extends string">
  /**
   * Mode dropdown on the left, dynamic content on the right.
   * Generalized pattern: [mode ▾ | ...controller...] where the mode
   * determines what controller the parent renders.
   *
   * @component
   * @example
   * <CompoundSelector bind:mode modes={[{ value: 'hue', label: 'hue' }, { value: 'key', label: 'key' }]}>
   *   {#snippet content()}
   *     {#if mode === 'hue'}
   *       <RangeSlider ... />
   *     {:else}
   *       <ColorSelector ... />
   *     {/if}
   *   {/snippet}
   * </CompoundSelector>
   */

  import type { Snippet } from 'svelte';

  let {
    mode = $bindable() as T,
    modes,
    invalid = false,
    onmodechange = null as ((v: T) => void) | null,
    content,
  }: {
    mode: T;
    modes: Array<{ value: T; label: string }>;
    invalid?: boolean;
    onmodechange?: ((v: T) => void) | null;
    content?: Snippet;
  } = $props();

  function handleModeChange(e: Event) {
    mode = (e.target as HTMLSelectElement).value as T;
    onmodechange?.(mode);
  }
</script>

<div class="compound-selector" class:is-invalid={invalid}>
  <select class="mode-select" value={mode} onchange={handleModeChange}>
    {#each modes as opt (opt.value)}
      <option value={opt.value}>{opt.label}</option>
    {/each}
  </select>
  {@render content?.()}
</div>

<style>
  .compound-selector {
    display: flex;
    align-items: center;
    gap: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
    margin-top: 4px;
  }

  .compound-selector.is-invalid {
    border-color: var(--color-error);
  }

  .mode-select {
    padding: 5px 20px 5px 8px;
    border: none;
    border-right: 1px solid var(--border-control);
    background: var(--bg);
    font-family: var(--font-sans);
    font-size: 11px;
    font-weight: 500;
    color: var(--text);
    outline: none;
    cursor: pointer;
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg width='10' height='10' viewBox='0 0 12 12' fill='%23a3acba' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1.2 3.3a1 1 0 011.4-.1L6 6.3l3.3-3.1a1 1 0 111.3 1.5L6.7 8.4a1 1 0 01-1.3 0L1.3 4.8a1 1 0 01-.1-1.4z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 4px center;
    height: 28px;
    flex-shrink: 0;
  }

  .mode-select:hover {
    background-color: var(--bg-hover);
  }
</style>
