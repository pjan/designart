<script lang="ts">
  import ColorSelector from '$lib/components/primitives/ColorSelector.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import DemoSection from '../_DemoSection.svelte';
  import { parseColorToHex } from '$color/convert.js';

  let editableHex = $state('#3b82f6');
  let pickerHex = $state('#e94560');
  let eyeHex = $state('#16a34a');
  let bothHex = $state('#7c3aed');
</script>

<DemoSection
  title="Readonly"
  description="Displays the hex value as text. Clicking the swatch or text copies it to the clipboard."
  usage={'<ColorSelector hex={color} readonly />'}
>
  <Field label="Background" labelAs="span">
    {#snippet children(control)}
      <ColorSelector hex="#e94560" id={control.id} aria-labelledby={control.labelId} aria-describedby={control.describedBy} readonly />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Editable"
  description="The text input accepts any CSS color string. parse resolves it to hex on commit; invalid input is rejected and reverts."
  usage={`<ColorSelector
  hex={color}
  parse={parseColorToHex}
  onchange={(h) => (color = h)}
/>`}
>
  <Field label="Background" description="Current color: {editableHex}" labelAs="span">
    {#snippet children(control)}
      <ColorSelector
        hex={editableHex}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        parse={parseColorToHex}
        onchange={(h) => (editableHex = h)}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="With overlay picker"
  description="The picker prop adds a sliders button that opens a full-featured color picker popover. format sets its default mode (OKLCH, HEX, RGB, HSL, LCH, LAB)."
  usage={`<ColorSelector
  hex={color}
  parse={parseColorToHex}
  onchange={(h) => (color = h)}
  picker
  format="oklch"
/>`}
>
  <Field label="Stroke" description="Current color: {pickerHex}" labelAs="span">
    {#snippet children(control)}
      <ColorSelector
        hex={pickerHex}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        parse={parseColorToHex}
        onchange={(h) => (pickerHex = h)}
        picker
        format="oklch"
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="With screen eyedropper"
  description="The eyedropper prop adds a crosshair button that invokes the native EyeDropper API. The button is rendered disabled when the browser does not support it."
  usage={`<ColorSelector
  hex={color}
  parse={parseColorToHex}
  onchange={(h) => (color = h)}
  eyedropper
/>`}
>
  <Field label="Stroke" description="Current color: {eyeHex}" labelAs="span">
    {#snippet children(control)}
      <ColorSelector
        hex={eyeHex}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        parse={parseColorToHex}
        onchange={(h) => (eyeHex = h)}
        eyedropper
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="With both"
  description="Both buttons can be shown simultaneously. The eyedropper appears first (direct capture from screen), followed by the overlay picker."
  usage={`<ColorSelector
  hex={color}
  parse={parseColorToHex}
  onchange={(h) => (color = h)}
  picker
  eyedropper
  format="oklch"
/>`}
>
  <Field label="Stroke" description="Current color: {bothHex}" labelAs="span">
    {#snippet children(control)}
      <ColorSelector
        hex={bothHex}
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        parse={parseColorToHex}
        onchange={(h) => (bothHex = h)}
        picker
        eyedropper
        format="oklch"
      />
    {/snippet}
  </Field>
</DemoSection>
