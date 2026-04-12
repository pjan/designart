<script lang="ts">
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
  <ControlGroup label="Render mode — {renderMode}">
    <SegmentedControl bind:value={renderMode} options={renderModes} />
  </ControlGroup>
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
  <ControlGroup label="View — {iconMode}">
    <SegmentedControl bind:value={iconMode} options={iconOptions} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Sizes"
  description="Three sizes: sm (24px), md (28px, default), lg (32px). All affect height, horizontal padding, and font size."
  usage={`<SegmentedControl bind:value={v} {options} size="sm" />
<SegmentedControl bind:value={v} {options} size="md" />
<SegmentedControl bind:value={v} {options} size="lg" />`}
>
  <ControlGroup label="Small">
    <SegmentedControl bind:value={size} options={sizeOptions} size="sm" />
  </ControlGroup>
  <ControlGroup label="Medium (default)">
    <SegmentedControl bind:value={size} options={sizeOptions} size="md" />
  </ControlGroup>
  <ControlGroup label="Large">
    <SegmentedControl bind:value={size} options={sizeOptions} size="lg" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Full width"
  description="fullWidth=true makes each segment take equal width, filling the container. Useful for layout-sensitive sidebars."
  usage={'<SegmentedControl bind:value={v} {options} fullWidth />'}
>
  <ControlGroup label="Field type — {fieldType}">
    <SegmentedControl bind:value={fieldType} options={fieldTypes} fullWidth />
  </ControlGroup>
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
  <ControlGroup label="Working day — {full}">
    <SegmentedControl bind:value={full} options={weekOptions} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Vertical orientation"
  description='orientation="vertical" stacks the segments and slides the indicator vertically.'
  usage={'<SegmentedControl bind:value={v} {options} orientation="vertical" />'}
>
  <ControlGroup label="Position — {vert}">
    <SegmentedControl bind:value={vert} options={vertOpts} orientation="vertical" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Group disabled"
  description="disabled=true prevents all interaction on the entire control."
  usage={'<SegmentedControl bind:value={v} {options} disabled />'}
>
  <ControlGroup label="Render mode">
    <SegmentedControl value="outline" options={renderModes} disabled />
  </ControlGroup>
</DemoSection>
