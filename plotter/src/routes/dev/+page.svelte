<script lang="ts">
  import { dev } from '$app/environment';
  import { onMount } from 'svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import RangeSlider from '$lib/components/primitives/RangeSlider.svelte';
  import CollapsibleSection from '$lib/components/primitives/CollapsibleSection.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import DropdownSelect from '$lib/components/primitives/DropdownSelect.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';
  import ToggleButton from '$lib/components/primitives/ToggleButton.svelte';
  import ColorSelector from '$lib/components/primitives/ColorSelector.svelte';
  import { parseColorToHex } from '$color/convert.js';

  // Reactive state for live demos
  let stepLength = $state(40);
  let maxWidth = $state(100);
  let spawnAttempts = $state(5000);
  let renderMode = $state('superBlocks');
  let fieldType = $state('perlin');
  let visionActive = $state(false);
  let visionType = $state('protanopia');
  let panelWidth = $state(300);

  // Color picker demo state
  let editableHex = $state('#3b82f6');
  let comboHex = $state('#e94560');

  let panelEl: HTMLElement | undefined = $state();

  onMount(() => {
    if (!panelEl) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) panelWidth = Math.round(entry.contentRect.width);
    });
    observer.observe(panelEl);
    return () => observer.disconnect();
  });

  const renderModes = [
    { value: 'superBlocks', label: 'Super Blocks' },
    { value: 'outline', label: 'Outline' },
    { value: 'softShapes', label: 'Soft Shapes' },
    { value: 'dots', label: 'Dots' },
  ];

  const fieldTypes = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'vortex', label: 'Vortex' },
    { value: 'spiral', label: 'Spiral' },
  ];

  const visionTypes = [
    { value: 'protanopia', label: 'Protanopia' },
    { value: 'deuteranopia', label: 'Deuteranopia' },
    { value: 'tritanopia', label: 'Tritanopia' },
  ];
</script>

{#if dev}
  <div class="page">
    <div class="page-header">
      <h1>Component Showcase</h1>
      <p>
        Drag the right edge of the panel to resize it. Components respond to the available width
        exactly as they will in the real sidebar.
      </p>
    </div>

    <div class="layout">
      <!-- Resizable panel — simulates the real sidebar -->
      <div class="panel" bind:this={panelEl}>
        <div class="panel-header">
          <span class="panel-label">Sidebar panel</span>
          <span class="panel-width">{panelWidth}px</span>
        </div>

        <div class="panel-content">

          <!-- Buttons -->
          <CollapsibleSection title="Buttons">
            <SidebarCard>
              <ControlGroup label="Default">
                <Button onclick={() => {}}>Click me</Button>
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Full width">
                <Button variant="full" onclick={() => {}}>Full width button</Button>
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Disabled">
                <Button disabled>Disabled</Button>
              </ControlGroup>
            </SidebarCard>
          </CollapsibleSection>

          <!-- Sliders -->
          <CollapsibleSection title="Sliders">
            <SidebarCard>
              <ControlGroup label="Step length — {stepLength}">
                <RangeSlider bind:value={stepLength} min={1} max={20} step={1} />
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Max width — {maxWidth}">
                <RangeSlider bind:value={maxWidth} min={5} max={200} step={1} />
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Spawn attempts — {spawnAttempts}">
                <RangeSlider bind:value={spawnAttempts} min={100} max={10000} step={100} />
              </ControlGroup>
            </SidebarCard>
          </CollapsibleSection>

          <!-- Dropdowns -->
          <CollapsibleSection title="Dropdowns">
            <SidebarCard>
              <ControlGroup label="Render mode (default — full width)">
                <DropdownSelect bind:value={renderMode} options={renderModes} />
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Field type (default — full width)">
                <DropdownSelect bind:value={fieldType} options={fieldTypes} />
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Compact — inline use inside ToggleButton">
                <div class="inline-row">
                  <span class="inline-label">Mode</span>
                  <DropdownSelect bind:value={renderMode} options={renderModes} variant="compact" />
                </div>
              </ControlGroup>
            </SidebarCard>
          </CollapsibleSection>

          <!-- ToggleButton -->
          <CollapsibleSection title="Toggle Button">
            <SidebarCard>
              <ControlGroup label="Inactive">
                <ToggleButton label="Vision" active={false} />
              </ControlGroup>
              <CardDivider />
              <ControlGroup label="Active with inline compact select">
                <ToggleButton label="Vision" bind:active={visionActive}>
                  <DropdownSelect
                    bind:value={visionType}
                    options={visionTypes}
                    variant="compact"
                  />
                </ToggleButton>
              </ControlGroup>
            </SidebarCard>
          </CollapsibleSection>

          <!-- Color Picker -->
          <CollapsibleSection title="Color Picker">
            <SidebarCard>
              <ControlGroup label="Readonly swatch">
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
              <CardDivider />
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
          </CollapsibleSection>

          <!-- CollapsibleSection nesting -->
          <CollapsibleSection title="Collapsed by default" collapsed={true}>
            <SidebarCard>
              <p class="note">This section starts collapsed. Click the header to expand.</p>
            </SidebarCard>
          </CollapsibleSection>

        </div>
      </div>

      <!-- Description column -->
      <div class="descriptions">
        <h2>Notes</h2>
        <ul>
          <li><strong>Sliders</strong> fill available width (<code>width: 100%</code>). Drag the panel edge to see them reflow.</li>
          <li><strong>Full-width button</strong> fills the container — as intended for primary actions.</li>
          <li><strong>Dropdown default</strong> = full-width bordered select for sidebar controls.</li>
          <li><strong>Dropdown compact</strong> = borderless inline select for use inside ToggleButton.</li>
          <li><strong>ToggleButton</strong> expands horizontally to reveal controls + an "Off" button.</li>
        </ul>
      </div>
    </div>
  </div>
{:else}
  <p style="padding: 2rem; color: var(--text-muted)">Not available in production.</p>
{/if}

<style>
  .page {
    padding: 32px;
    display: flex;
    flex-direction: column;
    gap: 24px;
    min-height: 100vh;
    background: var(--bg-neutral);
  }

  .page-header h1 {
    font-size: 18px;
    font-weight: 600;
    margin-bottom: 4px;
  }

  .page-header p {
    font-size: 12px;
    color: var(--text-muted);
    max-width: 480px;
  }

  .layout {
    display: flex;
    align-items: flex-start;
    gap: 32px;
  }

  /* The resizable panel — simulates the real sidebar */
  .panel {
    width: 300px;
    min-width: 180px;
    max-width: 520px;
    resize: horizontal;
    overflow: auto;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    flex-shrink: 0;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px 8px;
    border-bottom: 1px solid var(--border-light);
    position: sticky;
    top: 0;
    background: var(--bg);
    z-index: 1;
  }

  .panel-label {
    font-size: 11px;
    font-weight: 500;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .panel-width {
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--accent);
  }

  .panel-content {
    padding: 16px 14px;
    display: flex;
    flex-direction: column;
  }

  /* Description column */
  .descriptions {
    flex: 1;
    max-width: 360px;
  }

  .descriptions h2 {
    font-size: 13px;
    font-weight: 600;
    margin-bottom: 12px;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .descriptions ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .descriptions li {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.6;
    padding-left: 12px;
    border-left: 2px solid var(--border);
  }

  .descriptions strong {
    color: var(--text);
  }

  .descriptions code {
    font-family: var(--font-mono);
    font-size: 11px;
    background: var(--bg-neutral);
    padding: 1px 4px;
    border-radius: 3px;
  }

  /* Inline row for compact dropdown demo */
  .inline-row {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
  }

  .inline-row :global(.dropdown-select.compact) {
    border: none;
  }

  .inline-label {
    padding: 6px 10px;
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--text-muted);
    white-space: nowrap;
  }

  .note {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.5;
  }

</style>
