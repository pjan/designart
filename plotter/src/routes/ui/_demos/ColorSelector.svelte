<script lang="ts">
  import ColorSelector from '$lib/components/primitives/ColorSelector.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';
  import { parseColorToHex } from '$color/convert.js';

  let editableHex = $state('#3b82f6');
  let comboHex = $state('#e94560');
</script>

<SidebarCard>
  <ControlGroup label="Readonly">
    <ColorSelector hex="#e94560" readonly />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Editable — {editableHex}">
    <ColorSelector
      hex={editableHex}
      parse={parseColorToHex}
      onchange={(h) => (editableHex = h)}
    />
  </ControlGroup>
</SidebarCard>

<SidebarCard>
  <ControlGroup label="Picker only — {comboHex}">
    <ColorSelector
      hex={comboHex}
      parse={parseColorToHex}
      onchange={(h) => (comboHex = h)}
      picker
      format="oklch"
    />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Eyedropper only — {comboHex}">
    <ColorSelector
      hex={comboHex}
      parse={parseColorToHex}
      onchange={(h) => (comboHex = h)}
      eyedropper
    />
  </ControlGroup>
  <CardDivider />
  <ControlGroup label="Both — {comboHex}">
    <ColorSelector
      hex={comboHex}
      parse={parseColorToHex}
      onchange={(h) => (comboHex = h)}
      picker
      eyedropper
      format="oklch"
    />
  </ControlGroup>
</SidebarCard>
