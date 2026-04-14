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
    type FidenzaRenderMode,
    type FieldLayer,
    FIELD_TYPES,
    FIELD_TYPE_SCHEMA,
    FIDENZA_PARAM_SCHEMA,
    createDefaultLayer,
    setAllFidenzaSeeds,
  } from '$lib/algorithms/fidenza/params.ts';
  import { compileFormula } from '$lib/flowfield/formula.ts';
  import FormulaPickerModal from '$lib/flowfield/FormulaPickerModal.svelte';
  import { getAllPalettes } from '$lib/core/palettes.ts';
  import { downloadPng } from '$lib/core/export.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportSvg = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: FidenzaParams;
    onRegenerate: () => void;
    onExportSvg?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const palettes = getAllPalettes();

  const renderModeOptions: Array<{ value: FidenzaRenderMode; label: string }> = [
    { value: 'solid', label: 'Solid' },
    { value: 'brush', label: 'Brush' },
    { value: 'strands', label: 'Strands' },
    { value: 'outline', label: 'Outline' },
    { value: 'dots', label: 'Dots' },
    { value: 'flowField', label: 'Flow Field (debug)' },
  ];

  const textureOptions: Array<{ value: FidenzaParams['appearance']['texture']; label: string }> = [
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
    setAllFidenzaSeeds(store, Math.floor(Math.random() * FIDENZA_PARAM_SCHEMA.seed.max));
  }

  function handleSeedChange(seed: number) {
    setAllFidenzaSeeds(store, seed);
  }

  const collisionModeOptions: Array<{
    value: FidenzaParams['shape']['collisionMode'];
    label: string;
  }> = [
    { value: 'noOverlap', label: 'No Overlap' },
    { value: 'relaxed', label: 'Relaxed' },
    { value: 'anywhereGoes', label: 'Anything Goes' },
  ];

  const segmentModeOptions: Array<{
    value: FidenzaParams['segmentation']['segmentMode'];
    label: string;
  }> = [
    { value: 'standard', label: 'Standard' },
    { value: 'superBlocks', label: 'Super Blocks' },
    { value: 'square', label: 'Square' },
    { value: 'singleBody', label: 'Single Body' },
  ];

  const scalePresetOptions: Array<{ value: FidenzaParams['shape']['scalePreset']; label: string }> =
    [
      { value: 'small', label: 'Small' },
      { value: 'medium', label: 'Medium' },
      { value: 'large', label: 'Large' },
      { value: 'jumbo', label: 'Jumbo' },
      { value: 'jumboXL', label: 'Jumbo XL' },
      { value: 'uniform', label: 'Uniform' },
      { value: 'microUniform', label: 'Micro Uniform' },
    ];

  const scalePresetDefaults: Record<
    FidenzaParams['shape']['scalePreset'],
    {
      uniformWidth: boolean;
      minWidth: number;
      maxWidth: number;
      widthSkew: number;
      uniformWidthValue: number;
    }
  > = {
    small: {
      uniformWidth: false,
      minWidth: 3,
      maxWidth: 22,
      widthSkew: -0.5,
      uniformWidthValue: 30,
    },
    medium: {
      uniformWidth: false,
      minWidth: 5,
      maxWidth: 55,
      widthSkew: -0.2,
      uniformWidthValue: 30,
    },
    large: { uniformWidth: false, minWidth: 8, maxWidth: 110, widthSkew: 0, uniformWidthValue: 30 },
    jumbo: {
      uniformWidth: false,
      minWidth: 15,
      maxWidth: 200,
      widthSkew: 0.2,
      uniformWidthValue: 30,
    },
    jumboXL: {
      uniformWidth: false,
      minWidth: 40,
      maxWidth: 400,
      widthSkew: 0.5,
      uniformWidthValue: 30,
    },
    uniform: {
      uniformWidth: true,
      minWidth: 28,
      maxWidth: 28,
      widthSkew: 0,
      uniformWidthValue: 28,
    },
    microUniform: {
      uniformWidth: true,
      minWidth: 4,
      maxWidth: 4,
      widthSkew: 0,
      uniformWidthValue: 4,
    },
  };

  function addLayer() {
    store.shape.fieldLayers = [...store.shape.fieldLayers, createDefaultLayer('perlin')];
  }

  function removeLayer(index: number) {
    store.shape.fieldLayers = store.shape.fieldLayers.filter((_, i) => i !== index);
  }

  function changeLayerType(layer: FieldLayer, newType: (typeof FIELD_TYPES)[number]) {
    const defaults = createDefaultLayer(newType);
    // Preserve weight, update everything else
    Object.assign(layer, defaults);
    // Trigger reactivity on the array
    store.shape.fieldLayers = [...store.shape.fieldLayers];
  }

  function applyScalePreset(preset: FidenzaParams['shape']['scalePreset']) {
    const defaults = scalePresetDefaults[preset];
    store.shape.scalePreset = preset;
    store.shape.scaleUnlocked = false;
    store.shape.uniformWidth = defaults.uniformWidth;
    store.shape.uniformWidthValue = defaults.uniformWidthValue;
    store.shape.minWidth = defaults.minWidth;
    store.shape.maxWidth = defaults.maxWidth;
    store.shape.widthSkew = defaults.widthSkew;
    store.shape.widthBucketValue = defaults.uniformWidth
      ? defaults.uniformWidthValue
      : Math.round((defaults.minWidth + defaults.maxWidth) / 2);
  }

  function handleExportPng() {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (canvas) downloadPng(canvas, `fidenza-${store.shape.seed}`);
  }
</script>

{#if store.exploreSeed != null && onSwitchToExplore}
  <div class="explore-banner">
    <span class="explore-banner-seed">Explore seed: <code>{store.exploreSeed}</code></span>
    <Button onclick={onSwitchToExplore}>Back to Explore</Button>
  </div>
{/if}

<!-- ─── Shape ────────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Shape">
  <SidebarCard>
    <ControlGroup label="Seed value">
      <ButtonGroup fullWidth>
        <NumberInput
          value={store.shape.seed}
          min={FIDENZA_PARAM_SCHEMA.seed.min}
          max={FIDENZA_PARAM_SCHEMA.seed.max}
          step={1}
          onchange={handleSeedChange}
        />
        <Button onclick={randomiseSeed}>Randomise</Button>
      </ButtonGroup>
    </ControlGroup>
  </SidebarCard>

  {#each store.shape.fieldLayers as layer, i (i)}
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
        <ControlGroup
          label="{meta.label} — {((layer as unknown as Record<string, number>)[param] ?? 0).toFixed(
            4,
          )}"
        >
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
          <div class="formula-hint">
            x, y, sin, cos, tan, atan2, sqrt, abs, pow, log, exp, noise, dist, PI, TWO_PI, HALF_PI
          </div>
        </ControlGroup>
        <div class="remove-row">
          <Button
            onclick={() => {
              formulaPickerLayer = layer;
            }}>Browse presets…</Button
          >
        </div>
      {/if}

      {#if store.shape.fieldLayers.length > 1}
        <div class="remove-row">
          <Button onclick={() => removeLayer(i)}>Remove layer</Button>
        </div>
      {/if}
    </SidebarCard>
  {/each}

  <div class="add-row">
    <Button variant="full" onclick={addLayer}>Add layer</Button>
  </div>

  <SidebarCard>
    <ControlGroup label="Scale preset">
      <Select
        value={store.shape.scalePreset}
        options={scalePresetOptions}
        onchange={applyScalePreset}
      />
    </ControlGroup>
    {#if store.shape.uniformWidth}
      <ControlGroup label="Uniform width value — {store.shape.uniformWidthValue}">
        <Slider
          bind:value={store.shape.uniformWidthValue}
          min={FIDENZA_PARAM_SCHEMA.uniformWidthValue.min}
          max={FIDENZA_PARAM_SCHEMA.uniformWidthValue.max}
          step={FIDENZA_PARAM_SCHEMA.uniformWidthValue.step}
        />
      </ControlGroup>
    {:else}
      <ControlGroup label="Min width — {store.shape.minWidth}">
        <Slider
          bind:value={store.shape.minWidth}
          min={FIDENZA_PARAM_SCHEMA.minWidth.min}
          max={FIDENZA_PARAM_SCHEMA.minWidth.max}
          step={FIDENZA_PARAM_SCHEMA.minWidth.step}
        />
      </ControlGroup>
      <ControlGroup label="Max width — {store.shape.maxWidth}">
        <Slider
          bind:value={store.shape.maxWidth}
          min={FIDENZA_PARAM_SCHEMA.maxWidth.min}
          max={FIDENZA_PARAM_SCHEMA.maxWidth.max}
          step={FIDENZA_PARAM_SCHEMA.maxWidth.step}
        />
      </ControlGroup>
      <ControlGroup label="Width skew — {store.shape.widthSkew.toFixed(1)}">
        <Slider
          bind:value={store.shape.widthSkew}
          min={FIDENZA_PARAM_SCHEMA.widthSkew.min}
          max={FIDENZA_PARAM_SCHEMA.widthSkew.max}
          step={FIDENZA_PARAM_SCHEMA.widthSkew.step}
          origin="center"
        />
      </ControlGroup>
    {/if}
    <CardDivider />
    <ControlGroup label="Step length — {store.shape.stepLength}">
      <Slider
        bind:value={store.shape.stepLength}
        min={FIDENZA_PARAM_SCHEMA.stepLength.min}
        max={FIDENZA_PARAM_SCHEMA.stepLength.max}
        step={FIDENZA_PARAM_SCHEMA.stepLength.step}
      />
    </ControlGroup>
    <ControlGroup label="Max steps — {store.shape.maxSteps}">
      <Slider
        bind:value={store.shape.maxSteps}
        min={FIDENZA_PARAM_SCHEMA.maxSteps.min}
        max={FIDENZA_PARAM_SCHEMA.maxSteps.max}
        step={FIDENZA_PARAM_SCHEMA.maxSteps.step}
      />
    </ControlGroup>
    <CardDivider />
    <ControlGroup label="Collision mode">
      <Select bind:value={store.shape.collisionMode} options={collisionModeOptions} />
    </ControlGroup>
    {#if store.shape.collisionMode === 'noOverlap'}
      <ControlGroup label="Collision margin — {store.shape.collisionMargin}">
        <Slider
          bind:value={store.shape.collisionMargin}
          min={FIDENZA_PARAM_SCHEMA.collisionMargin.min}
          max={FIDENZA_PARAM_SCHEMA.collisionMargin.max}
          step={FIDENZA_PARAM_SCHEMA.collisionMargin.step}
        />
      </ControlGroup>
    {/if}
    <CardDivider />
    <ControlGroup label="Spawn attempts — {store.shape.maxSpawnAttempts}">
      <Slider
        bind:value={store.shape.maxSpawnAttempts}
        min={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.min}
        max={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.max}
        step={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.step}
      />
    </ControlGroup>
    <ControlGroup label="Min curve length — {store.shape.minCurveLength}">
      <Slider
        bind:value={store.shape.minCurveLength}
        min={FIDENZA_PARAM_SCHEMA.minCurveLength.min}
        max={FIDENZA_PARAM_SCHEMA.minCurveLength.max}
        step={FIDENZA_PARAM_SCHEMA.minCurveLength.step}
      />
    </ControlGroup>
  </SidebarCard>

  <SidebarCard>
    <ControlGroup label="Canvas width — {store.shape.canvasWidth}px">
      <Slider
        bind:value={store.shape.canvasWidth}
        min={FIDENZA_PARAM_SCHEMA.canvasWidth.min}
        max={FIDENZA_PARAM_SCHEMA.canvasWidth.max}
        step={FIDENZA_PARAM_SCHEMA.canvasWidth.step}
      />
    </ControlGroup>
    <ControlGroup label="Canvas height — {store.shape.canvasHeight}px">
      <Slider
        bind:value={store.shape.canvasHeight}
        min={FIDENZA_PARAM_SCHEMA.canvasHeight.min}
        max={FIDENZA_PARAM_SCHEMA.canvasHeight.max}
        step={FIDENZA_PARAM_SCHEMA.canvasHeight.step}
      />
    </ControlGroup>
    <CardDivider />
    <ControlGroup label="Border width — {store.shape.borderWidth}">
      <Slider
        bind:value={store.shape.borderWidth}
        min={FIDENZA_PARAM_SCHEMA.borderWidth.min}
        max={FIDENZA_PARAM_SCHEMA.borderWidth.max}
        step={FIDENZA_PARAM_SCHEMA.borderWidth.step}
      />
    </ControlGroup>
    <ControlGroup label="Margin inset — {store.shape.marginInset}">
      <Slider
        bind:value={store.shape.marginInset}
        min={FIDENZA_PARAM_SCHEMA.marginInset.min}
        max={FIDENZA_PARAM_SCHEMA.marginInset.max}
        step={FIDENZA_PARAM_SCHEMA.marginInset.step}
      />
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Segmentation ──────────────────────────────────────────────────────── -->
<CollapsibleSection title="Segmentation">
  <SidebarCard>
    <ControlGroup label="Segment mode">
      <Select bind:value={store.segmentation.segmentMode} options={segmentModeOptions} />
    </ControlGroup>
    <ControlGroup label="Sort by width">
      <ToggleSwitch bind:checked={store.segmentation.sortByWidth} />
    </ControlGroup>
    {#if store.segmentation.segmentMode === 'square'}
      <CardDivider />
      <div class="formula-hint">
        Segments are tiled along the curve with a target length close to the rendered curve width.
      </div>
    {:else if store.segmentation.segmentMode === 'singleBody'}
      <CardDivider />
      <div class="formula-hint">The whole curve is treated as one continuous painted body.</div>
    {:else}
      <CardDivider />
      <ControlGroup label="Segments per side — {store.segmentation.segmentCountPerSide}">
        <Slider
          bind:value={store.segmentation.segmentCountPerSide}
          min={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.min}
          max={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.max}
          step={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.step}
        />
      </ControlGroup>
      <ControlGroup label="Segment span — {store.segmentation.segmentSpan.toFixed(2)}">
        <Slider
          bind:value={store.segmentation.segmentSpan}
          min={FIDENZA_PARAM_SCHEMA.segmentSpan.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSpan.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSpan.step}
        />
      </ControlGroup>
      <ControlGroup label="Segment variance — {store.segmentation.segmentSpanVariance.toFixed(2)}">
        <Slider
          bind:value={store.segmentation.segmentSpanVariance}
          min={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.step}
        />
      </ControlGroup>
      <ControlGroup label="Center body bias — {store.segmentation.centerBodyBias.toFixed(2)}">
        <Slider
          bind:value={store.segmentation.centerBodyBias}
          min={FIDENZA_PARAM_SCHEMA.centerBodyBias.min}
          max={FIDENZA_PARAM_SCHEMA.centerBodyBias.max}
          step={FIDENZA_PARAM_SCHEMA.centerBodyBias.step}
        />
      </ControlGroup>
      <ControlGroup label="Symmetry — {store.segmentation.segmentSymmetry.toFixed(2)}">
        <Slider
          bind:value={store.segmentation.segmentSymmetry}
          min={FIDENZA_PARAM_SCHEMA.segmentSymmetry.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSymmetry.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSymmetry.step}
        />
      </ControlGroup>
    {/if}
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Rendering ────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Rendering">
  <SidebarCard>
    <ControlGroup label="Render mode">
      <Select bind:value={store.rendering.renderMode} options={renderModeOptions} />
    </ControlGroup>
    <ControlGroup
      label="Angle divisor — {store.rendering.angleDivisor === 0
        ? 'off'
        : store.rendering.angleDivisor}"
    >
      <Slider
        bind:value={store.rendering.angleDivisor}
        min={FIDENZA_PARAM_SCHEMA.angleDivisor.min}
        max={FIDENZA_PARAM_SCHEMA.angleDivisor.max}
        step={FIDENZA_PARAM_SCHEMA.angleDivisor.step}
      />
    </ControlGroup>

    {#if store.rendering.renderMode === 'solid'}
      <CardDivider />
      <ControlGroup label="Edge stroke weight — {store.rendering.edgeStrokeWeight}">
        <Slider
          bind:value={store.rendering.edgeStrokeWeight}
          min={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.min}
          max={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.max}
          step={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.step}
        />
      </ControlGroup>
      {#if store.rendering.edgeStrokeWeight > 0}
        <ControlGroup label="Edge stroke opacity — {store.rendering.edgeStrokeOpacity}%">
          <Slider
            bind:value={store.rendering.edgeStrokeOpacity}
            min={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.min}
            max={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.max}
            step={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.step}
          />
        </ControlGroup>
      {/if}
      <ControlGroup label="Boil amount — {store.rendering.boilAmount}">
        <Slider
          bind:value={store.rendering.boilAmount}
          min={FIDENZA_PARAM_SCHEMA.boilAmount.min}
          max={FIDENZA_PARAM_SCHEMA.boilAmount.max}
          step={FIDENZA_PARAM_SCHEMA.boilAmount.step}
        />
      </ControlGroup>
    {/if}

    {#if store.rendering.renderMode === 'brush' || store.rendering.renderMode === 'strands'}
      <CardDivider />
      <ControlGroup label="Brush density — {store.rendering.brushDensity.toFixed(1)}">
        <Slider
          bind:value={store.rendering.brushDensity}
          min={FIDENZA_PARAM_SCHEMA.softStrokeDensity.min}
          max={FIDENZA_PARAM_SCHEMA.softStrokeDensity.max}
          step={FIDENZA_PARAM_SCHEMA.softStrokeDensity.step}
        />
      </ControlGroup>
      <ControlGroup label="Brush noise — {store.rendering.brushNoise}">
        <Slider
          bind:value={store.rendering.brushNoise}
          min={FIDENZA_PARAM_SCHEMA.softStrokeNoise.min}
          max={FIDENZA_PARAM_SCHEMA.softStrokeNoise.max}
          step={FIDENZA_PARAM_SCHEMA.softStrokeNoise.step}
        />
      </ControlGroup>
      <ControlGroup label="Brush opacity — {store.rendering.brushOpacity}%">
        <Slider
          bind:value={store.rendering.brushOpacity}
          min={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.min}
          max={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.max}
          step={FIDENZA_PARAM_SCHEMA.softStrokeOpacity.step}
        />
      </ControlGroup>
      {#if store.rendering.renderMode === 'brush'}
        <ControlGroup label="Brush span jitter — {store.rendering.brushSpanJitter.toFixed(2)}">
          <Slider
            bind:value={store.rendering.brushSpanJitter}
            min={FIDENZA_PARAM_SCHEMA.brushSpanJitter.min}
            max={FIDENZA_PARAM_SCHEMA.brushSpanJitter.max}
            step={FIDENZA_PARAM_SCHEMA.brushSpanJitter.step}
          />
        </ControlGroup>
        <ControlGroup label="Brush boil — {store.rendering.brushBoil.toFixed(2)}">
          <Slider
            bind:value={store.rendering.brushBoil}
            min={FIDENZA_PARAM_SCHEMA.brushBoil.min}
            max={FIDENZA_PARAM_SCHEMA.brushBoil.max}
            step={FIDENZA_PARAM_SCHEMA.brushBoil.step}
          />
        </ControlGroup>
      {/if}
    {/if}
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Appearance ───────────────────────────────────────────────────────── -->
<CollapsibleSection title="Appearance">
  <SidebarCard>
    <ControlGroup label="Palette">
      <div class="palette-list">
        {#each palettes as palette (palette.key)}
          <button
            class="palette-row"
            class:selected={store.appearance.paletteKey === palette.key}
            onclick={() => {
              store.appearance.paletteKey = palette.key;
            }}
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
      <Select bind:value={store.appearance.texture} options={textureOptions} />
    </ControlGroup>
  </SidebarCard>
</CollapsibleSection>

<FormulaPickerModal
  open={formulaPickerLayer !== null}
  onPick={(formula) => {
    if (formulaPickerLayer) {
      formulaPickerLayer.formula = formula;
    }
    formulaPickerLayer = null;
  }}
  onClose={() => {
    formulaPickerLayer = null;
  }}
/>

<!-- ─── Actions ───────────────────────────────────────────────────────────── -->
<div class="actions">
  <Button variant="full" onclick={onRegenerate}>Regenerate</Button>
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
