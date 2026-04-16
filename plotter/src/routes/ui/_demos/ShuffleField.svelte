<script lang="ts">
  import ShuffleField from '$lib/components/primitives/ShuffleField.svelte';
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let autoValue = $state('perlin');
  let autoShuffle = $state(true);
  let manualValue = $state('curl');
  let manualShuffle = $state(false);
  let selectValue = $state('rad');
  let selectShuffle = $state(true);
  let sliderValue = $state(42);
  let sliderShuffle = $state(true);
  let disabledValue = $state('vortex');
  let disabledShuffle = $state(true);

  const options = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
  ];

  const selectOptions = [
    { value: 'luxe', label: 'Luxe' },
    { value: 'rad', label: 'Rad' },
    { value: 'rose', label: 'Rose' },
  ];
</script>

{#snippet shuffleIcon()}
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    stroke-width="0"
    aria-hidden="true"
  >
    <path d="M17 17h-1.559l-9.7-10.673A1 1 0 0 0 5.001 6H2v2h2.559l4.09 4.5-4.09 4.501H2v2h3.001a1 1 0 0 0 .74-.327L10 13.987l4.259 4.686a1 1 0 0 0 .74.327H17v3l5-4-5-4v3z"></path>
    <path d="M15.441 8H17v3l5-3.938L17 3v3h-2.001a1 1 0 0 0-.74.327l-3.368 3.707 1.48 1.346L15.441 8z"></path>
  </svg>
{/snippet}

<DemoSection
  title="Auto mode"
  description="When shuffle is on and selectionBehavior is conceal, the current rendered value still exists internally, but the control can choose not to show any active selection. Clicking any chip makes the field manual by turning shuffle off first."
  usage={`<ShuffleField
  label="Field type"
  value={currentValue}
  shuffle={isShuffling}
  onValueChange={(v) => (currentValue = v)}
  onShuffleChange={(v) => (isShuffling = v)}
  toggleIcon={shuffleIcon}
>
  {#snippet children(control)}
    <ChipGroup
      value={String(control.displayValue)}
      onchange={(v) => control.commitManual(v)}
      options={options}
    />
  {/snippet}
</ShuffleField>`}
>
  <ShuffleField
    label="Field type"
    description="Shuffle is on, so the rendered trait is hidden from the chip selection."
    value={autoValue}
    shuffle={autoShuffle}
    onValueChange={(v) => (autoValue = String(v))}
    onShuffleChange={(v) => (autoShuffle = v)}
    toggleAriaLabel="Shuffle field type"
    toggleIcon={shuffleIcon}
    labelAs="legend"
  >
    {#snippet children(control)}
      <ChipGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        value={String(control.displayValue)}
        onchange={(v) => control.commitManual(v)}
        options={options}
        columns={2}
        chipSize={0}
        gap={4}
      />
    {/snippet}
  </ShuffleField>
</DemoSection>

<DemoSection
  title="Manual mode"
  description="When shuffle is off, the chip corresponding to the current rendered value appears selected. Turning shuffle back on hides the visible selection again without discarding the underlying value."
  usage={'<ShuffleField shuffle={false} value="curl" ...>{#snippet children(control)}<ChipGroup value={String(control.displayValue)} ... />{/snippet}</ShuffleField>'}
>
  <ShuffleField
    label="Field type"
    description="Manual selection is visible."
    value={manualValue}
    shuffle={manualShuffle}
    onValueChange={(v) => (manualValue = String(v))}
    onShuffleChange={(v) => (manualShuffle = v)}
    toggleAriaLabel="Shuffle field type"
    toggleIcon={shuffleIcon}
    labelAs="legend"
  >
    {#snippet children(control)}
      <ChipGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        value={String(control.displayValue)}
        onchange={(v) => control.commitManual(v)}
        options={options}
        columns={2}
        chipSize={0}
        gap={4}
      />
    {/snippet}
  </ShuffleField>
</DemoSection>

<DemoSection
  title="Select variant"
  description='A select-based child can use the same wrapper. With selectionBehavior="conceal", the wrapper exposes a placeholder of "Shuffling" while shuffle is on.'
  usage={`<ShuffleField
  label="Palette"
  selectionBehavior="conceal"
  ...
>
  {#snippet children(control)}
    <Select
      value={String(control.displayValue)}
      placeholder={control.placeholder ?? 'Select…'}
      onchange={(v) => control.commitManual(v)}
      options={options}
    />
  {/snippet}
</ShuffleField>`}
>
  <ShuffleField
    label="Palette"
    description="The trigger shows a shuffling placeholder until the user picks an option."
    value={selectValue}
    shuffle={selectShuffle}
    onValueChange={(v) => (selectValue = String(v))}
    onShuffleChange={(v) => (selectShuffle = v)}
    toggleAriaLabel="Shuffle palette"
    toggleIcon={shuffleIcon}
    labelAs="span"
    selectionBehavior="conceal"
  >
    {#snippet children(control)}
      <Select
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        value={String(control.displayValue)}
        placeholder={control.placeholder ?? 'Select…'}
        onchange={(v) => control.commitManual(v)}
        options={selectOptions}
      />
    {/snippet}
  </ShuffleField>
</DemoSection>

<DemoSection
  title="Show-current behavior"
  description='Controls like sliders usually should not hide their current value while shuffle is on. Use selectionBehavior="show-current" so the control keeps showing the rendered value, while manual interaction still turns shuffle off.'
  usage={`<ShuffleField selectionBehavior="show-current" ...>
  {#snippet children(control)}
    <Slider value={Number(control.displayValue)} onchange={(v) => control.commitManual(v)} />
  {/snippet}
</ShuffleField>`}
>
  <ShuffleField
    label="Density"
    description="The current value stays visible while shuffle is on."
    value={sliderValue}
    shuffle={sliderShuffle}
    onValueChange={(v) => (sliderValue = Number(v))}
    onShuffleChange={(v) => (sliderShuffle = v)}
    toggleAriaLabel="Shuffle density"
    toggleIcon={shuffleIcon}
    labelAs="span"
    selectionBehavior="show-current"
  >
    {#snippet children(control)}
      <Slider
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        value={Number(control.displayValue)}
        min={0}
        max={100}
        step={1}
        onchange={(v) => control.commitManual(v)}
      />
    {/snippet}
  </ShuffleField>
</DemoSection>

<DemoSection
  title="Disabled"
  description="The header toggle stays visible when disabled so the field still communicates its shuffle/manual status, but the whole control becomes non-interactive."
  usage="<ShuffleField disabled shuffle />"
>
  <ShuffleField
    label="Field type"
    description="Forced by another control."
    value={disabledValue}
    shuffle={disabledShuffle}
    onValueChange={(v) => (disabledValue = String(v))}
    onShuffleChange={(v) => (disabledShuffle = v)}
    toggleAriaLabel="Shuffle field type"
    toggleIcon={shuffleIcon}
    disabled
    labelAs="legend"
  >
    {#snippet children(control)}
      <ChipGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        value={String(control.displayValue)}
        onchange={(v) => control.commitManual(v)}
        options={options}
        columns={2}
        chipSize={0}
        gap={4}
        disabled={control.disabled}
      />
    {/snippet}
  </ShuffleField>
</DemoSection>
