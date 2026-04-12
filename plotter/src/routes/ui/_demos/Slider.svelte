<script lang="ts">
  import Slider from '$lib/components/primitives/Slider.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
  let offsetVal = $state(0);
  let remainingVal = $state(35);
</script>

<DemoSection
  title="Default — line variant"
  description="Thin 2px line; accent fills the left side. Drop-in replacement for RangeSlider with the same min/max/step/value/oninput/onchange API."
  usage={'<Slider bind:value={v} min={1} max={100} step={1} />'}
>
  <ControlGroup label="Step length — {basic}">
    <Slider bind:value={basic} min={1} max={100} step={1} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Fractional step"
  description="A fractional step snaps values to the appropriate decimal precision automatically."
  usage={'<Slider bind:value={v} min={0} max={1} step={0.01} />'}
>
  <ControlGroup label="Opacity — {fractional}">
    <Slider bind:value={fractional} min={0} max={1} step={0.01} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Coarse step"
  description="Large step values snap to round numbers — useful for parameters with wide numeric ranges."
  usage={'<Slider bind:value={v} min={0} max={10000} step={100} />'}
>
  <ControlGroup label="Spawn attempts — {coarse}">
    <Slider bind:value={coarse} min={0} max={10000} step={100} />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Track variant"
  description="Thicker pill-shaped track. Pass a gradient prop (any CSS linear-gradient string) to use it as the track background — the same pattern used by the colour channel sliders."
  usage={`<Slider bind:value={v} variant="track" />
<Slider bind:value={v} variant="track" gradient={gradientCss} />`}
>
  <ControlGroup label="Brightness — {track}">
    <Slider bind:value={track} min={0} max={100} step={1} variant="track" />
  </ControlGroup>
  <ControlGroup label="Hue — {Math.round(track * 3.6)}°">
    <Slider
      bind:value={track}
      min={0}
      max={100}
      step={1}
      variant="track"
      gradient={gradientHueStrip()}
    />
  </ControlGroup>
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
  <ControlGroup label="Width — {rangeLow} to {rangeHigh}">
    <Slider
      range
      bind:valueLow={rangeLow}
      bind:valueHigh={rangeHigh}
      min={0}
      max={100}
      step={1}
    />
  </ControlGroup>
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
  <ControlGroup label="Quality — {marked}">
    <Slider
      bind:value={marked}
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
  </ControlGroup>
</DemoSection>

<DemoSection
  title='origin="center"'
  description="Fill extends outward from the midpoint (50% of the range). Ideal for offset or deviation values where 0 is the neutral point, such as weight, balance, or pan."
  usage={'<Slider bind:value={v} min={-100} max={100} step={1} origin="center" />'}
>
  <ControlGroup label="Weight — {offsetVal}">
    <Slider bind:value={offsetVal} min={-100} max={100} step={1} origin="center" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title='origin="end"'
  description="Fill extends from the thumb toward the end of the track. Useful for representing remaining capacity or an inverse quantity."
  usage={'<Slider bind:value={v} min={0} max={100} step={1} origin="end" />'}
>
  <ControlGroup label="Remaining — {remainingVal}%">
    <Slider bind:value={remainingVal} min={0} max={100} step={1} origin="end" />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Precision mode"
  description="precision=true enables Shift+drag fine-grain mode — pointer sensitivity drops to 1/10th while Shift is held. Shift+Arrow always steps 10× regardless of this prop."
  usage={'<Slider bind:value={v} min={0} max={1} step={0.001} precision />'}
>
  <ControlGroup label="Fine value — {precisionVal.toFixed(3)}">
    <Slider bind:value={precisionVal} min={0} max={1} step={0.001} precision />
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Vertical"
  description={'orientation="vertical" rotates the track (top = max, bottom = min). The parent must provide an explicit height.'}
  usage={'<Slider bind:value={v} orientation="vertical" />'}
>
  <ControlGroup label="Volume — {verticalVal}">
    <div class="vertical-demo">
      <Slider bind:value={verticalVal} min={0} max={100} step={1} orientation="vertical" />
    </div>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="Prevents all pointer and keyboard interaction."
  usage={'<Slider value={42} disabled />'}
>
  <ControlGroup label="Step length">
    <Slider value={42} min={0} max={100} step={1} disabled />
  </ControlGroup>
</DemoSection>

<style>
  .vertical-demo {
    height: 100px;
    display: flex;
    align-items: stretch;
  }
</style>
