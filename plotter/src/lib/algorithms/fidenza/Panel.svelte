<script lang="ts">
  import CollapsibleSection from '$lib/components/primitives/CollapsibleSection.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import {
    type FidenzaParams,
    type FieldLayer,
    FIELD_TYPES,
    FIELD_TYPE_SCHEMA,
    FIDENZA_PARAM_SCHEMA,
    createDefaultLayer,
  } from '$lib/algorithms/fidenza/params.ts';
  import { compileFormula } from '$lib/flowfield/formula.ts';
  import FormulaPickerModal from '$lib/flowfield/FormulaPickerModal.svelte';
  import { getAllPalettes } from '$lib/core/palettes.ts';
  import { downloadPng } from '$lib/core/export.ts';

  let {
    store,
    onRegenerate,
    canRegenerate = true,
    onExportSvg = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: FidenzaParams;
    onRegenerate: () => void;
    canRegenerate?: boolean;
    onExportSvg?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const palettes = getAllPalettes();

  const renderModeOptions: Array<{ value: FidenzaParams['renderMode']; label: string }> = [
    { value: 'superBlocks', label: 'Super Blocks' },
    { value: 'outline', label: 'Outline' },
    { value: 'softShapes', label: 'Soft Shapes' },
    { value: 'dots', label: 'Dots' },
    { value: 'flowField', label: 'Flow Field (debug)' },
  ];

  const textureOptions: Array<{ value: FidenzaParams['texture']; label: string }> = [
    { value: 'none', label: 'None' },
    { value: 'paper', label: 'Paper' },
    { value: 'canvas', label: 'Canvas' },
    { value: 'filmGrain', label: 'Film Grain' },
    { value: 'halftone', label: 'Halftone' },
    { value: 'vignette', label: 'Vignette' },
    { value: 'worn', label: 'Worn' },
    { value: 'concrete', label: 'Concrete' },
    { value: 'risograph', label: 'Risograph' },
    { value: 'watercolor', label: 'Watercolor' },
    { value: 'mezzotint', label: 'Mezzotint' },
    { value: 'scanlines', label: 'Scanlines' },
  ];

  const fieldTypeOptions = FIELD_TYPES.map((t) => ({
    value: t,
    label: FIELD_TYPE_SCHEMA[t] ? fieldTypeLabel(t) : t,
  }));

  function fieldTypeLabel(type: (typeof FIELD_TYPES)[number]): string {
    const labels: Record<(typeof FIELD_TYPES)[number], string> = {
      perlin: 'Perlin Noise',
      curl: 'Curl Noise',
      vortex: 'Vortex',
      spiral: 'Spiral',
      sinusoidal: 'Sinusoidal',
      dipole: 'Dipole',
      perlinVortex: 'Perlin + Vortex',
      domainWarp: 'Domain Warp',
      streamFunction: 'Stream Function',
      ridged: 'Ridged Noise',
      cylinder: 'Cylinder Flow',
      beltrami: 'Beltrami',
      custom: 'Custom Formula',
      constant: 'Constant Angle',
    };
    return labels[type];
  }

  let formulaPickerLayer = $state<FieldLayer | null>(null);

  function formulaError(formula: string): string | null {
    if (!formula.trim()) return null;
    return compileFormula(formula) === null ? 'Syntax error — check formula' : null;
  }

  function randomiseSeed() {
    store.seed = Math.floor(Math.random() * FIDENZA_PARAM_SCHEMA.seed.max);
  }

  const collisionModeOptions: Array<{ value: FidenzaParams['collisionMode']; label: string }> = [
    { value: 'noOverlap', label: 'No Overlap' },
    { value: 'relaxed', label: 'Relaxed' },
    { value: 'anywhereGoes', label: 'Anything Goes' },
  ];

  function addLayer() {
    store.fieldLayers = [...store.fieldLayers, createDefaultLayer('perlin')];
  }

  function removeLayer(index: number) {
    store.fieldLayers = store.fieldLayers.filter((_, i) => i !== index);
  }

  function changeLayerType(layer: FieldLayer, newType: (typeof FIELD_TYPES)[number]) {
    const defaults = createDefaultLayer(newType);
    // Preserve weight, update everything else
    Object.assign(layer, defaults);
    // Trigger reactivity on the array
    store.fieldLayers = [...store.fieldLayers];
  }

  function handleExportPng() {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (canvas) downloadPng(canvas, `fidenza-${store.seed}`);
  }
</script>

{#if store.exploreSeed != null && onSwitchToExplore}
  <div class="explore-banner">
    <span class="explore-banner-seed">Explore seed: <code>{store.exploreSeed}</code></span>
    <Button onclick={onSwitchToExplore}>Back to Explore</Button>
  </div>
{/if}

<!-- ─── Seed ─────────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Seed">
  <SidebarCard>
    <ControlGroup label="Seed value">
      <ButtonGroup fullWidth>
        <NumberInput
          bind:value={store.seed}
          min={FIDENZA_PARAM_SCHEMA.seed.min}
          max={FIDENZA_PARAM_SCHEMA.seed.max}
          step={1}
        />
        <Button onclick={randomiseSeed}>Randomise</Button>
      </ButtonGroup>
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Flow Field ────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Flow Field">
  {#each store.fieldLayers as layer, i (i)}
    <SidebarCard>
      <ControlGroup label="Field type">
        <Select
          value={layer.type}
          options={fieldTypeOptions}
          onchange={(v) => changeLayerType(layer, v)}
        />
      </ControlGroup>

      <ControlGroup label="Weight — {layer.weight.toFixed(2)}">
        <Slider bind:value={layer.weight} min={-3} max={3} step={0.05} />
      </ControlGroup>

      {#each Object.entries(FIELD_TYPE_SCHEMA[layer.type]) as [param, meta] (param)}
        <ControlGroup label="{meta.label} — {((layer as unknown as Record<string, number>)[param] ?? 0).toFixed(4)}">
          <Slider
            bind:value={(layer as unknown as Record<string, number>)[param]}
            min={meta.min}
            max={meta.max}
            step={meta.step}
          />
        </ControlGroup>
      {/each}

      {#if layer.type === 'custom'}
        <ControlGroup label="Formula">
          <textarea
            class="formula-textarea"
            bind:value={layer.formula}
            placeholder="sin(x * 0.01) + cos(y * 0.008)"
            spellcheck="false"
          ></textarea>
          {#if formulaError(layer.formula ?? '')}
            <span class="formula-error">{formulaError(layer.formula ?? '')}</span>
          {/if}
          <div class="formula-hint">x, y, sin, cos, tan, atan2, sqrt, abs, pow, log, exp, noise, dist, PI, TWO_PI, HALF_PI</div>
        </ControlGroup>
        <div class="remove-row">
          <Button onclick={() => { formulaPickerLayer = layer; }}>Browse presets…</Button>
        </div>
      {/if}

      {#if store.fieldLayers.length > 1}
        <div class="remove-row">
          <Button onclick={() => removeLayer(i)}>Remove layer</Button>
        </div>
      {/if}
    </SidebarCard>
  {/each}

  <div class="add-row">
    <Button variant="full" onclick={addLayer}>Add layer</Button>
  </div>
</CollapsibleSection>

<!-- ─── Curves ────────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Curves">
  <SidebarCard>
    <ControlGroup label="Step length — {store.stepLength}">
      <Slider bind:value={store.stepLength} min={FIDENZA_PARAM_SCHEMA.stepLength.min} max={FIDENZA_PARAM_SCHEMA.stepLength.max} step={FIDENZA_PARAM_SCHEMA.stepLength.step} />
    </ControlGroup>
    <ControlGroup label="Angle divisor — {store.angleDivisor === 0 ? 'off' : store.angleDivisor}">
      <Slider bind:value={store.angleDivisor} min={FIDENZA_PARAM_SCHEMA.angleDivisor.min} max={FIDENZA_PARAM_SCHEMA.angleDivisor.max} step={FIDENZA_PARAM_SCHEMA.angleDivisor.step} />
    </ControlGroup>
    <ControlGroup label="Max steps — {store.maxSteps}">
      <Slider bind:value={store.maxSteps} min={FIDENZA_PARAM_SCHEMA.maxSteps.min} max={FIDENZA_PARAM_SCHEMA.maxSteps.max} step={FIDENZA_PARAM_SCHEMA.maxSteps.step} />
    </ControlGroup>
    <CardDivider />
    <ControlGroup label="Uniform width">
      <ToggleSwitch bind:checked={store.uniformWidth} />
    </ControlGroup>
    {#if store.uniformWidth}
      <ControlGroup label="Uniform width value — {store.uniformWidthValue}">
        <Slider bind:value={store.uniformWidthValue} min={FIDENZA_PARAM_SCHEMA.uniformWidthValue.min} max={FIDENZA_PARAM_SCHEMA.uniformWidthValue.max} step={FIDENZA_PARAM_SCHEMA.uniformWidthValue.step} />
      </ControlGroup>
    {:else}
      <ControlGroup label="Min width — {store.minWidth}">
        <Slider bind:value={store.minWidth} min={FIDENZA_PARAM_SCHEMA.minWidth.min} max={FIDENZA_PARAM_SCHEMA.minWidth.max} step={FIDENZA_PARAM_SCHEMA.minWidth.step} />
      </ControlGroup>
      <ControlGroup label="Max width — {store.maxWidth}">
        <Slider bind:value={store.maxWidth} min={FIDENZA_PARAM_SCHEMA.maxWidth.min} max={FIDENZA_PARAM_SCHEMA.maxWidth.max} step={FIDENZA_PARAM_SCHEMA.maxWidth.step} />
      </ControlGroup>
      <ControlGroup label="Width skew — {store.widthSkew.toFixed(1)}">
        <Slider bind:value={store.widthSkew} min={FIDENZA_PARAM_SCHEMA.widthSkew.min} max={FIDENZA_PARAM_SCHEMA.widthSkew.max} step={FIDENZA_PARAM_SCHEMA.widthSkew.step} />
      </ControlGroup>
    {/if}
    <CardDivider />
    <ControlGroup label="Collision mode">
      <Select bind:value={store.collisionMode} options={collisionModeOptions} />
    </ControlGroup>
    {#if store.collisionMode === 'noOverlap'}
      <ControlGroup label="Collision margin — {store.collisionMargin}">
        <Slider bind:value={store.collisionMargin} min={FIDENZA_PARAM_SCHEMA.collisionMargin.min} max={FIDENZA_PARAM_SCHEMA.collisionMargin.max} step={FIDENZA_PARAM_SCHEMA.collisionMargin.step} />
      </ControlGroup>
    {/if}
    <CardDivider />
    <ControlGroup label="Square chunks">
      <ToggleSwitch bind:checked={store.squareChunks} />
    </ControlGroup>
    {#if !store.squareChunks}
      <ControlGroup label="Chunk min length — {store.chunkMinLen}">
        <Slider bind:value={store.chunkMinLen} min={FIDENZA_PARAM_SCHEMA.chunkMinLen.min} max={FIDENZA_PARAM_SCHEMA.chunkMinLen.max} step={FIDENZA_PARAM_SCHEMA.chunkMinLen.step} />
      </ControlGroup>
      <ControlGroup label="Chunk max length — {store.chunkMaxLen}">
        <Slider bind:value={store.chunkMaxLen} min={FIDENZA_PARAM_SCHEMA.chunkMaxLen.min} max={FIDENZA_PARAM_SCHEMA.chunkMaxLen.max} step={FIDENZA_PARAM_SCHEMA.chunkMaxLen.step} />
      </ControlGroup>
      <ControlGroup label="Chunk skew — {store.chunkSkew.toFixed(1)}">
        <Slider bind:value={store.chunkSkew} min={FIDENZA_PARAM_SCHEMA.chunkSkew.min} max={FIDENZA_PARAM_SCHEMA.chunkSkew.max} step={FIDENZA_PARAM_SCHEMA.chunkSkew.step} />
      </ControlGroup>
    {/if}
    <CardDivider />
    <ControlGroup label="Spawn attempts — {store.maxSpawnAttempts}">
      <Slider bind:value={store.maxSpawnAttempts} min={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.min} max={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.max} step={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.step} />
    </ControlGroup>
    <ControlGroup label="Min curve length — {store.minCurveLength}">
      <Slider bind:value={store.minCurveLength} min={FIDENZA_PARAM_SCHEMA.minCurveLength.min} max={FIDENZA_PARAM_SCHEMA.minCurveLength.max} step={FIDENZA_PARAM_SCHEMA.minCurveLength.step} />
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Rendering ─────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Rendering">
  <SidebarCard>
    <ControlGroup label="Render mode">
      <Select bind:value={store.renderMode} options={renderModeOptions} />
    </ControlGroup>
    <ControlGroup label="Sort by width">
      <ToggleSwitch bind:checked={store.sortByWidth} />
    </ControlGroup>

    {#if store.renderMode === 'superBlocks'}
      <CardDivider />
      <ControlGroup label="Edge stroke weight — {store.edgeStrokeWeight}">
        <Slider bind:value={store.edgeStrokeWeight} min={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.min} max={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.max} step={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.step} />
      </ControlGroup>
      {#if store.edgeStrokeWeight > 0}
        <ControlGroup label="Edge stroke opacity — {store.edgeStrokeOpacity}%">
          <Slider bind:value={store.edgeStrokeOpacity} min={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.min} max={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.max} step={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.step} />
        </ControlGroup>
      {/if}
      <ControlGroup label="Boil amount — {store.boilAmount}">
        <Slider bind:value={store.boilAmount} min={FIDENZA_PARAM_SCHEMA.boilAmount.min} max={FIDENZA_PARAM_SCHEMA.boilAmount.max} step={FIDENZA_PARAM_SCHEMA.boilAmount.step} />
      </ControlGroup>
    {/if}

    {#if store.renderMode === 'softShapes'}
      <CardDivider />
      <ControlGroup label="Stroke density — {store.softStrokeDensity.toFixed(1)}">
        <Slider bind:value={store.softStrokeDensity} min={FIDENZA_PARAM_SCHEMA.softStrokeDensity.min} max={FIDENZA_PARAM_SCHEMA.softStrokeDensity.max} step={FIDENZA_PARAM_SCHEMA.softStrokeDensity.step} />
      </ControlGroup>
      <ControlGroup label="Stroke noise — {store.softStrokeNoise}">
        <Slider bind:value={store.softStrokeNoise} min={FIDENZA_PARAM_SCHEMA.softStrokeNoise.min} max={FIDENZA_PARAM_SCHEMA.softStrokeNoise.max} step={FIDENZA_PARAM_SCHEMA.softStrokeNoise.step} />
      </ControlGroup>
      <ControlGroup label="Stroke opacity — {store.softStrokeOpacity}%">
        <Slider bind:value={store.softStrokeOpacity} min={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.min} max={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.max} step={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.step} />
      </ControlGroup>
    {/if}
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Composition ───────────────────────────────────────────────────────── -->
<CollapsibleSection title="Composition">
  <SidebarCard>
    <ControlGroup label="Canvas width — {store.canvasWidth}px">
      <Slider bind:value={store.canvasWidth} min={FIDENZA_PARAM_SCHEMA.canvasWidth.min} max={FIDENZA_PARAM_SCHEMA.canvasWidth.max} step={FIDENZA_PARAM_SCHEMA.canvasWidth.step} />
    </ControlGroup>
    <ControlGroup label="Canvas height — {store.canvasHeight}px">
      <Slider bind:value={store.canvasHeight} min={FIDENZA_PARAM_SCHEMA.canvasHeight.min} max={FIDENZA_PARAM_SCHEMA.canvasHeight.max} step={FIDENZA_PARAM_SCHEMA.canvasHeight.step} />
    </ControlGroup>
    <CardDivider />
    <ControlGroup label="Border width — {store.borderWidth}">
      <Slider bind:value={store.borderWidth} min={FIDENZA_PARAM_SCHEMA.borderWidth.min} max={FIDENZA_PARAM_SCHEMA.borderWidth.max} step={FIDENZA_PARAM_SCHEMA.borderWidth.step} />
    </ControlGroup>
    <ControlGroup label="Margin inset — {store.marginInset}">
      <Slider bind:value={store.marginInset} min={FIDENZA_PARAM_SCHEMA.marginInset.min} max={FIDENZA_PARAM_SCHEMA.marginInset.max} step={FIDENZA_PARAM_SCHEMA.marginInset.step} />
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Style ─────────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Style">
  <SidebarCard>
    <ControlGroup label="Palette">
      <div class="palette-list">
        {#each palettes as palette (palette.key)}
          <button
            class="palette-row"
            class:selected={store.paletteKey === palette.key}
            onclick={() => { store.paletteKey = palette.key; }}
          >
            <span class="palette-name">{palette.name}</span>
            <span class="swatches">
              {#each palette.colors.slice(0, 6) as color (color.hex)}
                <span class="swatch" style="background: {color.hex}"></span>
              {/each}
            </span>
          </button>
        {/each}
      </div>
    </ControlGroup>
    <CardDivider />
    <ControlGroup label="Texture">
      <Select bind:value={store.texture} options={textureOptions} />
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<FormulaPickerModal
  open={formulaPickerLayer !== null}
  onPick={(formula) => {
    if (formulaPickerLayer) formulaPickerLayer.formula = formula;
    formulaPickerLayer = null;
  }}
  onClose={() => { formulaPickerLayer = null; }}
/>

<!-- ─── Actions ───────────────────────────────────────────────────────────── -->
<div class="actions">
  <div class:action-dimmed={!canRegenerate}>
    <Button variant="full" onclick={onRegenerate}>Regenerate</Button>
  </div>
  <ButtonGroup fullWidth>
    <Button onclick={handleExportPng}>Export PNG</Button>
    {#if onExportSvg}
      <Button onclick={onExportSvg}>Export SVG</Button>
    {/if}
  </ButtonGroup>
</div>

<style>
  .explore-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.8rem 1rem;
    margin-bottom: 1.2rem;
    background: var(--bg-neutral);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    font-size: 1.1rem;
    color: var(--text-muted);
  }

  .explore-banner code {
    font-family: var(--font-sans);
    color: var(--text);
  }


  .add-row,
  .remove-row {
    padding: 0.4rem 0 0;
  }

  .palette-list {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }

  .palette-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.8rem;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    transition: background 0.1s;
  }

  .palette-row:hover {
    background: var(--bg-hover);
  }

  .palette-row.selected {
    border-color: var(--accent);
    background: var(--bg-hover);
  }

  .palette-name {
    font-weight: 500;
    color: var(--text-muted);
    min-width: 8rem;
    text-align: left;
  }

  .palette-row.selected .palette-name {
    color: var(--text);
  }

  .swatches {
    display: flex;
    gap: 0.2rem;
  }

  .swatch {
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 0.2rem;
    flex-shrink: 0;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding-top: 0.8rem;
  }

  .action-dimmed {
    opacity: 0.45;
  }

  .formula-textarea {
    width: 100%;
    min-height: 7.2rem;
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    background: var(--bg);
    resize: vertical;
    outline: none;
    line-height: 1.5;
    box-sizing: border-box;
  }

  .formula-textarea:focus {
    border-color: var(--accent);
  }

  .formula-error {
    display: block;
    font-size: 1rem;
    color: var(--color-error);
    margin-top: 0.3rem;
  }

  .formula-hint {
    font-size: 1rem;
    color: var(--text-muted);
    margin-top: 0.4rem;
    line-height: 1.5;
  }
</style>
