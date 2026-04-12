<script lang="ts">
  import ColorSelector from '$lib/components/primitives/ColorSelector.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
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
  <ControlGroup label="Background">
    <ColorSelector hex="#e94560" readonly />
  </ControlGroup>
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
  <ControlGroup label="Background — {editableHex}">
    <ColorSelector
      hex={editableHex}
      parse={parseColorToHex}
      onchange={(h) => (editableHex = h)}
    />
  </ControlGroup>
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
  <ControlGroup label="Stroke — {pickerHex}">
    <ColorSelector
      hex={pickerHex}
      parse={parseColorToHex}
      onchange={(h) => (pickerHex = h)}
      picker
      format="oklch"
    />
  </ControlGroup>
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
  <ControlGroup label="Stroke — {eyeHex}">
    <ColorSelector
      hex={eyeHex}
      parse={parseColorToHex}
      onchange={(h) => (eyeHex = h)}
      eyedropper
    />
  </ControlGroup>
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
  <ControlGroup label="Stroke — {bothHex}">
    <ColorSelector
      hex={bothHex}
      parse={parseColorToHex}
      onchange={(h) => (bothHex = h)}
      picker
      eyedropper
      format="oklch"
    />
  </ControlGroup>
</DemoSection>
