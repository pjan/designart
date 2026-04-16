<script lang="ts">
  import type { Snippet } from 'svelte';
  import Field, { type FieldControlApi } from './Field.svelte';

  export type ShuffleValue = string | number;

  export interface ShuffleFieldApi extends FieldControlApi {
    value: ShuffleValue;
    displayValue: ShuffleValue | '';
    shuffle: boolean;
    placeholder?: string;
    commitManual: (value: ShuffleValue) => void;
  }

  let {
    label = '',
    description = '',
    error = '',
    invalid = false,
    disabled = false,
    readonly = false,
    labelAs = 'legend' as 'span' | 'legend',
    value = '' as ShuffleValue,
    shuffle = true,
    onValueChange = null as ((value: ShuffleValue) => void) | null,
    onShuffleChange = null as ((shuffle: boolean) => void) | null,
    toggleAriaLabel = 'Shuffle field',
    toggleIcon = null as Snippet | null,
    selectionBehavior = 'conceal' as 'conceal' | 'show-current',
    shufflingPlaceholder = 'Shuffling',
    children: childContent = null as Snippet<[ShuffleFieldApi]> | null,
  }: {
    label?: string;
    description?: string;
    error?: string;
    invalid?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    labelAs?: 'span' | 'legend';
    value?: ShuffleValue;
    shuffle?: boolean;
    onValueChange?: ((value: ShuffleValue) => void) | null;
    onShuffleChange?: ((shuffle: boolean) => void) | null;
    toggleAriaLabel?: string;
    toggleIcon?: Snippet | null;
    selectionBehavior?: 'conceal' | 'show-current';
    shufflingPlaceholder?: string;
    children?: Snippet<[ShuffleFieldApi]> | null;
  } = $props();

  const displayValue = $derived(
    selectionBehavior === 'conceal' && shuffle ? '' : value,
  );
  const placeholder = $derived(
    selectionBehavior === 'conceal' && shuffle ? shufflingPlaceholder : undefined,
  );

  function handleShuffleChange(next: boolean) {
    onShuffleChange?.(next);
  }

  function commitManual(next: ShuffleValue) {
    if (shuffle) onShuffleChange?.(false);
    onValueChange?.(next);
  }
</script>

<Field
  {label}
  {description}
  {error}
  {invalid}
  {disabled}
  {readonly}
  {labelAs}
  headerToggle={{
    checked: shuffle,
    onChange: handleShuffleChange,
    ariaLabel: toggleAriaLabel,
    icon: toggleIcon ?? undefined,
  }}
>
  {#snippet children(control)}
    {@render childContent?.({
      ...control,
      value,
      displayValue,
      shuffle,
      placeholder,
      commitManual,
    })}
  {/snippet}
</Field>
