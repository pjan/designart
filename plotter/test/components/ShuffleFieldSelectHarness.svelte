<script lang="ts">
  import ShuffleField from '../../src/lib/components/primitives/ShuffleField.svelte';
  import Select from '../../src/lib/components/primitives/Select.svelte';

  let {
    label = 'Palette',
    value = 'luxe',
    shuffle = true,
    onValueChange = null as ((value: string | number) => void) | null,
    onShuffleChange = null as ((shuffle: boolean) => void) | null,
    toggleAriaLabel = 'Shuffle palette',
  }: {
    label?: string;
    value?: string;
    shuffle?: boolean;
    onValueChange?: ((value: string | number) => void) | null;
    onShuffleChange?: ((shuffle: boolean) => void) | null;
    toggleAriaLabel?: string;
  } = $props();

  const options = [
    { value: 'luxe', label: 'Luxe' },
    { value: 'rad', label: 'Rad' },
    { value: 'rose', label: 'Rose' },
  ];
</script>

<ShuffleField
  {label}
  {value}
  {shuffle}
  {onValueChange}
  {onShuffleChange}
  {toggleAriaLabel}
  labelAs="span"
  selectionBehavior="conceal"
>
  {#snippet children(control)}
    <Select
      data-testid="shuffle-select"
      id={control.id}
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
      value={String(control.displayValue)}
      {options}
      placeholder={control.placeholder ?? 'Select…'}
      onchange={(next) => control.commitManual(next)}
    />
  {/snippet}
</ShuffleField>
