<script lang="ts">
  import ToggleSwitch from './ToggleSwitch.svelte';
  import type { Snippet } from 'svelte';

  let {
    checked = false,
    onChange = null as ((checked: boolean) => void) | null,
    ariaLabel,
    disabled = false,
    icon = null as Snippet | null,
  }: {
    checked?: boolean;
    onChange?: ((checked: boolean) => void) | null;
    ariaLabel: string;
    disabled?: boolean;
    icon?: Snippet | null;
  } = $props();
</script>

<div class="field-header-toggle">
  {#if icon}
    <span
      class="field-header-toggle-icon"
      class:is-checked={checked}
      aria-hidden="true"
    >
      {@render icon()}
    </span>
  {/if}
  <ToggleSwitch
    size="xs"
    checked={checked}
    disabled={disabled}
    onchange={onChange}
    aria-label={ariaLabel}
  />
</div>

<style>
  .field-header-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    flex-shrink: 0;
  }

  .field-header-toggle-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.4rem;
    height: 1.4rem;
    color: var(--text-subtle);
    flex-shrink: 0;
    transition: color 0.15s ease;
  }

  .field-header-toggle-icon.is-checked {
    color: var(--accent);
  }

  .field-header-toggle-icon :global(svg) {
    width: 1.4rem;
    height: 1.4rem;
    display: block;
  }
</style>
