<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    variant = 'default' as 'default' | 'full',
    icon,
    iconPosition = 'before' as 'before' | 'after',
    onclick = null as ((e: MouseEvent) => void) | null,
    disabled = false,
    children,
    ...rest
  }: {
    variant?: 'default' | 'full';
    icon?: Snippet;
    iconPosition?: 'before' | 'after';
    onclick?: ((e: MouseEvent) => void) | null;
    disabled?: boolean;
    children?: Snippet;
    [key: string]: unknown;
  } = $props();

  const hasIcon = $derived(Boolean(icon));
  const iconOnly = $derived(hasIcon && !children);
</script>

<button
  class="button"
  class:button-full={variant === 'full'}
  class:has-icon={hasIcon}
  class:is-icon-only={iconOnly}
  {onclick}
  {disabled}
  aria-disabled={disabled}
  {...rest}
>
  {#if icon && iconPosition === 'before'}
    <span class="button-icon" aria-hidden="true">
      {@render icon()}
    </span>
  {/if}

  {@render children?.()}

  {#if icon && iconPosition === 'after'}
    <span class="button-icon" aria-hidden="true">
      {@render icon()}
    </span>
  {/if}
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

  .has-icon {
    gap: 0.6rem;
  }

  .button-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 1.4rem;
    height: 1.4rem;
    color: currentColor;
  }

  .button-icon :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .is-icon-only {
    width: 3rem;
    padding: 0;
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
