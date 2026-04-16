<script lang="ts">
  import ShuffleField from '../../src/lib/components/primitives/ShuffleField.svelte';
  import ChipGroup from '../../src/lib/components/primitives/ChipGroup.svelte';

  let {
    label = 'Field type',
    value = 'a',
    shuffle = true,
    onValueChange = null as ((value: string | number) => void) | null,
    onShuffleChange = null as ((shuffle: boolean) => void) | null,
    toggleAriaLabel = 'Shuffle field type',
  }: {
    label?: string;
    value?: string;
    shuffle?: boolean;
    onValueChange?: ((value: string | number) => void) | null;
    onShuffleChange?: ((shuffle: boolean) => void) | null;
    toggleAriaLabel?: string;
  } = $props();

  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];
</script>

<ShuffleField
  {label}
  {value}
  {shuffle}
  {onValueChange}
  {onShuffleChange}
  {toggleAriaLabel}
  labelAs="legend"
>
  {#snippet children(control)}
    <ChipGroup
      data-testid="shuffle-chip-group"
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      value={String(control.displayValue)}
      {options}
      onchange={(next) => control.commitManual(next)}
    />
  {/snippet}
</ShuffleField>
