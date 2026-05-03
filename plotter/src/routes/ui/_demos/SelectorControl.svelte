<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import SelectorControl from '$lib/components/primitives/SelectorControl.svelte';
  import SelectorControlGroup from '$lib/components/primitives/SelectorControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let standalone = $state(true);
  let grid = $state(true);
  let axes = $state(false);
  let labels = $state(true);
  let guides = $state(false);
  let shadows = $state(true);
  let fills = $state(true);
  let strokes = $state(false);
  let smallA = $state(true);
  let smallB = $state(false);
  let mediumA = $state(true);
  let mediumB = $state(false);
  let largeA = $state(true);
  let largeB = $state(false);
  let verticalA = $state(true);
  let verticalB = $state(false);
  let verticalC = $state(true);

  const gridIcon =
    '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2h5v5H2V2Zm7 0h5v5H9V2ZM2 9h5v5H2V9Zm7 0h5v5H9V9Z"/></svg>';
  const axesIcon =
    '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M7.25 1.5h1.5v12.1l2.4-2.4 1.05 1.05L8 16l-4.2-3.75 1.05-1.05 2.4 2.4V1.5Z"/><path d="M1.5 7.25h13v1.5h-13z"/></svg>';
  const labelIcon =
    '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 3h12v2H2V3Zm0 4h8v2H2V7Zm0 4h12v2H2v-2Z"/></svg>';
  const fullWidthUsage = '<SelectorControlGroup fullWidth>...</SelectorControlGroup>';
  const verticalDescription =
    'orientation="vertical" stacks the independent selectors while preserving the same segmented shell.';
  const verticalUsage = '<SelectorControlGroup orientation="vertical">...</SelectorControlGroup>';

  const layerSummary = $derived(
    [grid ? 'Grid' : '', axes ? 'Axes' : '', labels ? 'Labels' : '', guides ? 'Guides' : '']
      .filter(Boolean)
      .join(', ') || 'None',
  );
</script>

<DemoSection
  title="Standalone"
  description="A single binary selector. The off state matches an unselected segment; the on state uses the same inner pill treatment as SegmentedControl."
  usage={'<SelectorControl bind:checked={enabled} label="Grid" />'}
>
  <Field
    label="Grid overlay"
    description={standalone ? 'Selected: on' : 'Selected: off'}
    labelAs="span"
  >
    {#snippet children(control)}
      <SelectorControl
        bind:checked={standalone}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        label="Grid"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Grouped selectors"
  description="Multiple SelectorControl children can share one segmented shell while each child toggles its own boolean state."
  usage={`<SelectorControlGroup aria-label="Visible layers">
  <SelectorControl bind:checked={grid} label="Grid" />
  <SelectorControl bind:checked={axes} label="Axes" />
  <SelectorControl bind:checked={labels} label="Labels" />
</SelectorControlGroup>`}
>
  <Field label="Visible layers" description="Enabled: {layerSummary}" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
      >
        <SelectorControl bind:checked={grid} label="Grid" />
        <SelectorControl bind:checked={axes} label="Axes" />
        <SelectorControl bind:checked={labels} label="Labels" />
        <SelectorControl bind:checked={guides} label="Guides" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon + label"
  description="Each selector can render a raw SVG string before its label, matching the SegmentedControl icon convention."
  usage={'<SelectorControl bind:checked={v} icon={svgString} label="Grid" />'}
>
  <Field label="Overlays" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
      >
        <SelectorControl bind:checked={grid} icon={gridIcon} label="Grid" />
        <SelectorControl bind:checked={axes} icon={axesIcon} label="Axes" />
        <SelectorControl bind:checked={labels} icon={labelIcon} label="Labels" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Sizes"
  description="sm, md, and lg use the same height, horizontal padding, and font-size tokens as SegmentedControl."
  usage={`<SelectorControlGroup size="sm">...</SelectorControlGroup>
<SelectorControlGroup size="md">...</SelectorControlGroup>
<SelectorControlGroup size="lg">...</SelectorControlGroup>`}
>
  <Field label="Small" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup size="sm" aria-labelledby={control.labelId}>
        <SelectorControl bind:checked={smallA} label="A" />
        <SelectorControl bind:checked={smallB} label="B" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
  <Field label="Medium" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup size="md" aria-labelledby={control.labelId}>
        <SelectorControl bind:checked={mediumA} label="A" />
        <SelectorControl bind:checked={mediumB} label="B" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
  <Field label="Large" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup size="lg" aria-labelledby={control.labelId}>
        <SelectorControl bind:checked={largeA} label="A" />
        <SelectorControl bind:checked={largeB} label="B" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Full width"
  description="fullWidth=true stretches the group and gives every child equal width."
  usage={fullWidthUsage}
>
  <Field label="Render channels" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup fullWidth aria-labelledby={control.labelId}>
        <SelectorControl bind:checked={fills} label="Fills" />
        <SelectorControl bind:checked={strokes} label="Strokes" />
        <SelectorControl bind:checked={shadows} label="Shadows" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection title="Vertical orientation" description={verticalDescription} usage={verticalUsage}>
  <Field label="Export layers" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup orientation="vertical" fullWidth aria-labelledby={control.labelId}>
        <SelectorControl bind:checked={verticalA} label="Base drawing" />
        <SelectorControl bind:checked={verticalB} label="Construction marks" />
        <SelectorControl bind:checked={verticalC} label="Annotations" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled and readonly"
  description="disabled blocks the group and reduces opacity. readonly keeps state visible and focusable but prevents changes."
  usage={`<SelectorControlGroup disabled>...</SelectorControlGroup>
<SelectorControl checked readonly label="Locked" />`}
>
  <Field label="Disabled group" labelAs="legend">
    {#snippet children(control)}
      <SelectorControlGroup disabled aria-labelledby={control.labelId}>
        <SelectorControl checked label="Grid" />
        <SelectorControl label="Axes" />
      </SelectorControlGroup>
    {/snippet}
  </Field>
  <Field label="Readonly selector" labelAs="span">
    {#snippet children(control)}
      <SelectorControl
        checked
        readonly
        id={control.id}
        aria-labelledby={control.labelId}
        label="Locked on"
      />
    {/snippet}
  </Field>
</DemoSection>
