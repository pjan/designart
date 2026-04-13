<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    variant = 'default' as 'default' | 'full',
    onclick = null as ((e: MouseEvent) => void) | null,
    disabled = false,
    children,
    ...rest
  }: {
    variant?: 'default' | 'full';
    onclick?: ((e: MouseEvent) => void) | null;
    disabled?: boolean;
    children?: Snippet;
    [key: string]: unknown;
  } = $props();
</script>

<button
  class="button"
  class:button-full={variant === 'full'}
  {onclick}
  {disabled}
  aria-disabled={disabled}
  {...rest}
>
  {@render children?.()}
</button>

<style>
  .button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 3rem;
    background: var(--bg);
    color: var(--text);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    padding: 0 1.2rem;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background 0.15s,
      border-color 0.15s;
  }

  .button:hover {
    background: var(--bg-hover);
    border-color: var(--text-subtle);
  }

  .button:active {
    background: var(--bg-neutral);
  }

  .button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .button-full {
    width: 100%;
  }
</style>
