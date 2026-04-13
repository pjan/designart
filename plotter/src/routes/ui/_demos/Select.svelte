<script lang="ts">
  import Select from '$lib/components/primitives/Select.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
</script>

<DemoSection
  title="Default"
  description="Full-width custom select. Keyboard-navigable, with type-ahead (press a letter to jump to the first matching option)."
  usage={'<Select bind:value={v} {options} />'}
>
  <ControlGroup label="Field type — {basic}">
    <Select bind:value={basic} options={fieldTypes} placeholder="Select a field type…" />
  </ControlGroup>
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
  <ControlGroup label="Field type — {leading}">
    <Select
      bind:value={leading}
      options={fieldTypesWithIcons}
      placeholder="Select a field type…"
    />
  </ControlGroup>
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
  <ControlGroup label="Palette — {palette}">
    <Select bind:value={palette} options={paletteOptions} />
  </ControlGroup>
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
  <ControlGroup label="Field type — {grouped || 'none'}">
    <Select bind:value={grouped} options={groupedOptions} placeholder="Select…" />
  </ControlGroup>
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
  <ControlGroup label="Field type — {described || 'none'}">
    <Select bind:value={described} options={withDescriptions} placeholder="Select…" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Searchable"
  description="searchable=true adds a filter input at the top of the menu. Groups are hidden when all their options are filtered out."
  usage={'<Select bind:value={v} {options} searchable />'}
>
  <ControlGroup label="Field type — {searchable || 'none'}">
    <Select
      bind:value={searchable}
      options={groupedOptions}
      placeholder="Select…"
      searchable
    />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Compact variant"
  description='variant="compact" makes the trigger borderless on the left and right sides with no border-radius. Use it when embedding Select inside ToggleButton or other compound controls.'
  usage={'<Select bind:value={v} {options} variant="compact" />'}
>
  <ControlGroup label="Inline use">
    <div class="inline-row">
      <span class="inline-label">Field</span>
      <Select bind:value={basic} options={fieldTypes} variant="compact" />
    </div>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="States"
  description="disabled blocks all interaction. invalid shows a red border. readonly shows the value but prevents changes. loading shows a spinner and blocks interaction."
  usage={`<Select {options} disabled />
<Select {options} invalid />
<Select value="b" {options} readonly />
<Select {options} loading />`}
>
  <ControlGroup label="Disabled">
    <Select bind:value={disabledCtrl} options={simpleOptions} disabled />
  </ControlGroup>
  <ControlGroup label="Invalid">
    <Select bind:value={invalidCtrl} options={simpleOptions} placeholder="Select…" invalid />
  </ControlGroup>
  <ControlGroup label="Readonly">
    <Select bind:value={readonlyCtrl} options={simpleOptions} readonly />
  </ControlGroup>
  <ControlGroup label="Loading">
    <Select value="a" options={simpleOptions} loading />
  </ControlGroup>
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
