<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let count = $state(50);
  let angle = $state(45);
  let opacity = $state(0.8);
  let seed = $state(568478473);
</script>

<DemoSection
  title="Default"
  description="Unbounded range. Arrow keys and scroll wheel (when the input is focused) also step the value. Decimal places are auto-detected from step."
  usage={'<NumberInput bind:value={v} />'}
>
  <Field label="Count" description="Current value: {count}">
    {#snippet children(control)}
      <NumberInput bind:value={count} id={control.id} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Constrained range"
  description="min and max clamp the accepted value. The stepper buttons stop at the boundary."
  usage={'<NumberInput bind:value={v} min={0} max={360} step={1} />'}
>
  <Field label="Angle" description="Current value: {angle}°">
    {#snippet children(control)}
      <NumberInput bind:value={angle} id={control.id} aria-describedby={control.describedBy} min={0} max={360} step={1} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Decimal precision"
  description="A fractional step automatically sets the number of decimal places in the display. Override with the decimals prop."
  usage={'<NumberInput bind:value={v} min={0} max={1} step={0.01} />'}
>
  <Field label="Opacity" description="Current value: {opacity}">
    {#snippet children(control)}
      <NumberInput bind:value={opacity} id={control.id} aria-describedby={control.describedBy} min={0} max={1} step={0.01} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="The disabled prop prevents all interaction including keyboard and scroll-wheel stepping."
  usage={'<NumberInput value={42} disabled />'}
>
  <Field label="Count">
    {#snippet children(control)}
      <NumberInput value={42} id={control.id} aria-describedby={control.describedBy} disabled />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Without steppers"
  description="Set showSteppers=false when the field should behave like a plain numeric text input without the inline increment and decrement buttons."
  usage={'<NumberInput bind:value={v} showSteppers={false} />'}
>
  <Field label="Seed" description="Useful when stepping is not part of the intended interaction.">
    {#snippet children(control)}
      <NumberInput
        bind:value={seed}
        id={control.id}
        aria-describedby={control.describedBy}
        showSteppers={false}
      />
    {/snippet}
  </Field>
</DemoSection>
