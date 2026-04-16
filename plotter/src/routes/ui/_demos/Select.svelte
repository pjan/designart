<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import DemoSection from '../_DemoSection.svelte';
  import { getAllPalettes } from '$lib/core/palettes.ts';

  let basic = $state('perlin');
  let leading = $state('perlin');
  let palette = $state('luxe');
  let grouped = $state('');
  let described = $state('');
  let searchable = $state('');
  let disabledCtrl = $state('a');
  let invalidCtrl = $state('');
  let readonlyCtrl = $state('b');

  const fieldTypes = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
    { value: 'dipole', label: 'Dipole' },
    { value: 'sinusoidal', label: 'Sinusoidal' },
    { value: 'ridged', label: 'Ridged Noise' },
    { value: 'domainWarp', label: 'Domain Warp' },
    { value: 'beltrami', label: 'Beltrami', description: 'Divergence-free field' },
    { value: 'streamFunction', label: 'Stream Function' },
  ];

  // leadingVisual icons for field types
  const fieldIcons: Record<string, string> = {
    perlin: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 8 C4 4, 6 12, 8 8 S12 4, 14 8"/></svg>`,
    curl: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 2 A6 6 0 1 1 2 8"/><polyline points="2,5 2,8 5,8"/></svg>`,
    vortex: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 8 m0-5 a5 5 0 0 1 4 8 a4 4 0 0 1-6.5 1 a3 3 0 0 1 4.5-3.5"/></svg>`,
    spiral: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 8 m0-3 a3 3 0 0 1 0 6 a4.5 4.5 0 0 1 0-9 a6 6 0 0 1 0 12"/></svg>`,
    dipole: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="4" y1="8" x2="12" y2="8"/><circle cx="4" cy="8" r="2" fill="currentColor" stroke="none" opacity=".4"/><circle cx="12" cy="8" r="2" fill="currentColor" stroke="none" opacity=".4"/></svg>`,
    sinusoidal: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 8 C3 4 5 12 8 8 S13 4 15 8"/></svg>`,
  };
  const fieldTypesWithIcons = fieldTypes.slice(0, 6).map((o) => ({
    ...o,
    leadingVisual: fieldIcons[o.value] ?? '',
  }));

  // Build palette options with a swatch strip as trailingVisual (label left, swatches right).
  const palettes = getAllPalettes();
  function swatchSvg(colors: readonly { hex: string }[], count = 8): string {
    const w = 14;
    const h = 14;
    const r = 2;
    const swatches = colors
      .slice(0, count)
      .map(
        (c, i) =>
          `<rect x="${i * (w + 1)}" y="0" width="${w}" height="${h}" rx="${r}" fill="${c.hex}"/>`,
      )
      .join('');
    const totalW = count * (w + 1) - 1;
    return `<svg viewBox="0 0 ${totalW} ${h}" width="${totalW}" height="${h}" xmlns="http://www.w3.org/2000/svg">${swatches}</svg>`;
  }
  const paletteOptions = palettes.map((p) => ({
    value: p.key,
    label: p.name,
    trailingVisual: swatchSvg(p.colors, Math.min(p.colors.length, 8)),
  }));

  // Grouped options
  const groupedOptions = [
    {
      label: 'Noise fields',
      options: [
        { value: 'perlin', label: 'Perlin' },
        { value: 'curl', label: 'Curl' },
        { value: 'ridged', label: 'Ridged Noise' },
      ],
    },
    {
      label: 'Geometric fields',
      options: [
        { value: 'vortex', label: 'Vortex' },
        { value: 'spiral', label: 'Spiral' },
        { value: 'dipole', label: 'Dipole' },
      ],
    },
    {
      label: 'Custom',
      options: [{ value: 'custom', label: 'Custom Formula' }],
    },
  ];

  // Options with descriptions
  const withDescriptions = [
    { value: 'perlin', label: 'Perlin', description: 'Smooth gradient noise' },
    { value: 'curl', label: 'Curl', description: 'Divergence-free flow' },
    { value: 'vortex', label: 'Vortex', description: 'Rotational field' },
    { value: 'spiral', label: 'Spiral', description: 'Outward spiral from origin' },
    { value: 'constant', label: 'Constant Angle', description: 'Fixed direction, no noise', disabled: true },
  ];

  const simpleOptions = [
    { value: 'a', label: 'Option A' },
    { value: 'b', label: 'Option B' },
    { value: 'c', label: 'Option C' },
  ];

  function labelFor(
    options: Array<{ value: string; label?: string }>,
    value: string,
    fallback = 'None',
  ) {
    return options.find((option) => option.value === value)?.label ?? fallback;
  }

  function labelForGrouped(
    options: Array<{ label: string; options: Array<{ value: string; label?: string }> }>,
    value: string,
    fallback = 'None',
  ) {
    for (const group of options) {
      const match = group.options.find((option) => option.value === value);
      if (match?.label) return match.label;
    }
    return fallback;
  }
</script>

<DemoSection
  title="Default"
  description="Full-width custom select. Keyboard-navigable, with type-ahead (press a letter to jump to the first matching option)."
  usage={'<Select bind:value={v} {options} />'}
>
  <Field label="Field type" description="Selected: {labelFor(fieldTypes, basic)}" labelAs="span">
    {#snippet children(control)}
      <Select bind:value={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={fieldTypes} placeholder="Select a field type…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="leadingVisual — icon before the label"
  description="leadingVisual renders an SVG string left of the label in both the trigger and each option row. Use it for icons, pattern previews, or any visual that helps identify an option at a glance."
  usage={`<Select
  bind:value={v}
  options={[
    { value: 'perlin', label: 'Perlin', leadingVisual: svgString },
    { value: 'curl',   label: 'Curl',   leadingVisual: svgString },
  ]}
/>`}
>
  <Field
    label="Field type"
    description="Selected: {labelFor(fieldTypesWithIcons, leading)}"
    labelAs="span"
  >
    {#snippet children(control)}
      <Select
        bind:value={leading}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        options={fieldTypesWithIcons}
        placeholder="Select a field type…"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="trailingVisual — content after the label"
  description="trailingVisual places an SVG string after the label, right-aligned. Ideal for palette swatches where the name is the primary label and the colours are supplementary context."
  usage={`<Select
  bind:value={v}
  options={palettes.map(p => ({
    value: p.key,
    label: p.name,
    trailingVisual: swatchSvg(p.colors),
  }))}
/>`}
>
  <Field label="Palette" description="Selected: {labelFor(paletteOptions, palette)}" labelAs="span">
    {#snippet children(control)}
      <Select bind:value={palette} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={paletteOptions} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Grouped options"
  description={'Pass an array of {label, options[]} objects to add section headers. Empty groups are hidden when filtering.'}
  usage={`<Select
  bind:value={v}
  options={[
    { label: 'Group A', options: [...] },
    { label: 'Group B', options: [...] },
  ]}
/>`}
>
  <Field
    label="Field type"
    description="Selected: {labelForGrouped(groupedOptions, grouped)}"
    labelAs="span"
  >
    {#snippet children(control)}
      <Select bind:value={grouped} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={groupedOptions} placeholder="Select…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="With description"
  description="Each option accepts a description string shown as a subtitle below the label."
  usage={`<Select
  bind:value={v}
  options={[
    { value: 'a', label: 'Perlin', description: 'Smooth gradient noise' },
  ]}
/>`}
>
  <Field
    label="Field type"
    description="Selected: {labelFor(withDescriptions, described)}"
    labelAs="span"
  >
    {#snippet children(control)}
      <Select bind:value={described} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={withDescriptions} placeholder="Select…" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Searchable"
  description="searchable=true adds a filter input at the top of the menu. Groups are hidden when all their options are filtered out."
  usage={'<Select bind:value={v} {options} searchable />'}
>
  <Field
    label="Field type"
    description="Selected: {labelForGrouped(groupedOptions, searchable)}"
    labelAs="span"
  >
    {#snippet children(control)}
      <Select
        bind:value={searchable}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        options={groupedOptions}
        placeholder="Select…"
        searchable
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Compact variant"
  description='variant="compact" makes the trigger borderless on the left and right sides with no border-radius. Use it when embedding Select inside ToggleButton or other compound controls.'
  usage={'<Select bind:value={v} {options} variant="compact" />'}
>
  <Field label="Inline use" labelAs="span">
    {#snippet children(control)}
      <div class="inline-row">
        <span class="inline-label" id={control.labelId}>Field</span>
        <Select bind:value={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={fieldTypes} variant="compact" />
      </div>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="States"
  description="disabled blocks all interaction. invalid shows a red border. readonly shows the value but prevents changes. loading shows a spinner and blocks interaction."
  usage={`<Select {options} disabled />
<Select {options} invalid />
<Select value="b" {options} readonly />
<Select {options} loading />`}
>
  <Field label="Disabled" labelAs="span">
    {#snippet children(control)}
      <Select bind:value={disabledCtrl} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={simpleOptions} disabled />
    {/snippet}
  </Field>
  <Field label="Invalid" labelAs="span" invalid>
    {#snippet children(control)}
      <Select bind:value={invalidCtrl} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={simpleOptions} placeholder="Select…" />
    {/snippet}
  </Field>
  <Field label="Readonly" labelAs="span">
    {#snippet children(control)}
      <Select bind:value={readonlyCtrl} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={simpleOptions} readonly />
    {/snippet}
  </Field>
  <Field label="Loading" labelAs="span">
    {#snippet children(control)}
      <Select value="a" id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} options={simpleOptions} loading />
    {/snippet}
  </Field>
</DemoSection>

<style>
  .inline-row {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .inline-label {
    padding: 6px 10px;
    font-size: 11px;
    font-family: var(--font-sans);
    color: var(--text-muted);
    white-space: nowrap;
  }
</style>
