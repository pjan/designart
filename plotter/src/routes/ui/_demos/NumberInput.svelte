<script lang="ts">
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let count = $state(50);
  let angle = $state(45);
  let opacity = $state(0.8);
</script>

<DemoSection
  title="Default"
  description="Unbounded range. Arrow keys and scroll wheel (when the input is focused) also step the value. Decimal places are auto-detected from step."
  usage={'<NumberInput bind:value={v} />'}
>
  <ControlGroup label="Count — {count}">
    <NumberInput bind:value={count} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Constrained range"
  description="min and max clamp the accepted value. The stepper buttons stop at the boundary."
  usage={'<NumberInput bind:value={v} min={0} max={360} step={1} />'}
>
  <ControlGroup label="Angle — {angle}°">
    <NumberInput bind:value={angle} min={0} max={360} step={1} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Decimal precision"
  description="A fractional step automatically sets the number of decimal places in the display. Override with the decimals prop."
  usage={'<NumberInput bind:value={v} min={0} max={1} step={0.01} />'}
>
  <ControlGroup label="Opacity — {opacity}">
    <NumberInput bind:value={opacity} min={0} max={1} step={0.01} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="The disabled prop prevents all interaction including keyboard and scroll-wheel stepping."
  usage={'<NumberInput value={42} disabled />'}
>
  <ControlGroup label="Count">
    <NumberInput value={42} disabled />
  </ControlGroup>
</DemoSection>
