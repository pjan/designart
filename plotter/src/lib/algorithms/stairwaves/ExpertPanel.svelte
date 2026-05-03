<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import type { SelectOption } from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import {
    STAIRWAVES_BOOLEAN_TRAITS,
    setAllStairwavesSeeds,
    type StairwavesParams,
  } from './params.ts';
  import { STAIRWAVES_PALETTE_NAMES, cloneStairwavesPalette } from './palettes.ts';
  import { decodeSeed, normalizeTraits, replaceEntropy, traitsToParams } from './explore-spec.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportPng = undefined,
    onExportSvg = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: StairwavesParams;
    onRegenerate: () => void;
    onExportPng?(): void;
    onExportSvg?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const booleanTraitOptions = STAIRWAVES_BOOLEAN_TRAITS.map((value) => ({
    value,
    label: value === 'TRUE' ? 'On' : 'Off',
  }));
  function paletteTrailingVisual(colors: readonly string[]): string {
    return `
      <span style="display:flex;gap:0.2rem;align-items:center;">
        ${colors
          .slice(0, 6)
          .map(
            (hex) => `
          <span
            style="
              width:1.4rem;
              height:1.4rem;
              border-radius:0.2rem;
              flex-shrink:0;
              background:${hex};
              border:1px solid rgba(0,0,0,0.18);
              box-sizing:border-box;
            "
          ></span>`,
          )
          .join('')}
      </span>
    `;
  }

  const paletteOptions: Array<SelectOption<string>> = STAIRWAVES_PALETTE_NAMES.map((value) => {
    const palette = cloneStairwavesPalette(value);
    return {
      value,
      label: value,
      trailingVisual: paletteTrailingVisual([palette.border[0] ?? '#ffffff', ...palette.colors]),
    };
  });
  const toggleOptions = [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ];

  function randomizeSeed() {
    const seed = Math.floor(Math.random() * 0x3fffffff);
    setAllStairwavesSeeds(store, seed);
    onRegenerate();
  }

  function handleSeedChange(seed: number) {
    setAllStairwavesSeeds(store, seed);
    onRegenerate();
  }

  function rerollExploreVariation() {
    if (store.exploreSeed == null) return;
    const nextExploreSeed = replaceEntropy(store.exploreSeed, Math.floor(Math.random() * 2048));
    const nextTraits = normalizeTraits(decodeSeed(nextExploreSeed));
    const nextBaseline = traitsToParams(nextTraits);

    if (
      !nextBaseline.structure ||
      !nextBaseline.contour ||
      !nextBaseline.palette ||
      !nextBaseline.outline ||
      !nextBaseline.surface ||
      !nextBaseline.material
    ) {
      return;
    }

    store.exploreSeed = nextExploreSeed;
    store.structure.seed = nextBaseline.structure.seed;
    store.contour.seed = nextBaseline.contour.seed;
    store.palette.seed = nextBaseline.palette.seed;
    store.outline.seed = nextBaseline.outline.seed;
    store.surface.seed = nextBaseline.surface.seed;
    store.material.seed = nextBaseline.material.seed;
    onRegenerate();
  }

  function unlinkFromExplore() {
    store.exploreSeed = null;
  }

  function setPalette(value: string) {
    store.palette.activePaletteName = value;
  }

  function setSandSeaRule(value: string) {
    store.palette.preserveSandSeaSpecialCase = value === 'on';
  }

  function setOutlineEnabled(value: string) {
    store.outline.enabled = value === 'on';
  }

  function unevenSurfaceCanRender(): boolean {
    return true;
  }

  function unevenSurfaceActive(): boolean {
    return unevenSurfaceCanRender() && store.surface.unevenSurface === 'TRUE';
  }
</script>

<div class="expert-stack">
  <FieldGroup label="Variation" variant="section">
    {#if store.exploreSeed != null}
      <div class="variation-status">Linked to Explore</div>
      <ButtonGroup fullWidth>
        <Button onclick={rerollExploreVariation}>Reroll</Button>
        {#if onSwitchToExplore}
          <Button onclick={onSwitchToExplore}>Back to Explore</Button>
        {/if}
        <Button variant="full" onclick={unlinkFromExplore}>Unlink</Button>
      </ButtonGroup>
    {:else}
      <Field label="Seed">
        {#snippet children(control)}
          <ButtonGroup fullWidth>
            <NumberInput
              id={control.id}
              aria-describedby={control.describedBy}
              value={store.structure.seed}
              min={0}
              max={0x3fffffff}
              step={1}
              onchange={handleSeedChange}
              showSteppers={false}
            />
            <Button onclick={randomizeSeed}>Randomize</Button>
          </ButtonGroup>
        {/snippet}
      </Field>
    {/if}
  </FieldGroup>

  <FieldGroup label="Structure" variant="section">
    <div class="field-stack">
      <Field
        label="Target Waves"
        labelAs="span"
        headerValue={{ value: store.structure.targetWaveCount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.targetWaveCount}
            min={2}
            max={21}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Top Margin"
        labelAs="span"
        headerValue={{ value: store.structure.topMarginRatio * 100, decimals: 1, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.topMarginRatio}
            min={0}
            max={0.2}
            step={0.005}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Bottom Margin"
        labelAs="span"
        headerValue={{ value: store.structure.bottomMarginRatio * 100, decimals: 1, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.bottomMarginRatio}
            min={0.75}
            max={1}
            step={0.005}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Contour" variant="section">
    <div class="field-stack">
      <Field
        label="Control Points"
        labelAs="span"
        headerValue={{ value: store.contour.controlPointCount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.contour.controlPointCount}
            min={1}
            max={6}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Noise Scale"
        labelAs="span"
        headerValue={{ value: store.contour.noiseScale, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.contour.noiseScale}
            min={0.2}
            max={4}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Noise Amplitude"
        labelAs="span"
        headerValue={{ value: store.contour.noiseAmplitude, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.contour.noiseAmplitude}
            min={0}
            max={2}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Repair Strength"
        labelAs="span"
        headerValue={{ value: store.contour.repairStrength, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.contour.repairStrength}
            min={0}
            max={2}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Palette" variant="section">
    <div class="field-stack">
      <Field label="Palette" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.palette.activePaletteName}
            options={paletteOptions}
            onchange={setPalette}
          />
        {/snippet}
      </Field>
      <Field
        label="Sequence Offset"
        labelAs="span"
        headerValue={{ value: store.palette.sequenceOffset, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.sequenceOffset}
            min={0}
            max={12}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      {#if store.palette.activePaletteName === 'Sand & Sea'}
        <Field label="Low Color Shift" labelAs="span">
          {#snippet children(control)}
            <Select
              id={control.id}
              aria-labelledby={control.labelId}
              value={store.palette.preserveSandSeaSpecialCase ? 'on' : 'off'}
              options={toggleOptions}
              onchange={setSandSeaRule}
            />
          {/snippet}
        </Field>
      {/if}
    </div>
  </FieldGroup>

  <FieldGroup label="Outline" variant="section">
    <div class="field-stack">
      <Field label="Outline" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.outline.enabled ? 'on' : 'off'}
            options={toggleOptions}
            onchange={setOutlineEnabled}
          />
        {/snippet}
      </Field>
      {#if store.outline.enabled}
        <Field
          label="Weight"
          labelAs="span"
          headerValue={{ value: store.outline.weight, decimals: 1 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.outline.weight}
              min={0}
              max={30}
              step={0.5}
              numericInput
            />
          {/snippet}
        </Field>
      {/if}
    </div>
  </FieldGroup>

  <FieldGroup label="Surface" variant="section">
    <div class="field-stack">
      <Field
        label="Hatch Density"
        labelAs="span"
        headerValue={{ value: store.surface.hatchDensity, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.surface.hatchDensity}
            min={0}
            max={800}
            step={10}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Hatch Alpha"
        labelAs="span"
        headerValue={{ value: store.surface.hatchAlpha, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.surface.hatchAlpha}
            min={0}
            max={255}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Shadow Density"
        labelAs="span"
        headerValue={{ value: store.surface.shadowDensity, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.surface.shadowDensity}
            min={0}
            max={700}
            step={10}
            numericInput
          />
        {/snippet}
      </Field>
      {#if unevenSurfaceCanRender()}
        <Field label="Uneven Surface" labelAs="span">
          {#snippet children(control)}
            <Select
              id={control.id}
              aria-labelledby={control.labelId}
              value={store.surface.unevenSurface}
              options={booleanTraitOptions}
              onchange={(value) => {
                store.surface.unevenSurface = value as typeof store.surface.unevenSurface;
              }}
            />
          {/snippet}
        </Field>
      {/if}
      {#if !unevenSurfaceActive()}
        <Field
          label="Shadow Depth"
          labelAs="span"
          headerValue={{ value: store.surface.shadowDepth, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.surface.shadowDepth}
              min={20}
              max={500}
              step={5}
              numericInput
            />
          {/snippet}
        </Field>
      {/if}
      <Field
        label="Shadow Alpha Min"
        labelAs="span"
        headerValue={{ value: store.surface.shadowAlphaMin, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.surface.shadowAlphaMin}
            min={0}
            max={255}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Shadow Alpha Max"
        labelAs="span"
        headerValue={{ value: store.surface.shadowAlphaMax, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.surface.shadowAlphaMax}
            min={0}
            max={255}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Material" variant="section">
    <div class="field-stack">
      <Field
        label="Grain Amount"
        labelAs="span"
        headerValue={{ value: store.material.grainAmount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.grainAmount}
            min={0}
            max={70}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Grain Bias"
        labelAs="span"
        headerValue={{ value: store.material.grainBias, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.grainBias}
            min={-60}
            max={20}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Pixel Density"
        labelAs="span"
        headerValue={{ value: store.material.pixelDensity, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.pixelDensity}
            min={1}
            max={3}
            step={0.5}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Canvas" variant="section">
    <div class="field-stack">
      <Field label="Width" labelAs="span" headerValue={{ value: store.canvas.width, decimals: 0 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.canvas.width}
            min={500}
            max={2000}
            step={10}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Height"
        labelAs="span"
        headerValue={{ value: store.canvas.height, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.canvas.height}
            min={500}
            max={2000}
            step={10}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Border Size"
        labelAs="span"
        headerValue={{ value: store.material.frameThickness, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.frameThickness}
            min={0}
            max={140}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  {#if onExportPng || onExportSvg}
    <ButtonGroup fullWidth>
      {#if onExportPng}
        <Button onclick={onExportPng}>Export PNG</Button>
      {/if}
      {#if onExportSvg}
        <Button onclick={onExportSvg}>Export SVG</Button>
      {/if}
    </ButtonGroup>
  {/if}
</div>

<style>
  .expert-stack,
  .field-stack {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
  }

  .variation-status {
    color: var(--text-muted, var(--text));
    font-size: 0.9rem;
  }
</style>
