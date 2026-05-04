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
    KEEPSAKES_CONDITIONS,
    KEEPSAKES_DENSITIES,
    KEEPSAKES_DISTRIBUTIONS,
    KEEPSAKES_ESSENCES,
    KEEPSAKES_INTENSITIES,
    KEEPSAKES_RADIATIONS,
    KEEPSAKES_SHAPES,
    setAllKeepsakesSeeds,
    type KeepsakesParams,
  } from './params.ts';
  import { KEEPSAKES_PALETTE_NAMES, getKeepsakesPalette } from './palettes.ts';
  import { decodeSeed, normalizeTraits, replaceEntropy, traitsToParams } from './explore-spec.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportPng = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: KeepsakesParams;
    onRegenerate: () => void;
    onExportPng?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const shapeOptions = KEEPSAKES_SHAPES.map((value) => ({ value, label: value }));
  const conditionOptions = KEEPSAKES_CONDITIONS.map((value) => ({ value, label: value }));
  const essenceOptions = KEEPSAKES_ESSENCES.map((value) => ({ value, label: value }));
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

  const paletteOptions: Array<SelectOption<string>> = KEEPSAKES_PALETTE_NAMES.map((value) => {
    const palette = getKeepsakesPalette(value);
    return {
      value,
      label: value,
      trailingVisual: paletteTrailingVisual([
        palette.background,
        palette.main.fill,
        palette.main.stroke,
        ...palette.accents.map((accent) => accent.fill),
      ]),
    };
  });
  const densityOptions = KEEPSAKES_DENSITIES.map((value) => ({ value, label: value }));
  const intensityOptions = KEEPSAKES_INTENSITIES.map((value) => ({ value, label: value }));
  const radiationOptions = KEEPSAKES_RADIATIONS.map((value) => ({ value, label: value }));
  const distributionOptions = KEEPSAKES_DISTRIBUTIONS.map((value) => ({ value, label: value }));
  const booleanOptions = [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ];

  function randomizeSeed() {
    const seed = Math.floor(Math.random() * 0x3fffffff);
    setAllKeepsakesSeeds(store, seed);
    onRegenerate();
  }

  function handleSeedChange(seed: number) {
    setAllKeepsakesSeeds(store, seed);
    onRegenerate();
  }

  function rerollExploreVariation() {
    if (store.exploreSeed == null) return;

    const nextEntropy = Math.floor(Math.random() * 2048);
    const nextExploreSeed = replaceEntropy(store.exploreSeed, nextEntropy);
    const nextTraits = normalizeTraits(decodeSeed(nextExploreSeed));
    const nextBaseline = traitsToParams(nextTraits);

    if (
      !nextBaseline.structure ||
      !nextBaseline.condition ||
      !nextBaseline.essence ||
      !nextBaseline.palette ||
      !nextBaseline.residue ||
      !nextBaseline.material
    ) {
      return;
    }

    store.exploreSeed = nextExploreSeed;
    store.structure.seed = nextBaseline.structure.seed;
    store.condition.seed = nextBaseline.condition.seed;
    store.essence.seed = nextBaseline.essence.seed;
    store.palette.seed = nextBaseline.palette.seed;
    store.residue.seed = nextBaseline.residue.seed;
    store.material.seed = nextBaseline.material.seed;
    onRegenerate();
  }

  function unlinkFromExplore() {
    store.exploreSeed = null;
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
      <Field label="Shape" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.shape}
            options={shapeOptions}
            onchange={(value) => (store.structure.shape = value as typeof store.structure.shape)}
          />
        {/snippet}
      </Field>
      <Field
        label="Grid Density"
        labelAs="span"
        headerValue={{ value: store.structure.gridSize, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.gridSize}
            min={store.structure.shape === 'USDC Plate' ? 96 : 24}
            max={128}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Cell Size"
        labelAs="span"
        headerValue={{ value: store.structure.cellSize, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.cellSize}
            min={3}
            max={10}
            step={0.1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Merge Axis" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.drawFromZPlane ? 'z-plane' : 'depth'}
            options={[
              { value: 'depth', label: 'Depth order' },
              { value: 'z-plane', label: 'Z plane' },
            ]}
            onchange={(value) => (store.structure.drawFromZPlane = value === 'z-plane')}
          />
        {/snippet}
      </Field>
      <Field
        label="Rotate X"
        labelAs="span"
        headerValue={{ value: store.structure.cameraRotateX, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.cameraRotateX}
            min={-60}
            max={60}
            step={0.5}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Rotate Y"
        labelAs="span"
        headerValue={{ value: store.structure.cameraRotateY, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.cameraRotateY}
            min={-90}
            max={90}
            step={0.5}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Rotate Z"
        labelAs="span"
        headerValue={{ value: store.structure.cameraRotateZ, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.cameraRotateZ}
            min={-45}
            max={45}
            step={0.5}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Condition" variant="section">
    <div class="field-stack">
      <Field label="Condition" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.condition.mode}
            options={conditionOptions}
            onchange={(value) => (store.condition.mode = value as typeof store.condition.mode)}
          />
        {/snippet}
      </Field>
      <Field
        label="Erosion Threshold"
        labelAs="span"
        headerValue={{ value: store.condition.erosionThreshold, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.condition.erosionThreshold}
            min={0.05}
            max={1}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Excavations"
        labelAs="span"
        headerValue={{ value: store.condition.excavationCount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.condition.excavationCount}
            min={0}
            max={4}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Essence" variant="section">
    <div class="field-stack">
      <Field label="Essence" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.essence.style}
            options={essenceOptions}
            onchange={(value) => (store.essence.style = value as typeof store.essence.style)}
          />
        {/snippet}
      </Field>
      <Field label="Distribution" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.essence.distribution}
            options={distributionOptions}
            onchange={(value) =>
              (store.essence.distribution = value as typeof store.essence.distribution)}
          />
        {/snippet}
      </Field>
      <Field
        label="Layer Scale"
        labelAs="span"
        headerValue={{ value: store.essence.layerScale, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.essence.layerScale}
            min={0.2}
            max={2}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Band Noise"
        labelAs="span"
        headerValue={{ value: store.essence.noiseAmount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.essence.noiseAmount}
            min={0}
            max={500}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Normal Jitter"
        labelAs="span"
        headerValue={{ value: store.essence.normalJitter, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.essence.normalJitter}
            min={0}
            max={0.35}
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
            onchange={(value) => (store.palette.activePaletteName = value)}
          />
        {/snippet}
      </Field>
      <Field label="Accent Order" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.palette.reverseAccents ? 'reverse' : 'source'}
            options={[
              { value: 'source', label: 'Source' },
              { value: 'reverse', label: 'Reverse' },
            ]}
            onchange={(value) => (store.palette.reverseAccents = value === 'reverse')}
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Residue" variant="section">
    <div class="field-stack">
      <Field label="Residue" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.residue.enabled ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => (store.residue.enabled = value === 'on')}
          />
        {/snippet}
      </Field>
      <Field label="Density" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.residue.density}
            options={densityOptions}
            onchange={(value) => (store.residue.density = value as typeof store.residue.density)}
          />
        {/snippet}
      </Field>
      <Field label="Intensity" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.residue.intensity}
            options={intensityOptions}
            onchange={(value) =>
              (store.residue.intensity = value as typeof store.residue.intensity)}
          />
        {/snippet}
      </Field>
      <Field label="Radiation" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.residue.radiation}
            options={radiationOptions}
            onchange={(value) =>
              (store.residue.radiation = value as typeof store.residue.radiation)}
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Material" variant="section">
    <div class="field-stack">
      <Field
        label="Stroke Blend"
        labelAs="span"
        headerValue={{ value: store.material.strokeBlend, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.strokeBlend}
            min={0}
            max={1}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Min Stroke"
        labelAs="span"
        headerValue={{ value: store.material.strokeWeightMin, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.strokeWeightMin}
            min={0}
            max={4}
            step={0.05}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Max Stroke"
        labelAs="span"
        headerValue={{ value: store.material.strokeWeightMax, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.strokeWeightMax}
            min={0}
            max={6}
            step={0.05}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Surface Grain"
        labelAs="span"
        headerValue={{ value: store.material.surfaceGrain, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.material.surfaceGrain}
            min={0}
            max={1}
            step={0.01}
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
            min={625}
            max={2500}
            step={10}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Border"
        labelAs="span"
        headerValue={{ value: store.canvas.border, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.canvas.border}
            min={0}
            max={80}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Pixel Density"
        labelAs="span"
        headerValue={{ value: store.canvas.pixelDensity, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.canvas.pixelDensity}
            min={1}
            max={3}
            step={0.5}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  {#if onExportPng}
    <ButtonGroup fullWidth>
      <Button onclick={onExportPng}>Export PNG</Button>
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
