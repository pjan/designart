import type { Snippet } from 'svelte';

export interface HeaderToggleConfig {
  checked: boolean;
  onChange?: ((checked: boolean) => void) | null;
  ariaLabel: string;
  disabled?: boolean;
  icon?: Snippet;
}
