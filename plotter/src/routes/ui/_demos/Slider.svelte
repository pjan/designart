<script lang="ts">
  import Slider from '$lib/components/primitives/Slider.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import DemoSection from '../_DemoSection.svelte';
  import { gradientHueStrip } from '$color/convert.js';

  let basic = $state(40);
  let fractional = $state(0.75);
  let coarse = $state(3000);
  let track = $state(65);
  let rangeLow = $state(20);
  let rangeHigh = $state(75);
  let marked = $state(50);
  let verticalVal = $state(60);
  let precisionVal = $state(0.5);
  let numericVal = $state(42.5);
  let offsetVal = $state(0);
  let remainingVal = $state(35);
</script>

<DemoSection
  title="Default — line variant"
  description="Thin 2px line; accent fills the left side. Uses the same min/max/step/value/oninput/onchange API as native range inputs."
  usage={'<Slider bind:value={v} min={1} max={100} step={1} />'}
>
  <Field label="Step length" description="Current value: {basic}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={basic} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={1} max={100} step={1} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Fractional step"
  description="A fractional step snaps values to the appropriate decimal precision automatically."
  usage={'<Slider bind:value={v} min={0} max={1} step={0.01} />'}
>
  <Field label="Opacity" description="Current value: {fractional}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={fractional} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={1} step={0.01} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Coarse step"
  description="Large step values snap to round numbers — useful for parameters with wide numeric ranges."
  usage={'<Slider bind:value={v} min={0} max={10000} step={100} />'}
>
  <Field label="Spawn attempts" description="Current value: {coarse}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={coarse} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={10000} step={100} />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Track variant"
  description="Thicker pill-shaped track. Pass a gradient prop (any CSS linear-gradient string) to use it as the track background — the same pattern used by the colour channel sliders."
  usage={`<Slider bind:value={v} variant="track" />
<Slider bind:value={v} variant="track" gradient={gradientCss} />`}
>
  <Field label="Brightness" description="Current value: {track}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={track} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={100} step={1} variant="track" />
    {/snippet}
  </Field>
  <Field label="Hue" description="Current value: {Math.round(track * 3.6)}°" labelAs="span">
    {#snippet children(control)}
      <Slider
        bind:value={track}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        min={0}
        max={100}
        step={1}
        variant="track"
        gradient={gradientHueStrip()}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Range — dual thumb"
  description="range=true enables two thumbs. valueLow and valueHigh are separate bindables. Useful for min/max parameter pairs such as stroke width range."
  usage={`<Slider
  range
  bind:valueLow={lo}
  bind:valueHigh={hi}
  min={0} max={100} step={1}
/>`}
>
  <Field label="Width" description="Current range: {rangeLow} to {rangeHigh}" labelAs="span">
    {#snippet children(control)}
      <Slider
        range
        bind:valueLow={rangeLow}
        bind:valueHigh={rangeHigh}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        min={0}
        max={100}
        step={1}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Marks"
  description={'marks accepts an array of {value, label?} objects. Dots appear below the track at each mark position; labels are optional.'}
  usage={`<Slider
  bind:value={v}
  marks={[
    { value: 0, label: '0' },
    { value: 50, label: '50' },
    { value: 100, label: '100' },
  ]}
/>`}
>
  <Field label="Quality" description="Current value: {marked}" labelAs="span">
    {#snippet children(control)}
      <Slider
        bind:value={marked}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        min={0}
        max={100}
        step={1}
        marks={[
          { value: 0, label: '0' },
          { value: 25 },
          { value: 50, label: '50' },
          { value: 75 },
          { value: 100, label: '100' },
        ]}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Numeric input"
  description="numericInput adds a compact edit button for single horizontal sliders. Click it to enter a number, press Enter to commit, and click the slider icon to return. Double-click the thumb to reset to the value the slider mounted with."
  usage={'<Slider bind:value={v} min={0} max={100} step={10} numericInput />'}
>
  <Field label="Exact value" description="Current value: {numericVal}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={numericVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={100} step={10} numericInput />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title='origin="center"'
  description="Fill extends outward from the midpoint (50% of the range). Ideal for offset or deviation values where 0 is the neutral point, such as weight, balance, or pan."
  usage={'<Slider bind:value={v} min={-100} max={100} step={1} origin="center" />'}
>
  <Field label="Weight" description="Current value: {offsetVal}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={offsetVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={-100} max={100} step={1} origin="center" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title='origin="end"'
  description="Fill extends from the thumb toward the end of the track. Useful for representing remaining capacity or an inverse quantity."
  usage={'<Slider bind:value={v} min={0} max={100} step={1} origin="end" />'}
>
  <Field label="Remaining" description="Current value: {remainingVal}%" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={remainingVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={100} step={1} origin="end" />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Precision mode"
  description="precision=true enables Shift+drag fine-grain mode — pointer sensitivity drops to 1/10th while Shift is held. Shift+Arrow always steps 10× regardless of this prop."
  usage={'<Slider bind:value={v} min={0} max={1} step={0.001} precision />'}
>
  <Field label="Fine value" description="Current value: {precisionVal.toFixed(3)}" labelAs="span">
    {#snippet children(control)}
      <Slider bind:value={precisionVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={1} step={0.001} precision />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Vertical"
  description='orientation="vertical" rotates the track (top = max, bottom = min). The parent must provide an explicit height.'
  usage={'<Slider bind:value={v} orientation="vertical" />'}
>
  <Field label="Volume" description="Current value: {verticalVal}" labelAs="span">
    {#snippet children(control)}
      <div class="vertical-demo">
        <Slider bind:value={verticalVal} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={100} step={1} orientation="vertical" />
      </div>
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Disabled"
  description="Prevents all pointer and keyboard interaction."
  usage={'<Slider value={42} disabled />'}
>
  <Field label="Step length" labelAs="span">
    {#snippet children(control)}
      <Slider value={42} id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} invalid={control.invalid} min={0} max={100} step={1} disabled />
    {/snippet}
  </Field>
</DemoSection>

<style>
  .vertical-demo {
    height: 100px;
    display: flex;
    align-items: stretch;
  }
</style>
