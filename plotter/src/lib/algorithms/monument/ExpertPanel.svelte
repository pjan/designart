<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import type { SelectOption } from '$lib/components/primitives/Select.svelte';
  import {
    MONUMENT_COLOR_PLACEMENTS,
    MONUMENT_CONSTRUCTIONS,
    MONUMENT_ORIENTATIONS,
    MONUMENT_OUTLINE_MODES,
    MONUMENT_PROCESS_MODES,
    MONUMENT_SURFACES,
    MONUMENT_SVG_DETAIL_MODES,
    setAllMonumentSeeds,
    type MonumentParams,
  } from './params.ts';
  import { decodeSeed, normalizeTraits, replaceEntropy, surfaceDefaults, traitsToParams } from './explore-spec.ts';
  import { MONUMENT_TRIBUTE_TITLES, tributeSwatches } from './palettes.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportPng = undefined,
    onExportSvg = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: MonumentParams;
    onRegenerate: () => void;
    onExportPng?(): void;
    onExportSvg?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  function options<T extends string>(values: readonly T[]): Array<SelectOption<T>> {
    return values.map((value) => ({ value, label: value }));
  }

  function tributeTrailingVisual(title: string): string {
    const swatches = tributeSwatches(title);
    return `
      <span style="display:flex;gap:0.2rem;align-items:center;">
        ${swatches.map((hex) => `<span style="width:1.2rem;height:1.2rem;border-radius:0.2rem;flex-shrink:0;background:${hex};border:1px solid color-mix(in srgb, currentColor 18%, transparent);box-sizing:border-box;"></span>`).join('')}
      </span>
    `;
  }

  const orientationOptions = options(MONUMENT_ORIENTATIONS);
  const constructionOptions = options(MONUMENT_CONSTRUCTIONS);
  const processOptions = options(MONUMENT_PROCESS_MODES);
  const placementOptions = options(MONUMENT_COLOR_PLACEMENTS);
  const outlineOptions = options(MONUMENT_OUTLINE_MODES);
  const surfaceOptions = options(MONUMENT_SURFACES);
  const svgDetailOptions = options(MONUMENT_SVG_DETAIL_MODES);
  const tributeOptions = MONUMENT_TRIBUTE_TITLES.map((title) => ({
    value: title,
    label: title,
    trailingVisual: tributeTrailingVisual(title),
  }));

  function randomizeSeed() {
    setAllMonumentSeeds(store, Math.floor(Math.random() * 0xffffffff));
    onRegenerate();
  }

  function handleSeedChange(seed: number) {
    setAllMonumentSeeds(store, seed);
    onRegenerate();
  }

  function rerollExplore() {
    if (store.exploreSeed == null) return;
    const seed = replaceEntropy(store.exploreSeed, Math.floor(Math.random() * 2048));
    const traits = normalizeTraits(decodeSeed(seed));
    const next = traitsToParams(traits);
    Object.assign(store.structure, next.structure);
    Object.assign(store.process, next.process);
    Object.assign(store.palette, next.palette);
    Object.assign(store.colorPlacement, next.colorPlacement);
    Object.assign(store.outline, next.outline);
    Object.assign(store.surface, next.surface);
    store.exploreSeed = seed;
    onRegenerate();
  }

  function unlinkExplore() {
    store.exploreSeed = null;
  }
</script>

<div class="expert-stack">
  <FieldGroup label="Variation" variant="section">
    {#if store.exploreSeed != null}
      <div class="variation-status">Linked to Explore</div>
      <ButtonGroup fullWidth>
        <Button onclick={rerollExplore}>Reroll</Button>
        {#if onSwitchToExplore}
          <Button onclick={onSwitchToExplore}>Back to Explore</Button>
        {/if}
        <Button variant="full" onclick={unlinkExplore}>Unlink</Button>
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
              max={0xffffffff}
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
      <Field label="Orientation" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.structure.orientation} options={orientationOptions} onchange={(value) => (store.structure.orientation = value)} />
        {/snippet}
      </Field>
      <Field label="Construction" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.structure.construction} options={constructionOptions} onchange={(value) => (store.structure.construction = value)} />
        {/snippet}
      </Field>
      <Field label="Rectangles" labelAs="span" headerValue={{ value: store.structure.rectangleCount, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.structure.rectangleCount} min={1} max={18} step={1} numericInput />
        {/snippet}
      </Field>
      <Field label="Thickness" labelAs="span" headerValue={{ value: store.structure.thickness, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.structure.thickness} min={1} max={6} step={1} numericInput />
        {/snippet}
      </Field>
      <Field label="Extension" labelAs="span" headerValue={{ value: store.structure.extension, decimals: 1 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.structure.extension} min={0} max={2} step={0.5} numericInput />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Process" variant="section">
    <div class="field-stack">
      <Field label="Mode" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.process.mode} options={processOptions} onchange={(value) => (store.process.mode = value)} />
        {/snippet}
      </Field>
      {#if store.process.mode === 'Endcaps'}
        <Field label="Doublecap" labelAs="span">
          {#snippet children(control)}
            <Select
              id={control.id}
              aria-labelledby={control.labelId}
              value={store.process.doublecap ? 'on' : 'off'}
              options={[{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }]}
              onchange={(value) => (store.process.doublecap = value === 'on')}
            />
          {/snippet}
        </Field>
        <Field label="Cap Size" labelAs="span" headerValue={{ value: store.process.capSize, decimals: 1 }}>
          {#snippet children(control)}
            <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.process.capSize} min={0.5} max={8} step={0.5} numericInput />
          {/snippet}
        </Field>
      {/if}
    </div>
  </FieldGroup>

  <FieldGroup label="Palette" variant="section">
    <div class="field-stack">
      <Field label="Tribute" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.palette.tributeTitle} options={tributeOptions} searchable onchange={(value) => (store.palette.tributeTitle = value)} />
        {/snippet}
      </Field>
      <Field label="Palette Size" labelAs="span" headerValue={{ value: store.palette.paletteSize, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.palette.paletteSize} min={1} max={8} step={1} numericInput />
        {/snippet}
      </Field>
      <Field label="Pigment Strength" labelAs="span" headerValue={{ value: store.palette.pigmentStrength, decimals: 2 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.palette.pigmentStrength} min={0} max={1} step={0.01} numericInput />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Color Placement" variant="section">
    <div class="field-stack">
      <Field label="Mode" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.colorPlacement.mode} options={placementOptions} onchange={(value) => (store.colorPlacement.mode = value)} />
        {/snippet}
      </Field>
      <Field label="Large Rect Threshold" labelAs="span" headerValue={{ value: store.colorPlacement.largeRectAreaThreshold, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.colorPlacement.largeRectAreaThreshold} min={1} max={100} step={1} numericInput />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Outline" variant="section">
    <div class="field-stack">
      <Field label="Mode" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.outline.mode} options={outlineOptions} onchange={(value) => (store.outline.mode = value)} />
        {/snippet}
      </Field>
      <Field label="Stroke Scale" labelAs="span" headerValue={{ value: store.outline.strokeScale, decimals: 2 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.outline.strokeScale} min={0.2} max={4} step={0.01} numericInput />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Surface" variant="section">
    <div class="field-stack">
      <Field label="Surface" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.surface.surface} options={surfaceOptions} onchange={(value) => { const defaults = surfaceDefaults(value); store.surface.surface = value; store.surface.pencilDensityScale = defaults.pencilDensityScale; store.surface.paintStrokeCount = defaults.paintStrokeCount; store.surface.outlineDensityScale = defaults.outlineDensityScale; }} />
        {/snippet}
      </Field>
      <Field label="Pencil Density" labelAs="span" headerValue={{ value: store.surface.pencilDensityScale, decimals: 2 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.surface.pencilDensityScale} min={0} max={4} step={0.01} numericInput />
        {/snippet}
      </Field>
      <Field label="Paint Strokes" labelAs="span" headerValue={{ value: store.surface.paintStrokeCount, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.surface.paintStrokeCount} min={0} max={24} step={1} numericInput />
        {/snippet}
      </Field>
      <Field label="Outline Density" labelAs="span" headerValue={{ value: store.surface.outlineDensityScale, decimals: 2 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.surface.outlineDensityScale} min={0} max={4} step={0.01} numericInput />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <FieldGroup label="Canvas" variant="section">
    <div class="field-stack">
      <Field label="Pixel Density" labelAs="span" headerValue={{ value: store.canvas.pixelDensity, decimals: 0 }}>
        {#snippet children(control)}
          <Slider id={control.id} aria-labelledby={control.labelId} bind:value={store.canvas.pixelDensity} min={1} max={4} step={1} numericInput />
        {/snippet}
      </Field>
      <Field label="SVG Detail" labelAs="span">
        {#snippet children(control)}
          <Select id={control.id} aria-labelledby={control.labelId} value={store.canvas.svgDetail} options={svgDetailOptions} onchange={(value) => (store.canvas.svgDetail = value)} />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  {#if onExportPng || onExportSvg}
    <FieldGroup label="Export" variant="section">
      <ButtonGroup fullWidth>
        {#if onExportPng}
          <Button onclick={onExportPng}>Export PNG</Button>
        {/if}
        {#if onExportSvg}
          <Button onclick={onExportSvg}>Export SVG</Button>
        {/if}
      </ButtonGroup>
    </FieldGroup>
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
