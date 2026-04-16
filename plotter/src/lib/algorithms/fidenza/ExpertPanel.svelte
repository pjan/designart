<script lang="ts">
  import CollapsibleSection from '$lib/components/primitives/CollapsibleSection.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import CardDivider from '$lib/components/primitives/CardDivider.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import type { SelectOption } from '$lib/components/primitives/Select.svelte';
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
    createDefaultFidenzaLayer,
    setAllFidenzaSeeds,
  } from '$lib/algorithms/fidenza/params.ts';
  import {
    decodeSeed,
    normalizeTraits,
    replaceEntropy,
    traitsToParams,
  } from '$lib/algorithms/fidenza/explore-spec.ts';
  import { compileFormula } from '$lib/flowfield/formula.ts';
  import FormulaPickerModal from '$lib/flowfield/FormulaPickerModal.svelte';
  import { getAllPalettes } from '$lib/core/palettes.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportPng = undefined,
    onExportSvg = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: FidenzaParams;
    onRegenerate: () => void;
    onExportPng?(): void;
    onExportSvg?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const palettes = getAllPalettes();

  function paletteTrailingVisual(background: string, colors: readonly { hex: string }[]): string {
    const swatches = [background, ...colors.slice(0, 5).map((color) => color.hex)];
    return `
      <span style="display:flex;gap:0.2rem;align-items:center;">
        ${swatches
          .map(
            (hex, index) => `
              <span
                style="
                  width:1.4rem;
                  height:1.4rem;
                  border-radius:0.2rem;
                  flex-shrink:0;
                  background:${hex};
                  border:${index === 0 ? '1px solid var(--border-control-strong, var(--text))' : '1px solid transparent'};
                  box-sizing:border-box;
                "
              ></span>`,
          )
          .join('')}
      </span>
    `;
  }

  const paletteOptions: Array<SelectOption<FidenzaParams['appearance']['paletteKey']>> =
    palettes.map((palette) => ({
      value: palette.key,
      label: palette.name,
      trailingVisual: paletteTrailingVisual(palette.background, palette.colors),
    }));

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
    onRegenerate();
  }

  function handleSeedChange(seed: number) {
    setAllFidenzaSeeds(store, seed);
    onRegenerate();
  }

  const collisionModeOptions: Array<{
    value: FidenzaParams['shape']['collisionMode'];
    label: string;
  }> = [
    { value: 'noOverlap', label: 'No Overlap' },
    { value: 'relaxed', label: 'Relaxed' },
    { value: 'anywhereGoes', label: 'Wild' },
  ];

  const segmentModeOptions: Array<{
    value: FidenzaParams['segmentation']['segmentMode'];
    label: string;
  }> = [
    { value: 'standard', label: 'Standard' },
    { value: 'superBlocks', label: 'Super Blocks' },
    { value: 'chunkedBlocks', label: 'Chunked Blocks' },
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
    store.shape.fieldLayers = [...store.shape.fieldLayers, createDefaultFidenzaLayer('perlin')];
  }

  function removeLayer(index: number) {
    store.shape.fieldLayers = store.shape.fieldLayers.filter((_, i) => i !== index);
  }

  function replaceLayer(index: number, nextLayer: FieldLayer) {
    store.shape.fieldLayers = store.shape.fieldLayers.map((layer, i) =>
      i === index ? nextLayer : layer,
    );
  }

  function changeLayerType(
    index: number,
    currentLayer: FieldLayer,
    newType: (typeof FIELD_TYPES)[number],
  ) {
    const defaults = createDefaultFidenzaLayer(newType);
    replaceLayer(index, {
      ...defaults,
      weight: currentLayer.weight,
    });
  }

  function applyScalePreset(preset: FidenzaParams['shape']['scalePreset']) {
    const defaults = scalePresetDefaults[preset];
    store.shape.scalePreset = preset;
    store.shape.uniformWidth = defaults.uniformWidth;
    store.shape.uniformWidthValue = defaults.uniformWidthValue;
    store.shape.minWidth = defaults.minWidth;
    store.shape.maxWidth = defaults.maxWidth;
    store.shape.widthSkew = defaults.widthSkew;
    store.shape.widthBucketValue = defaults.uniformWidth
      ? defaults.uniformWidthValue
      : Math.round((defaults.minWidth + defaults.maxWidth) / 2);
  }

  function rerollExploreVariation() {
    if (store.exploreSeed == null) return;

    const nextEntropy = Math.floor(Math.random() * 2048);
    const nextExploreSeed = replaceEntropy(store.exploreSeed, nextEntropy);
    const nextTraits = normalizeTraits(decodeSeed(nextExploreSeed));
    const nextBaseline = traitsToParams(nextTraits);

    if (
      !nextBaseline.shape ||
      !nextBaseline.segmentation ||
      !nextBaseline.rendering ||
      !nextBaseline.appearance
    ) {
      return;
    }

    store.exploreSeed = nextExploreSeed;
    store.shape.seed = nextBaseline.shape.seed;
    store.segmentation.seed = nextBaseline.segmentation.seed;
    store.rendering.seed = nextBaseline.rendering.seed;
    store.appearance.seed = nextBaseline.appearance.seed;

    onRegenerate();
  }

  function unlinkFromExplore() {
    store.exploreSeed = null;
  }

  function headerValue(value: number, suffix = '') {
    return { value, suffix };
  }

  function fixedHeaderValue(value: number, decimals: number, suffix = '') {
    return { value, decimals, suffix };
  }

  function formattedHeaderValue(value: number, format: (value: number) => string) {
    return {
      value,
      format: (raw: string | number | null | undefined) => format(Number(raw)),
    };
  }
</script>

<!-- ─── Shape ────────────────────────────────────────────────────────────── -->
<CollapsibleSection title="Shape">
  <SidebarCard>
    {#if store.exploreSeed != null}
      <FieldGroup
        label="Seed"
        description="Linked to Explore. Reroll keeps the same trait recipe and changes only the variation."
      >
        <div class="seed-readout"><code>{store.exploreSeed}</code></div>
        <ButtonGroup fullWidth>
          <Button onclick={rerollExploreVariation}>Reroll</Button>
          <Button onclick={unlinkFromExplore}>Unlink from Explore</Button>
        </ButtonGroup>
        {#if onSwitchToExplore}
          <div class="seed-secondary-action">
            <Button variant="full" onclick={onSwitchToExplore}>Back to Explore</Button>
          </div>
        {/if}
      </FieldGroup>
    {:else}
      <FieldGroup
        label="Seed"
        description="Standalone expert state. Seed and all parameters are stored directly."
      >
        <Field label="Expert seed">
          {#snippet children(control)}
            <ButtonGroup fullWidth>
              <NumberInput
                id={control.id}
                aria-describedby={control.describedBy}
                value={store.shape.seed}
                min={FIDENZA_PARAM_SCHEMA.seed.min}
                max={FIDENZA_PARAM_SCHEMA.seed.max}
                step={1}
                onchange={handleSeedChange}
              />
              <Button onclick={randomiseSeed}>Randomise</Button>
            </ButtonGroup>
          {/snippet}
        </Field>
      </FieldGroup>
    {/if}
  </SidebarCard>

  <FieldGroup label="Flow Fields" variant="section">
    {#each store.shape.fieldLayers as layer, i (i)}
      <FieldGroup variant="section">
        <Field label="Field type" labelAs="span">
          {#snippet children(control)}
            <Select
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              value={layer.type}
              options={fieldTypeOptions}
              onchange={(v) => changeLayerType(i, layer, v)}
            />
          {/snippet}
        </Field>

        <Field label="Weight" labelAs="span" headerValue={fixedHeaderValue(layer.weight, 2)}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={layer.weight}
              min={-3}
              max={3}
              step={0.05}
            />
          {/snippet}
        </Field>

        {#each Object.entries(FIELD_TYPE_SCHEMA[layer.type]) as [param, meta] (param)}
          <Field
            label={meta.label}
            labelAs="span"
            headerValue={fixedHeaderValue(
              (layer as unknown as Record<string, number>)[param] ?? 0,
              4,
            )}
          >
            {#snippet children(control)}
              <Slider
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                bind:value={(layer as unknown as Record<string, number>)[param]}
                min={meta.min}
                max={meta.max}
                step={meta.step}
              />
            {/snippet}
          </Field>
        {/each}

        {#if layer.type === 'custom'}
          <Field
            label="Formula"
            description="Custom flow-field expression."
            error={formulaError(layer.formula ?? '') ?? ''}
          >
            {#snippet children(control)}
              <textarea
                id={control.id}
                class="formula-textarea"
                bind:value={layer.formula}
                placeholder="sin(x * 0.01) + cos(y * 0.008)"
                spellcheck="false"
                aria-describedby={control.describedBy}
                aria-invalid={control.invalid || undefined}
              ></textarea>
              <div class="formula-hint">
                x, y, sin, cos, tan, atan2, sqrt, abs, pow, log, exp, noise, dist, PI, TWO_PI,
                HALF_PI
              </div>
            {/snippet}
          </Field>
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
      </FieldGroup>
    {/each}

    <div class="add-row">
      <Button variant="full" onclick={addLayer}>Add field</Button>
    </div>
  </FieldGroup>

  <SidebarCard>
    <Field
      label="Angle divisor"
      labelAs="span"
      headerValue={formattedHeaderValue(store.rendering.angleDivisor, (value) =>
        value === 0 ? 'off' : String(value),
      )}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.angleDivisor}
          min={FIDENZA_PARAM_SCHEMA.angleDivisor.min}
          max={FIDENZA_PARAM_SCHEMA.angleDivisor.max}
          step={FIDENZA_PARAM_SCHEMA.angleDivisor.step}
        />
      {/snippet}
    </Field>
  </SidebarCard>

  <SidebarCard>
    <FieldGroup label="Shape settings">
      <Field label="Scale preset" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            value={store.shape.scalePreset}
            options={scalePresetOptions}
            onchange={applyScalePreset}
          />
        {/snippet}
      </Field>
      {#if store.shape.uniformWidth}
        <Field
          label="Uniform width value"
          labelAs="span"
          headerValue={headerValue(store.shape.uniformWidthValue)}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={store.shape.uniformWidthValue}
              min={FIDENZA_PARAM_SCHEMA.uniformWidthValue.min}
              max={FIDENZA_PARAM_SCHEMA.uniformWidthValue.max}
              step={FIDENZA_PARAM_SCHEMA.uniformWidthValue.step}
            />
          {/snippet}
        </Field>
      {:else}
        <Field label="Min width" labelAs="span" headerValue={headerValue(store.shape.minWidth)}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={store.shape.minWidth}
              min={FIDENZA_PARAM_SCHEMA.minWidth.min}
              max={FIDENZA_PARAM_SCHEMA.minWidth.max}
              step={FIDENZA_PARAM_SCHEMA.minWidth.step}
            />
          {/snippet}
        </Field>
        <Field label="Max width" labelAs="span" headerValue={headerValue(store.shape.maxWidth)}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={store.shape.maxWidth}
              min={FIDENZA_PARAM_SCHEMA.maxWidth.min}
              max={FIDENZA_PARAM_SCHEMA.maxWidth.max}
              step={FIDENZA_PARAM_SCHEMA.maxWidth.step}
            />
          {/snippet}
        </Field>
        <Field
          label="Width skew"
          labelAs="span"
          headerValue={fixedHeaderValue(store.shape.widthSkew, 1)}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={store.shape.widthSkew}
              min={FIDENZA_PARAM_SCHEMA.widthSkew.min}
              max={FIDENZA_PARAM_SCHEMA.widthSkew.max}
              step={FIDENZA_PARAM_SCHEMA.widthSkew.step}
              origin="center"
            />
          {/snippet}
        </Field>
      {/if}
      <CardDivider />
      <Field label="Step length" labelAs="span" headerValue={headerValue(store.shape.stepLength)}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.shape.stepLength}
            min={FIDENZA_PARAM_SCHEMA.stepLength.min}
            max={FIDENZA_PARAM_SCHEMA.stepLength.max}
            step={FIDENZA_PARAM_SCHEMA.stepLength.step}
          />
        {/snippet}
      </Field>
      <Field label="Max steps" labelAs="span" headerValue={headerValue(store.shape.maxSteps)}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.shape.maxSteps}
            min={FIDENZA_PARAM_SCHEMA.maxSteps.min}
            max={FIDENZA_PARAM_SCHEMA.maxSteps.max}
            step={FIDENZA_PARAM_SCHEMA.maxSteps.step}
          />
        {/snippet}
      </Field>
      <CardDivider />
      <Field label="Collision mode" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.shape.collisionMode}
            options={collisionModeOptions}
          />
        {/snippet}
      </Field>
      <Field label="Sort by width" labelAs="span">
        {#snippet children(control)}
          <ToggleSwitch
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            bind:checked={store.segmentation.sortByWidth}
          />
        {/snippet}
      </Field>
      {#if store.shape.collisionMode === 'noOverlap'}
        <Field
          label="Collision margin"
          labelAs="span"
          headerValue={headerValue(store.shape.collisionMargin)}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              bind:value={store.shape.collisionMargin}
              min={FIDENZA_PARAM_SCHEMA.collisionMargin.min}
              max={FIDENZA_PARAM_SCHEMA.collisionMargin.max}
              step={FIDENZA_PARAM_SCHEMA.collisionMargin.step}
            />
          {/snippet}
        </Field>
      {/if}
      <CardDivider />
      <Field
        label="Spawn attempts"
        labelAs="span"
        headerValue={headerValue(store.shape.maxSpawnAttempts)}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.shape.maxSpawnAttempts}
            min={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.min}
            max={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.max}
            step={FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.step}
          />
        {/snippet}
      </Field>
      <Field
        label="Min curve length"
        labelAs="span"
        headerValue={headerValue(store.shape.minCurveLength)}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.shape.minCurveLength}
            min={FIDENZA_PARAM_SCHEMA.minCurveLength.min}
            max={FIDENZA_PARAM_SCHEMA.minCurveLength.max}
            step={FIDENZA_PARAM_SCHEMA.minCurveLength.step}
          />
        {/snippet}
      </Field>
    </FieldGroup>
  </SidebarCard>
</CollapsibleSection>

<!-- ─── Segmentation ──────────────────────────────────────────────────────── -->
<FieldGroup label="Segmentation" variant="section">
  <Field label="Mode" labelAs="span">
    {#snippet children(control)}
      <Select
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.segmentation.segmentMode}
        options={segmentModeOptions}
      />
    {/snippet}
  </Field>
  {#if store.segmentation.segmentMode === 'square'}
    <div class="formula-hint">
      Segments are tiled along the curve with a target length close to the rendered curve width.
    </div>
  {:else if store.segmentation.segmentMode === 'singleBody'}
    <div class="formula-hint">The whole curve is treated as one continuous painted body.</div>
  {:else if store.segmentation.segmentMode === 'chunkedBlocks'}
    <Field
      label="Chunk length"
      labelAs="span"
      headerValue={{
        value: store.segmentation.chunkMinScale,
        format: () =>
          `${store.segmentation.chunkMinScale.toFixed(2)}x - ${store.segmentation.chunkMaxScale.toFixed(2)}x`,
      }}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          range
          bind:valueLow={store.segmentation.chunkMinScale}
          bind:valueHigh={store.segmentation.chunkMaxScale}
          min={FIDENZA_PARAM_SCHEMA.chunkMinScale.min}
          max={FIDENZA_PARAM_SCHEMA.chunkMaxScale.max}
          step={FIDENZA_PARAM_SCHEMA.chunkMaxScale.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Chunk skew"
      labelAs="span"
      headerValue={fixedHeaderValue(store.segmentation.chunkSkew, 1)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.chunkSkew}
          min={FIDENZA_PARAM_SCHEMA.chunkSkew.min}
          max={FIDENZA_PARAM_SCHEMA.chunkSkew.max}
          step={FIDENZA_PARAM_SCHEMA.chunkSkew.step}
          origin="center"
        />
      {/snippet}
    </Field>
  {:else}
    <Field
      label="Segments per side"
      labelAs="span"
      headerValue={headerValue(store.segmentation.segmentCountPerSide)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.segmentCountPerSide}
          min={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.min}
          max={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.max}
          step={FIDENZA_PARAM_SCHEMA.segmentCountPerSide.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Segment span"
      labelAs="span"
      headerValue={fixedHeaderValue(store.segmentation.segmentSpan, 2)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.segmentSpan}
          min={FIDENZA_PARAM_SCHEMA.segmentSpan.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSpan.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSpan.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Segment variance"
      labelAs="span"
      headerValue={fixedHeaderValue(store.segmentation.segmentSpanVariance, 2)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.segmentSpanVariance}
          min={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSpanVariance.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Center body bias"
      labelAs="span"
      headerValue={fixedHeaderValue(store.segmentation.centerBodyBias, 2)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.centerBodyBias}
          min={FIDENZA_PARAM_SCHEMA.centerBodyBias.min}
          max={FIDENZA_PARAM_SCHEMA.centerBodyBias.max}
          step={FIDENZA_PARAM_SCHEMA.centerBodyBias.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Symmetry"
      labelAs="span"
      headerValue={fixedHeaderValue(store.segmentation.segmentSymmetry, 2)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.segmentation.segmentSymmetry}
          min={FIDENZA_PARAM_SCHEMA.segmentSymmetry.min}
          max={FIDENZA_PARAM_SCHEMA.segmentSymmetry.max}
          step={FIDENZA_PARAM_SCHEMA.segmentSymmetry.step}
        />
      {/snippet}
    </Field>
  {/if}
</FieldGroup>

<!-- ─── Rendering ────────────────────────────────────────────────────────── -->
<FieldGroup label="Rendering" variant="section">
  <Field label="Render mode" labelAs="span">
    {#snippet children(control)}
      <Select
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.rendering.renderMode}
        options={renderModeOptions}
      />
    {/snippet}
  </Field>

  {#if store.rendering.renderMode === 'solid'}
    <Field
      label="Edge stroke weight"
      labelAs="span"
      headerValue={headerValue(store.rendering.edgeStrokeWeight)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.edgeStrokeWeight}
          min={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.min}
          max={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.max}
          step={FIDENZA_PARAM_SCHEMA.edgeStrokeWeight.step}
        />
      {/snippet}
    </Field>
    {#if store.rendering.edgeStrokeWeight > 0}
      <Field
        label="Edge stroke opacity"
        labelAs="span"
        headerValue={headerValue(store.rendering.edgeStrokeOpacity, '%')}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.rendering.edgeStrokeOpacity}
            min={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.min}
            max={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.max}
            step={FIDENZA_PARAM_SCHEMA.edgeStrokeOpacity.step}
          />
        {/snippet}
      </Field>
    {/if}
    <Field label="Boil amount" labelAs="span" headerValue={headerValue(store.rendering.boilAmount)}>
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.boilAmount}
          min={FIDENZA_PARAM_SCHEMA.boilAmount.min}
          max={FIDENZA_PARAM_SCHEMA.boilAmount.max}
          step={FIDENZA_PARAM_SCHEMA.boilAmount.step}
        />
      {/snippet}
    </Field>
  {/if}

  {#if store.rendering.renderMode === 'brush' || store.rendering.renderMode === 'strands'}
    <Field
      label="Brush density"
      labelAs="span"
      headerValue={fixedHeaderValue(store.rendering.brushDensity, 1)}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.brushDensity}
          min={FIDENZA_PARAM_SCHEMA.brushDensity.min}
          max={FIDENZA_PARAM_SCHEMA.brushDensity.max}
          step={FIDENZA_PARAM_SCHEMA.brushDensity.step}
        />
      {/snippet}
    </Field>
    <Field label="Brush noise" labelAs="span" headerValue={headerValue(store.rendering.brushNoise)}>
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.brushNoise}
          min={FIDENZA_PARAM_SCHEMA.brushNoise.min}
          max={FIDENZA_PARAM_SCHEMA.brushNoise.max}
          step={FIDENZA_PARAM_SCHEMA.brushNoise.step}
        />
      {/snippet}
    </Field>
    <Field
      label="Brush opacity"
      labelAs="span"
      headerValue={headerValue(store.rendering.brushOpacity, '%')}
    >
      {#snippet children(control)}
        <Slider
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          bind:value={store.rendering.brushOpacity}
          min={FIDENZA_PARAM_SCHEMA.brushOpacity.min}
          max={FIDENZA_PARAM_SCHEMA.brushOpacity.max}
          step={FIDENZA_PARAM_SCHEMA.brushOpacity.step}
        />
      {/snippet}
    </Field>
    {#if store.rendering.renderMode === 'brush'}
      <Field
        label="Brush span jitter"
        labelAs="span"
        headerValue={fixedHeaderValue(store.rendering.brushSpanJitter, 2)}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.rendering.brushSpanJitter}
            min={FIDENZA_PARAM_SCHEMA.brushSpanJitter.min}
            max={FIDENZA_PARAM_SCHEMA.brushSpanJitter.max}
            step={FIDENZA_PARAM_SCHEMA.brushSpanJitter.step}
          />
        {/snippet}
      </Field>
      <Field
        label="Brush boil"
        labelAs="span"
        headerValue={fixedHeaderValue(store.rendering.brushBoil, 2)}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            bind:value={store.rendering.brushBoil}
            min={FIDENZA_PARAM_SCHEMA.brushBoil.min}
            max={FIDENZA_PARAM_SCHEMA.brushBoil.max}
            step={FIDENZA_PARAM_SCHEMA.brushBoil.step}
          />
        {/snippet}
      </Field>
    {/if}
  {/if}
</FieldGroup>

<!-- ─── Appearance ───────────────────────────────────────────────────────── -->
<FieldGroup label="Appearance" variant="section">
  <Field label="Palette" labelAs="span">
    {#snippet children(control)}
      <Select
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.appearance.paletteKey}
        options={paletteOptions}
      />
    {/snippet}
  </Field>
  <Field label="Texture" labelAs="span">
    {#snippet children(control)}
      <Select
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.appearance.texture}
        options={textureOptions}
      />
    {/snippet}
  </Field>
</FieldGroup>

<FieldGroup label="Canvas" variant="section">
  <Field
    label="Canvas width"
    labelAs="span"
    headerValue={headerValue(store.shape.canvasWidth, 'px')}
  >
    {#snippet children(control)}
      <Slider
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.shape.canvasWidth}
        min={FIDENZA_PARAM_SCHEMA.canvasWidth.min}
        max={FIDENZA_PARAM_SCHEMA.canvasWidth.max}
        step={FIDENZA_PARAM_SCHEMA.canvasWidth.step}
      />
    {/snippet}
  </Field>
  <Field
    label="Canvas height"
    labelAs="span"
    headerValue={headerValue(store.shape.canvasHeight, 'px')}
  >
    {#snippet children(control)}
      <Slider
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.shape.canvasHeight}
        min={FIDENZA_PARAM_SCHEMA.canvasHeight.min}
        max={FIDENZA_PARAM_SCHEMA.canvasHeight.max}
        step={FIDENZA_PARAM_SCHEMA.canvasHeight.step}
      />
    {/snippet}
  </Field>
  <CardDivider />
  <Field label="Border width" labelAs="span" headerValue={headerValue(store.shape.borderWidth)}>
    {#snippet children(control)}
      <Slider
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.shape.borderWidth}
        min={FIDENZA_PARAM_SCHEMA.borderWidth.min}
        max={FIDENZA_PARAM_SCHEMA.borderWidth.max}
        step={FIDENZA_PARAM_SCHEMA.borderWidth.step}
      />
    {/snippet}
  </Field>
  <Field label="Margin inset" labelAs="span" headerValue={headerValue(store.shape.marginInset)}>
    {#snippet children(control)}
      <Slider
        id={control.id}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        bind:value={store.shape.marginInset}
        min={FIDENZA_PARAM_SCHEMA.marginInset.min}
        max={FIDENZA_PARAM_SCHEMA.marginInset.max}
        step={FIDENZA_PARAM_SCHEMA.marginInset.step}
      />
    {/snippet}
  </Field>
</FieldGroup>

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
    {#if onExportPng}
      <Button onclick={onExportPng}>Export PNG</Button>
    {/if}
    {#if onExportSvg}
      <Button onclick={onExportSvg}>Export SVG</Button>
    {/if}
  </ButtonGroup>
</div>

<style>
  .add-row,
  .remove-row {
    padding: 0.4rem 0 0;
  }

  .seed-readout {
    display: flex;
    align-items: center;
    min-height: 4rem;
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    font-size: 1.1rem;
    color: var(--text);
  }

  .seed-readout code {
    font-family: var(--font-sans);
  }

  .seed-secondary-action {
    padding-top: 0.6rem;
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

  .formula-hint {
    font-size: 1rem;
    color: var(--text-muted);
    margin-top: 0.4rem;
    line-height: 1.5;
  }
</style>
