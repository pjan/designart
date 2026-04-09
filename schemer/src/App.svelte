<script lang="ts">
  import { store } from './lib/store.svelte.js';
  import { viewState } from './lib/view-state.svelte.js';
  import {
    serializeState,
    deserializeState,
    applyStateToStore,
    writeHash,
  } from './lib/url-state.js';
  import { history } from './lib/history.js';
  import { COPY_TOAST_DURATION_MS } from '$constants';
  import type { OverlayReference, OverlayRole } from './lib/ui/contrast-overlay.js';
  import {
    buildCssExport,
    buildJsonExport,
    buildTailwindExport,
    buildDtcgExport,
  } from './lib/export-utils.js';
  import PaletteGrid from './lib/components/app/PaletteGrid.svelte';
  import Sidebar from './lib/components/app/Sidebar.svelte';
  import DetailPanel from './lib/components/app/DetailPanel.svelte';
  import Button from './lib/components/primitives/Button.svelte';
  import ToggleButton from './lib/components/primitives/ToggleButton.svelte';
  import DropdownSelect from './lib/components/primitives/DropdownSelect.svelte';
  import { ICON_VISION, ICON_CONTRAST } from './lib/icons.js';

  const CVD_OPTIONS = [
    { value: 'protanomaly', label: 'Protanomaly (red-weak)' },
    { value: 'protanopia', label: 'Protanopia (red-blind)' },
    { value: 'deuteranomaly', label: 'Deuteranomaly (green-weak)' },
    { value: 'deuteranopia', label: 'Deuteranopia (green-blind)' },
    { value: 'tritanomaly', label: 'Tritanomaly (blue-weak)' },
    { value: 'tritanopia', label: 'Tritanopia (blue-blind)' },
    { value: 'achromatomaly', label: 'Achromatomaly (color-weak)' },
    { value: 'achromatopsia', label: 'Achromatopsia (color-blind)' },
  ];

  const CONTRAST_REF_OPTIONS = [
    { value: 'level-0', label: 'Level 0' },
    { value: 'level-1000', label: 'Level 1000' },
    { value: 'selected', label: 'Selected' },
    { value: 'white', label: 'White' },
    { value: 'black', label: 'Black' },
  ];

  const CONTRAST_ROLE_OPTIONS = [
    { value: 'foreground', label: 'Foreground' },
    { value: 'background', label: 'Background' },
  ];

  // ── URL state ──
  // Load on mount
  const initialState = deserializeState(location.hash);
  if (initialState) {
    applyStateToStore(store, initialState, () => store.nextHueId());
  }

  // Derived serialization: Svelte tracks every store field serializeState reads.
  // No manual field enumeration — adding a new serializable field is self-maintaining.
  const serialized = $derived(serializeState(store));

  $effect(() => {
    if (!serialized) return;
    writeHash(serialized);
    history.push(serialized);
  });

  // Undo/redo keyboard shortcuts
  function handleKeydown(e: KeyboardEvent) {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    if (e.key === 'z' && !e.shiftKey && history.canUndo) {
      e.preventDefault();
      history.undo(store, () => store.nextHueId());
    } else if (((e.key === 'z' && e.shiftKey) || e.key === 'y') && history.canRedo) {
      e.preventDefault();
      history.redo(store, () => store.nextHueId());
    }
  }

  // Vision simulation state
  let cvdClass = $derived(viewState.visionActive ? `cvd-${viewState.cvdType}` : '');

  let copyCssLabel = $state('Copy CSS');
  let copyJsonLabel = $state('Copy JSON');
  let copyTailwindLabel = $state('Copy Tailwind');
  let copyDtcgLabel = $state('Copy DTCG');

  function copyCss() {
    navigator.clipboard.writeText(buildCssExport(store.palette, store.bgLight, store.bgDark));
    copyCssLabel = 'Copied!';
    setTimeout(() => {
      copyCssLabel = 'Copy CSS';
    }, COPY_TOAST_DURATION_MS);
  }

  function copyJson() {
    navigator.clipboard.writeText(buildJsonExport(store.palette, store.bgLight, store.bgDark));
    copyJsonLabel = 'Copied!';
    setTimeout(() => {
      copyJsonLabel = 'Copy JSON';
    }, COPY_TOAST_DURATION_MS);
  }

  function copyTailwind() {
    navigator.clipboard.writeText(buildTailwindExport(store.palette));
    copyTailwindLabel = 'Copied!';
    setTimeout(() => {
      copyTailwindLabel = 'Copy Tailwind';
    }, COPY_TOAST_DURATION_MS);
  }

  function copyDtcg() {
    navigator.clipboard.writeText(buildDtcgExport(store.palette));
    copyDtcgLabel = 'Copied!';
    setTimeout(() => {
      copyDtcgLabel = 'Copy DTCG';
    }, COPY_TOAST_DURATION_MS);
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- SVG filters for color vision deficiency simulation -->
<svg xmlns="http://www.w3.org/2000/svg" class="svg-filters">
  <defs>
    <filter id="cvd-protanopia" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.152286 1.052583 -0.204868 0 0 0.114503 0.786281 0.099216 0 0 -0.003882 -0.048116 1.051998 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-protanomaly" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.385450 0.769005 -0.154455 0 0 0.100526 0.829802 0.069673 0 0 -0.007442 -0.022190 1.029632 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-deuteranopia" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.367322 0.860646 -0.227968 0 0 0.280085 0.672501 0.047413 0 0 -0.011820 0.042940 0.968881 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-deuteranomaly" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.498864 0.674741 -0.173604 0 0 0.205199 0.754872 0.039929 0 0 -0.011131 0.030969 0.980162 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-tritanopia" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="1.255528 -0.076749 -0.178779 0 0 -0.078411 0.930809 0.147602 0 0 0.004733 0.691367 0.303900 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-tritanomaly" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="1.104996 -0.046633 -0.058363 0 0 -0.032137 0.971635 0.060503 0 0 0.001336 0.317922 0.680742 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-achromatopsia" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"
      />
    </filter>
    <filter id="cvd-achromatomaly" color-interpolation-filters="linearRGB">
      <feColorMatrix
        type="matrix"
        values="0.618 0.320 0.062 0 0 0.163 0.775 0.062 0 0 0.163 0.320 0.516 0 0 0 0 0 1 0"
      />
    </filter>
  </defs>
</svg>

<!-- Top Bar -->
<div class="topbar">
  <div class="topbar-left">
    <span class="topbar-title">Schemer</span>
  </div>
  <div class="topbar-right">
    <ToggleButton label="Vision" icon={ICON_VISION} bind:active={viewState.visionActive}>
      <DropdownSelect
        value={viewState.cvdType}
        options={CVD_OPTIONS}
        variant="compact"
        onchange={(v) => {
          viewState.cvdType = v;
        }}
      />
    </ToggleButton>
    <ToggleButton
      label="Contrast"
      icon={ICON_CONTRAST}
      bind:active={viewState.contrastOverlay.active}
    >
      <span class="toggle-label">of</span>
      <DropdownSelect
        value={viewState.contrastOverlay.reference}
        options={CONTRAST_REF_OPTIONS}
        variant="compact"
        onchange={(v) => {
          viewState.contrastOverlay.reference = v as OverlayReference;
        }}
      />
      <span class="toggle-label">as</span>
      <DropdownSelect
        value={viewState.contrastOverlay.role}
        options={CONTRAST_ROLE_OPTIONS}
        variant="compact"
        onchange={(v) => {
          viewState.contrastOverlay.role = v as OverlayRole;
        }}
      />
    </ToggleButton>
    <Button onclick={copyCss}>{copyCssLabel}</Button>
    <Button onclick={copyJson}>{copyJsonLabel}</Button>
    <Button onclick={copyTailwind}>{copyTailwindLabel}</Button>
    <Button onclick={copyDtcg}>{copyDtcgLabel}</Button>
  </div>
</div>

<svelte:boundary>
  <div class="app {cvdClass}">
    <!-- Sidebar -->
    <Sidebar />

    <!-- Palette Panel -->
    <div class="palette-panel">
      <div class="palette-header">
        <div class="palette-title">Palette</div>
        <div class="palette-stats">
          gray + {store.palette.rows.filter((r) => !r.isGray).length} hues | APCA step: {store.palette.stepLc.toFixed(
            1,
          )} | Total: {store.palette.totalLc.toFixed(1)} | Midpoint: {store.palette.midpointLc.toFixed(
            1,
          )}
        </div>
      </div>
      <div id="palette-grid">
        <PaletteGrid />
      </div>
    </div>

    <!-- Detail Panel -->
    <DetailPanel />
  </div>

  {#snippet failed(error, reset)}
    <div class="error-boundary">
      <p class="error-message">Something went wrong: {(error as Error).message}</p>
      <button class="error-reset" onclick={reset}>Reset</button>
    </div>
  {/snippet}
</svelte:boundary>

<style>
  .svg-filters {
    position: absolute;
    width: 0;
    height: 0;
  }

  /* --- Top Bar --- */

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 48px;
    padding: 0 20px;
    border-bottom: 1px solid var(--border);
    background: var(--bg);
    position: sticky;
    top: 0;
    z-index: 100;
  }

  .topbar-title {
    font-family: var(--font-serif);
    font-size: 18px;
    font-weight: 500;
    color: var(--text);
  }

  .topbar-right {
    display: flex;
    gap: 8px;
  }

  /* --- Main layout --- */

  .app {
    display: flex;
    min-height: calc(100vh - 48px);
    min-width: 1100px;
    align-items: stretch;
  }

  /* --- CVD filter classes --- */

  :global(.app.cvd-protanopia) {
    filter: url(#cvd-protanopia);
  }
  :global(.app.cvd-protanomaly) {
    filter: url(#cvd-protanomaly);
  }
  :global(.app.cvd-deuteranopia) {
    filter: url(#cvd-deuteranopia);
  }
  :global(.app.cvd-deuteranomaly) {
    filter: url(#cvd-deuteranomaly);
  }
  :global(.app.cvd-tritanopia) {
    filter: url(#cvd-tritanopia);
  }
  :global(.app.cvd-tritanomaly) {
    filter: url(#cvd-tritanomaly);
  }
  :global(.app.cvd-achromatopsia) {
    filter: url(#cvd-achromatopsia);
  }
  :global(.app.cvd-achromatomaly) {
    filter: url(#cvd-achromatomaly);
  }

  /* --- Palette Panel --- */

  .palette-panel {
    flex-shrink: 0;
    position: sticky;
    top: 48px;
    padding: 16px 20px;
    border-right: 1px solid var(--border-light);
    max-height: calc(100vh - 48px);
    overflow-y: auto;
  }

  .palette-header {
    margin-bottom: 12px;
  }

  .palette-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 2px;
  }

  .palette-stats {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-muted);
  }

  /* --- Responsive --- */

  @media (max-width: 800px) {
    .app {
      flex-direction: column;
    }
  }

  /* --- Error boundary --- */

  .error-boundary {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    min-height: calc(100vh - 48px);
    padding: 40px;
    text-align: center;
  }

  .error-message {
    font-family: var(--font-mono);
    font-size: 13px;
    color: var(--text-muted);
    max-width: 480px;
  }

  .error-reset {
    padding: 8px 20px;
    font-size: 13px;
    font-weight: 500;
    color: var(--text);
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    cursor: pointer;
  }

  .error-reset:hover {
    background: var(--bg-hover);
  }
</style>
