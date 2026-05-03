<script lang="ts">
  import ChipSelectorControl from '$lib/components/primitives/ChipSelectorControl.svelte';
  import ChipSelectorControlGroup from '$lib/components/primitives/ChipSelectorControlGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let standalone = $state(true);
  let perlin = $state(true);
  let curl = $state(false);
  let vortex = $state(true);
  let spiral = $state(false);
  let horizontal = $state(true);
  let vertical = $state(false);
  let diagonal = $state(true);
  let radial = $state(false);
  let rareA = $state(false);
  let rareB = $state(true);
  let rareC = $state(false);
  let locked = $state(true);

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
  const radialIcon = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
    <line x1="16" y1="4" x2="16" y2="12"/>
    <line x1="16" y1="20" x2="16" y2="28"/>
    <line x1="4" y1="16" x2="12" y2="16"/>
    <line x1="20" y1="16" x2="28" y2="16"/>
    <line x1="7" y1="7" x2="12" y2="12"/>
    <line x1="20" y1="20" x2="25" y2="25"/>
    <line x1="25" y1="7" x2="20" y2="12"/>
    <line x1="12" y1="20" x2="7" y2="25"/>
  </svg>`;
  const readonlyUsage = '<ChipSelectorControl checked readonly label="Managed" />';
  const disabledUsage = '<ChipSelectorControlGroup disabled>...</ChipSelectorControlGroup>';

  const fieldSummary = $derived(
    [perlin ? 'Perlin' : '', curl ? 'Curl' : '', vortex ? 'Vortex' : '', spiral ? 'Spiral' : '']
      .filter(Boolean)
      .join(', ') || 'None',
  );

  const directionSummary = $derived(
    [
      horizontal ? 'Horizontal' : '',
      vertical ? 'Vertical' : '',
      diagonal ? 'Diagonal' : '',
      radial ? 'Radial' : '',
    ]
      .filter(Boolean)
      .join(', ') || 'None',
  );
</script>

<DemoSection
  title="Standalone"
  description="A single binary selector rendered as one ChipGroup-style text chip."
  usage={'<ChipSelectorControl bind:checked={enabled} label="Perlin" />'}
>
  <Field
    label="Field type"
    description={standalone ? 'Selected: on' : 'Selected: off'}
    labelAs="span"
  >
    {#snippet children(control)}
      <ChipSelectorControl
        bind:checked={standalone}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        label="Perlin"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Grouped text chips"
  description="Multiple chip selectors share ChipGroup's wrapping grid, but each child toggles its own boolean state."
  usage={`<ChipSelectorControlGroup>
  <ChipSelectorControl bind:checked={perlin} label="Perlin" />
  <ChipSelectorControl bind:checked={curl} label="Curl" />
  <ChipSelectorControl bind:checked={vortex} label="Vortex" />
</ChipSelectorControlGroup>`}
>
  <Field label="Enabled fields" description="Enabled: {fieldSummary}" labelAs="legend">
    {#snippet children(control)}
      <ChipSelectorControlGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        chipSize={80}
      >
        <ChipSelectorControl bind:checked={perlin} label="Perlin" />
        <ChipSelectorControl bind:checked={curl} label="Curl" />
        <ChipSelectorControl bind:checked={vortex} label="Vortex" />
        <ChipSelectorControl bind:checked={spiral} label="Spiral" />
      </ChipSelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon tiles"
  description="Icon-only selectors render as square tiles, matching ChipGroup's icon-only treatment."
  usage={`<ChipSelectorControlGroup columns={4} chipSize={64}>
  <ChipSelectorControl bind:checked={horizontal} icon={svgString} />
  <ChipSelectorControl bind:checked={vertical} icon={svgString} />
</ChipSelectorControlGroup>`}
>
  <Field label="Directions" description="Enabled: {directionSummary}" labelAs="legend">
    {#snippet children(control)}
      <ChipSelectorControlGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        columns={4}
        chipSize={64}
      >
        <ChipSelectorControl bind:checked={horizontal} icon={horiz} aria-label="Horizontal" />
        <ChipSelectorControl bind:checked={vertical} icon={vert} aria-label="Vertical" />
        <ChipSelectorControl bind:checked={diagonal} icon={diag} aria-label="Diagonal" />
        <ChipSelectorControl bind:checked={radial} icon={radialIcon} aria-label="Radial" />
      </ChipSelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon + label"
  description="When both icon and label are provided, the icon renders above the label inside each chip."
  usage={'<ChipSelectorControl bind:checked={v} icon={svgString} label="Horiz" />'}
>
  <Field label="Directions" labelAs="legend">
    {#snippet children(control)}
      <ChipSelectorControlGroup aria-labelledby={control.labelId} columns={4}>
        <ChipSelectorControl bind:checked={horizontal} icon={horiz} label="Horiz" />
        <ChipSelectorControl bind:checked={vertical} icon={vert} label="Vert" />
        <ChipSelectorControl bind:checked={diagonal} icon={diag} label="Diag" />
        <ChipSelectorControl bind:checked={radial} icon={radialIcon} label="Radial" />
      </ChipSelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Badges"
  description="badge overlays a short marker top-right, matching the rare-option pattern from ChipGroup."
  usage={'<ChipSelectorControl bind:checked={v} label="Beltrami" badge="★" />'}
>
  <Field label="Rare fields" labelAs="legend">
    {#snippet children(control)}
      <ChipSelectorControlGroup aria-labelledby={control.labelId} chipSize={80}>
        <ChipSelectorControl bind:checked={rareA} label="Beltrami" badge="★" />
        <ChipSelectorControl bind:checked={rareB} label="Ridged" badge="★" />
        <ChipSelectorControl bind:checked={rareC} label="Dipole" badge="★" />
      </ChipSelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Readonly"
  description="readonly=true shows the selected state but prevents changes."
  usage={readonlyUsage}
>
  <Field label="Managed option" labelAs="span">
    {#snippet children(control)}
      <ChipSelectorControl
        bind:checked={locked}
        readonly
        id={control.id}
        aria-labelledby={control.labelId}
        label="Managed"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true prevents interaction on one selector or the entire group."
  usage={disabledUsage}
>
  <Field label="Unavailable fields" labelAs="legend">
    {#snippet children(control)}
      <ChipSelectorControlGroup disabled aria-labelledby={control.labelId} chipSize={80}>
        <ChipSelectorControl checked label="Perlin" />
        <ChipSelectorControl label="Curl" />
        <ChipSelectorControl checked label="Vortex" />
      </ChipSelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>
