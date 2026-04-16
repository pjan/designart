<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let renderMode = $state('blocks');
  let fieldType = $state('perlin');
  let iconMode = $state('list');
  let size = $state('outline');
  let vert = $state('a');
  let full = $state('week');

  const renderModes = [
    { value: 'blocks', label: 'Blocks' },
    { value: 'outline', label: 'Outline' },
    { value: 'dots', label: 'Dots' },
  ];

  const fieldTypes = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
  ];

  const iconOptions = [
    {
      value: 'list',
      icon: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="3" width="12" height="1.5" rx=".75"/><rect x="2" y="7.25" width="12" height="1.5" rx=".75"/><rect x="2" y="11.5" width="12" height="1.5" rx=".75"/></svg>',
      label: 'List',
    },
    {
      value: 'grid',
      icon: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>',
      label: 'Grid',
    },
    {
      value: 'cols',
      icon: '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="2" width="3" height="12" rx="1"/><rect x="6.5" y="2" width="3" height="12" rx="1"/><rect x="11" y="2" width="3" height="12" rx="1"/></svg>',
      label: 'Columns',
    },
  ];

  const sizeOptions = [
    { value: 'sm', label: 'SM' },
    { value: 'md', label: 'MD' },
    { value: 'lg', label: 'LG' },
  ];

  const weekOptions = [
    { value: 'mon', label: 'Mon' },
    { value: 'tue', label: 'Tue' },
    { value: 'wed', label: 'Wed' },
    { value: 'thu', label: 'Thu' },
    { value: 'fri', label: 'Fri' },
    { value: 'sat', label: 'Sat', disabled: true },
    { value: 'sun', label: 'Sun', disabled: true },
  ];

  const vertOpts = [
    { value: 'a', label: 'Top' },
    { value: 'b', label: 'Mid' },
    { value: 'c', label: 'Bot' },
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
  title="Default"
  description="A set of mutually exclusive options as a pill. The indicator slides to the active segment on selection."
  usage={`<SegmentedControl
  bind:value={mode}
  options={[
    { value: 'blocks', label: 'Blocks' },
    { value: 'outline', label: 'Outline' },
    { value: 'dots', label: 'Dots' },
  ]}
/>`}
>
  <Field
    label="Render mode"
    description="Selected: {labelFor(renderModes, renderMode)}"
    labelAs="legend"
  >
    {#snippet children(control)}
      <SegmentedControl bind:value={renderMode} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={renderModes} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Icon + label"
  description="Each option can have both an icon (raw SVG string) and a label. The icon renders before the label inside the segment button."
  usage={`<SegmentedControl
  bind:value={view}
  options={[
    { value: 'list', icon: svgString, label: 'List' },
    { value: 'grid', icon: svgString, label: 'Grid' },
  ]}
/>`}
>
  <Field label="View" description="Selected: {labelFor(iconOptions, iconMode)}" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={iconMode} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={iconOptions} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Sizes"
  description="Three sizes: sm (24px), md (28px, default), lg (32px). All affect height, horizontal padding, and font size."
  usage={`<SegmentedControl bind:value={v} {options} size="sm" />
<SegmentedControl bind:value={v} {options} size="md" />
<SegmentedControl bind:value={v} {options} size="lg" />`}
>
  <Field label="Small" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={size} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={sizeOptions} size="sm" />
    {/snippet}
  </Field>
  <Field label="Medium" description="Default size." labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={size} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={sizeOptions} size="md" />
    {/snippet}
  </Field>
  <Field label="Large" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={size} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={sizeOptions} size="lg" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Full width"
  description="fullWidth=true makes each segment take equal width, filling the container. Useful for layout-sensitive sidebars."
  usage={'<SegmentedControl bind:value={v} {options} fullWidth />'}
>
  <Field label="Field type" description="Selected: {labelFor(fieldTypes, fieldType)}" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={fieldType} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={fieldTypes} fullWidth />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Per-item disabled"
  description="Individual options can be disabled via the disabled field on the option object. Disabled items are skipped in keyboard navigation."
  usage={`<SegmentedControl
  bind:value={v}
  options={[
    { value: 'mon', label: 'Mon' },
    { value: 'sat', label: 'Sat', disabled: true },
  ]}
/>`}
>
  <Field label="Working day" description="Selected: {labelFor(weekOptions, full)}" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={full} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={weekOptions} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Vertical orientation"
  description='orientation="vertical" stacks the segments and slides the indicator vertically.'
  usage={'<SegmentedControl bind:value={v} {options} orientation="vertical" />'}
>
  <Field label="Position" description="Selected: {labelFor(vertOpts, vert)}" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl bind:value={vert} aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={vertOpts} orientation="vertical" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Group disabled"
  description="disabled=true prevents all interaction on the entire control."
  usage={'<SegmentedControl bind:value={v} {options} disabled />'}
>
  <Field label="Render mode" labelAs="legend">
    {#snippet children(control)}
      <SegmentedControl value="outline" aria-labelledby={control.labelId} aria-describedby={control.describedBy} options={renderModes} disabled />
    {/snippet}
  </Field>
</DemoSection>
