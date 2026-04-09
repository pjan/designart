<script lang="ts">
  /**
   * Styled button primitive.
   *
   * @component
   * @example
   * <Button onclick={() => doThing()}>Click me</Button>
   * <Button variant="full" onclick={save}>Save</Button>
   */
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
