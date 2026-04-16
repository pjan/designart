<script lang="ts">
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let textVal = $state('perlin');
  let iconVal = $state('vert');
  let mixedVal = $state('a');
  let badgeVal = $state('a');
  let roVal = $state('b');

  const fieldTypes = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
    { value: 'dipole', label: 'Dipole' },
    { value: 'sinusoidal', label: 'Sine' },
  ];

  // Minimal inline SVG icons representing flow-field directions
  const horiz = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="4" y1="10" x2="28" y2="10"/>
    <line x1="4" y1="16" x2="28" y2="16"/>
    <line x1="4" y1="22" x2="28" y2="22"/>
  </svg>`;
  const vert = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="10" y1="4" x2="10" y2="28"/>
    <line x1="16" y1="4" x2="16" y2="28"/>
    <line x1="22" y1="4" x2="22" y2="28"/>
  </svg>`;
  const diag = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="4" y1="28" x2="28" y2="4"/>
    <line x1="4" y1="20" x2="20" y2="4"/>
    <line x1="12" y1="28" x2="28" y2="12"/>
  </svg>`;
  const radial = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="16" y1="4" x2="16" y2="12"/>
    <line x1="16" y1="20" x2="16" y2="28"/>
    <line x1="4" y1="16" x2="12" y2="16"/>
    <line x1="20" y1="16" x2="28" y2="16"/>
    <line x1="7" y1="7" x2="12" y2="12"/>
    <line x1="20" y1="20" x2="25" y2="25"/>
    <line x1="25" y1="7" x2="20" y2="12"/>
    <line x1="12" y1="20" x2="7" y2="25"/>
  </svg>`;
  const unknown = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="6" y="6" width="20" height="20" rx="3"/>
    <text x="16" y="21" text-anchor="middle" font-size="14" font-family="sans-serif" fill="currentColor" stroke="none">?</text>
  </svg>`;

  const directionOptions = [
    { value: 'horiz', icon: horiz },
    { value: 'vert', icon: vert },
    { value: 'diag', icon: diag },
    { value: 'radial', icon: radial },
    { value: 'unknown', icon: unknown, disabled: true },
  ];

  const mixedOptions = [
    { value: 'a', icon: horiz, label: 'Horiz' },
    { value: 'b', icon: vert, label: 'Vert' },
    { value: 'c', icon: diag, label: 'Diag' },
    { value: 'd', icon: radial, label: 'Radial' },
  ];

  // Rare options with badge markers (explore-panel pattern)
  const badgeOptions = [
    { value: 'a', label: 'Perlin' },
    { value: 'b', label: 'Curl' },
    { value: 'c', label: 'Vortex' },
    { value: 'd', label: 'Spiral' },
    { value: 'e', label: 'Beltrami', badge: '★' },
    { value: 'f', label: 'Ridged', badge: '★' },
  ];

  function labelFor(
    options: Array<{ value: string; label?: string }>,
    value: string,
    fallback = 'None',
  ) {
    return options.find((option) => option.value === value)?.label ?? fallback;
  }
</script>

<DemoSection
  title="Text chips"
  description="Text-only options rendered as compact chips in a wrapping grid. Chip width is content-driven; columns auto-fill based on chipSize."
  usage={`<ChipGroup bind:value={v} {options} />`}
>
  <Field label="Field type" description="Selected: {labelFor(fieldTypes, textVal)}" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={textVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={fieldTypes} chipSize={80} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon tiles"
  description="Icon-only options render as square tiles (aspect-ratio: 1). The icon fills ~60% of the tile. Disable individual options via the disabled field."
  usage={`<ChipGroup
  bind:value={v}
  options={[
    { value: 'h', icon: svgString },
    { value: 'v', icon: svgString },
  ]}
  columns={4}
  chipSize={64}
/>`}
>
  <Field label="Direction" description="Selected: {iconVal}" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={iconVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={directionOptions} columns={4} chipSize={64} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Auto-wrap icon tiles"
  description="Without the columns prop, chips auto-fill based on chipSize and wrap to new rows as the container narrows. Resize the panel to see the reflow."
  usage={`<ChipGroup
  bind:value={v}
  options={iconOptions}
  chipSize={64}
/>`}
>
  <Field label="Direction" description="Selected: {iconVal}" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={iconVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={directionOptions} chipSize={64} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon + label"
  description="When both icon and label are provided, the icon renders above the label inside the chip."
  usage={`<ChipGroup
  bind:value={v}
  options={[{ value: 'h', icon: svg, label: 'Horiz' }, ...]}
  columns={4}
/>`}
>
  <Field label="Direction" description="Selected: {labelFor(mixedOptions, mixedVal)}" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={mixedVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={mixedOptions} columns={4} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Rare badges"
  description="The badge field overlays a short string top-right — used in the Explore panel to mark weight-0 (rare) trait values with ★."
  usage={`<ChipGroup
  bind:value={v}
  options={[
    { value: 'a', label: 'Common' },
    { value: 'b', label: 'Rare', badge: '★' },
  ]}
/>`}
>
  <Field label="Turbulence" description="Selected: {labelFor(badgeOptions, badgeVal)}" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={badgeVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={badgeOptions} chipSize={80} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows the selection but prevents changes."
  usage={'<ChipGroup value="b" {options} readonly />'}
>
  <Field label="Direction" description="Managed externally." labelAs="legend">
    {#snippet children(control)}
      <ChipGroup bind:value={roVal} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={directionOptions} columns={4} chipSize={64} readonly />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents interaction on the entire group."
  usage={'<ChipGroup value="a" {options} disabled />'}
>
  <Field label="Field type" labelAs="legend">
    {#snippet children(control)}
      <ChipGroup value="perlin" aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={fieldTypes} chipSize={80} disabled />
    {/snippet}
  </Field>
</DemoSection>
