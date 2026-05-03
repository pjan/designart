<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import type { SelectOption } from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import {
    TRICHRO_DIRECTIONS,
    TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES,
    TRICHRO_PALETTE_MODES,
    TRICHRO_PALETTE_NAMES,
    TRICHRO_PALETTES,
    TRICHRO_PALETTE_RANGE_VALUES,
    setAllTrichroSeeds,
    type TrichroParams,
  } from './params.ts';
  import { decodeSeed, normalizeTraits, replaceEntropy, traitsToParams } from './explore-spec.ts';

  let {
    store = $bindable(),
    onRegenerate,
    onExportPng = undefined,
    onSwitchToExplore = undefined,
  }: {
    store: TrichroParams;
    onRegenerate: () => void;
    onExportPng?(): void;
    onSwitchToExplore?(): void;
  } = $props();

  const paletteModeOptions = TRICHRO_PALETTE_MODES.map((value) => ({
    value,
    label: value === 'bw' ? 'B&W' : value.charAt(0).toUpperCase() + value.slice(1),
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

  const paletteOptions: Array<SelectOption<string>> = TRICHRO_PALETTE_NAMES.map((value) => {
    const palette = TRICHRO_PALETTES.find((candidate) => candidate.name === value);
    return {
      value,
      label: value,
      trailingVisual: paletteTrailingVisual(
        palette
          ? [palette.bg, palette.line, palette.stroke, ...palette.base, ...palette.accent]
          : [],
      ),
    };
  });

  const booleanOptions = [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ];

  const toggleOptions = [
    { value: 'off', label: 'Off' },
    { value: 'on', label: 'On' },
  ];

  const paletteRangeOptions = TRICHRO_PALETTE_RANGE_VALUES.map((value) => ({
    value: String(value),
    label: `${value}`,
  }));

  const faceShadingOptions = TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES.map((value) => ({
    value,
    label: value === 'default' ? 'Default' : value === 'diagonal' ? 'Diagonal' : 'None',
  }));

  const directionOptions = [
    { value: 'auto', label: 'Auto' },
    ...TRICHRO_DIRECTIONS.map((value) => ({ value, label: directionLabel(value) })),
  ];

  function directionLabel(value: string): string {
    const labels: Record<string, string> = {
      up: 'Up',
      down: 'Down',
      left: 'Left',
      right: 'Right',
      upLeft: 'Up Left',
      upRight: 'Up Right',
      downLeft: 'Down Left',
      downRight: 'Down Right',
    };
    return labels[value] ?? value;
  }

  function randomizeSeed() {
    const seed = Math.floor(Math.random() * 0x3fffffff);
    setAllTrichroSeeds(store, seed);
    onRegenerate();
  }

  function handleSeedChange(seed: number) {
    setAllTrichroSeeds(store, seed);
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
      !nextBaseline.palette ||
      !nextBaseline.line ||
      !nextBaseline.displacement ||
      !nextBaseline.overlay
    ) {
      return;
    }

    store.exploreSeed = nextExploreSeed;
    store.structure.seed = nextBaseline.structure.seed;
    store.palette.seed = nextBaseline.palette.seed;
    store.line.seed = nextBaseline.line.seed;
    store.displacement.seed = nextBaseline.displacement.seed;
    store.overlay.seed = nextBaseline.overlay.seed;
    onRegenerate();
  }

  function unlinkFromExplore() {
    store.exploreSeed = null;
  }

  function setBoolean(target: 'on' | 'off', assign: (value: boolean) => void) {
    assign(target === 'on');
  }

  function getDirectionValue(value: string | null): string {
    return value ?? 'auto';
  }

  function setDirectionValue(
    value: string,
    assign: (next: typeof store.structure.forcedExtrusionDirection) => void,
  ) {
    assign(value === 'auto' ? null : (value as typeof store.structure.forcedExtrusionDirection));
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

  <!-- ─── Palette ──────────────────────────────────────────────────────────── -->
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
      <Field label="Mode" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.palette.paletteMode}
            options={paletteModeOptions}
            onchange={(value) => (store.palette.paletteMode = value)}
          />
        {/snippet}
      </Field>
      <Field
        label="Color Spread"
        labelAs="span"
        headerValue={{ value: store.palette.fieldTension, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.fieldTension}
            min={10}
            max={200}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Divisions X"
        labelAs="span"
        headerValue={{ value: store.palette.divisionsX, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.divisionsX}
            min={0}
            max={8}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Divisions Y"
        labelAs="span"
        headerValue={{ value: store.palette.divisionsY, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.divisionsY}
            min={0}
            max={8}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Primary Range" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={String(store.palette.variantRangeBase)}
            options={paletteRangeOptions}
            onchange={(value) =>
              (store.palette.variantRangeBase = Number(value) as 10 | 40 | 70 | 100)}
          />
        {/snippet}
      </Field>
      <Field label="Secondary Range" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={String(store.palette.variantRangeAlt)}
            options={paletteRangeOptions}
            onchange={(value) =>
              (store.palette.variantRangeAlt = Number(value) as 10 | 40 | 70 | 100)}
          />
        {/snippet}
      </Field>
      <Field label="Separate Variants" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.separatePaletteVariants ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.structure.separatePaletteVariants = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Single Palette" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.palette.singlePaletteMode ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(value as 'on' | 'off', (next) => (store.palette.singlePaletteMode = next))}
          />
        {/snippet}
      </Field>
      <Field
        label="Centroid Anchoring"
        labelAs="span"
        headerValue={{ value: store.structure.centroidChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.centroidChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Lightness Variation"
        labelAs="span"
        headerValue={{ value: store.palette.lightnessJitter, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.lightnessJitter}
            min={0}
            max={0.4}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Lightness Scale"
        labelAs="span"
        headerValue={{ value: store.palette.lightnessNoiseScale, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.lightnessNoiseScale}
            min={1}
            max={200}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Face Shading" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.palette.labelLightnessOffsetsMode}
            options={faceShadingOptions}
            onchange={(value) => (store.palette.labelLightnessOffsetsMode = value)}
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <!-- ─── Composition ──────────────────────────────────────────────────────── -->
  <FieldGroup label="Composition" variant="section">
    <div class="field-stack">
      <Field
        label="Cell Size"
        labelAs="span"
        headerValue={{ value: store.structure.gridCellSize, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.gridCellSize}
            min={25}
            max={150}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Max Width"
        labelAs="span"
        headerValue={{ value: store.structure.maxShapeWidthCells, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.maxShapeWidthCells}
            min={1}
            max={8}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Max Height"
        labelAs="span"
        headerValue={{ value: store.structure.maxShapeHeightCells, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.maxShapeHeightCells}
            min={1}
            max={8}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Width Variation"
        labelAs="span"
        headerValue={{ value: store.structure.widthNoiseScale, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.widthNoiseScale}
            min={1}
            max={1500}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Height Variation"
        labelAs="span"
        headerValue={{ value: store.structure.heightNoiseScale, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.heightNoiseScale}
            min={1}
            max={1500}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Max Steps"
        labelAs="span"
        headerValue={{ value: store.structure.maxStepCount, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.maxStepCount}
            min={0}
            max={8}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Extrusion Scale"
        labelAs="span"
        headerValue={{ value: store.structure.extrusionNoiseScale, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.extrusionNoiseScale}
            min={1}
            max={1000}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Fractional Steps" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.allowFractionalExtrusions ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.structure.allowFractionalExtrusions = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Force Direction" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={getDirectionValue(store.structure.forcedExtrusionDirection)}
            options={directionOptions}
            onchange={(value) =>
              setDirectionValue(value, (next) => (store.structure.forcedExtrusionDirection = next))}
          />
        {/snippet}
      </Field>
      <Field label="Force Step Direction" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={getDirectionValue(store.structure.forcedStepDirection)}
            options={directionOptions}
            onchange={(value) =>
              setDirectionValue(value, (next) => (store.structure.forcedStepDirection = next))}
          />
        {/snippet}
      </Field>
      <Field
        label="Box Weight"
        labelAs="span"
        headerValue={{ value: store.structure.boxShapeWeight, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.boxShapeWeight}
            min={0}
            max={4}
            step={0.25}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Stepped Weight"
        labelAs="span"
        headerValue={{ value: store.structure.steppedShapeWeight, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.steppedShapeWeight}
            min={0}
            max={4}
            step={0.25}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Corner Weight"
        labelAs="span"
        headerValue={{ value: store.structure.cutCornerShapeWeight, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.cutCornerShapeWeight}
            min={0}
            max={4}
            step={0.25}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Fill Target"
        labelAs="span"
        headerValue={{ value: store.structure.targetFillPercent, decimals: 1, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.targetFillPercent}
            min={95}
            max={100}
            step={0.1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Group Skip"
        labelAs="span"
        headerValue={{ value: store.structure.groupSkipChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.groupSkipChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Prune"
        labelAs="span"
        headerValue={{ value: store.structure.polygonPruneChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.polygonPruneChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Echo Chance"
        labelAs="span"
        headerValue={{ value: store.structure.echoCopyChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.echoCopyChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Max Echoes"
        labelAs="span"
        headerValue={{ value: store.structure.maxEchoCopies, decimals: 0 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.maxEchoCopies}
            min={0}
            max={6}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Tiling" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.enableGridReplication ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.structure.enableGridReplication = next),
              )}
          />
        {/snippet}
      </Field>
      {#if store.structure.enableGridReplication}
        <Field label="Tile Width" labelAs="span">
          {#snippet children(control)}
            <NumberInput
              id={control.id}
              aria-labelledby={control.labelId}
              value={store.structure.replicationTileSize[0]}
              min={1}
              max={12}
              step={1}
              onchange={(value) =>
                (store.structure.replicationTileSize = [
                  value,
                  store.structure.replicationTileSize[1],
                ])}
            />
          {/snippet}
        </Field>
        <Field label="Tile Height" labelAs="span">
          {#snippet children(control)}
            <NumberInput
              id={control.id}
              aria-labelledby={control.labelId}
              value={store.structure.replicationTileSize[1]}
              min={1}
              max={12}
              step={1}
              onchange={(value) =>
                (store.structure.replicationTileSize = [
                  store.structure.replicationTileSize[0],
                  value,
                ])}
            />
          {/snippet}
        </Field>
      {/if}
      <Field label="Avoid Frame" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.rejectNearFrame ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(value as 'on' | 'off', (next) => (store.structure.rejectNearFrame = next))}
          />
        {/snippet}
      </Field>
      {#if store.structure.rejectNearFrame}
        <Field
          label="Frame Margin"
          labelAs="span"
          headerValue={{ value: store.structure.frameThresholdPx, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameThresholdPx}
              min={0}
              max={200}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Frame Warp"
          labelAs="span"
          headerValue={{ value: store.structure.frameThresholdWarp, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameThresholdWarp}
              min={0}
              max={2}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Frame Noise"
          labelAs="span"
          headerValue={{ value: store.structure.frameNoiseScale, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameNoiseScale}
              min={1}
              max={200}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
      {/if}
      <Field label="Detail Pass" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.structure.applyDetailPass ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(value as 'on' | 'off', (next) => (store.structure.applyDetailPass = next))}
          />
        {/snippet}
      </Field>
      {#if store.structure.applyDetailPass}
        <Field
          label="Detail Threshold"
          labelAs="span"
          headerValue={{ value: store.structure.detailNoiseThreshold, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.detailNoiseThreshold}
              min={0}
              max={1}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Detail Scale"
          labelAs="span"
          headerValue={{ value: store.structure.detailNoiseScale, decimals: 1 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.detailNoiseScale}
              min={0.1}
              max={5}
              step={0.1}
              numericInput
            />
          {/snippet}
        </Field>
      {/if}
    </div>
  </FieldGroup>

  <!-- ─── Line & Shading ──────────────────────────────────────────────────── -->
  <FieldGroup label="Line & Shading" variant="section">
    <div class="field-stack">
      <Field
        label="Outline Chance"
        labelAs="span"
        headerValue={{ value: store.line.outlineChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.line.outlineChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Grid Bleed"
        labelAs="span"
        headerValue={{ value: store.overlay.gridBleedThroughChance, decimals: 0, suffix: '%' }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.overlay.gridBleedThroughChance}
            min={0}
            max={100}
            step={1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field label="Border Stroke" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.line.strokeBorder ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(value as 'on' | 'off', (next) => (store.line.strokeBorder = next))}
          />
        {/snippet}
      </Field>
      <Field
        label="Thickness"
        labelAs="span"
        headerValue={{ value: store.line.lineThickness, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.line.lineThickness}
            min={0}
            max={3}
            step={0.1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Contrast"
        labelAs="span"
        headerValue={{ value: store.line.lineContrast, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.line.lineContrast}
            min={0}
            max={1}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Shading"
        labelAs="span"
        headerValue={{ value: store.line.shadingStrength, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.line.shadingStrength}
            min={0.1}
            max={0.8}
            step={0.01}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <!-- ─── Grid ─────────────────────────────────────────────────────────────── -->
  <FieldGroup label="Grid" variant="section">
    <SegmentedControl
      value={store.overlay.drawGrid ? 'on' : 'off'}
      options={toggleOptions}
      onchange={(v) => (store.overlay.drawGrid = v === 'on')}
      size="sm"
      fullWidth
    />
    {#if store.overlay.drawGrid}
      <div class="field-stack toggle-detail">
        <Field
          label="Divisions"
          labelAs="span"
          headerValue={{ value: store.overlay.drawGridDivisions, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.overlay.drawGridDivisions}
              min={1}
              max={3}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Line Weight"
          labelAs="span"
          headerValue={{ value: store.overlay.gridLineWeight, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.overlay.gridLineWeight}
              min={0.25}
              max={2}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  <!-- ─── Warp ─────────────────────────────────────────────────────────────── -->
  <FieldGroup label="Warp" variant="section">
    <SegmentedControl
      value={store.displacement.enableWarp ? 'on' : 'off'}
      options={toggleOptions}
      onchange={(v) => (store.displacement.enableWarp = v === 'on')}
      size="sm"
      fullWidth
    />
    {#if store.displacement.enableWarp}
      <div class="field-stack toggle-detail">
        <Field
          label="Spread"
          labelAs="span"
          headerValue={{ value: store.displacement.warpScale, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.warpScale}
              min={0}
              max={5}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Strength"
          labelAs="span"
          headerValue={{ value: store.displacement.warpStrength, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.warpStrength}
              min={0}
              max={2}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  <!-- ─── Spiralize ────────────────────────────────────────────────────────── -->
  <FieldGroup label="Spiralize" variant="section">
    <SegmentedControl
      value={store.displacement.enableSpiralize ? 'on' : 'off'}
      options={toggleOptions}
      onchange={(v) => (store.displacement.enableSpiralize = v === 'on')}
      size="sm"
      fullWidth
    />
    {#if store.displacement.enableSpiralize}
      <div class="field-stack toggle-detail">
        <Field
          label="Cluster Size"
          labelAs="span"
          headerValue={{ value: store.displacement.spiralMapScale, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralMapScale}
              min={100}
              max={1500}
              step={10}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Radius"
          labelAs="span"
          headerValue={{ value: store.displacement.spiralizeScale, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralizeScale}
              min={0.25}
              max={2}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Strength"
          labelAs="span"
          headerValue={{ value: store.displacement.spiralizeStrength, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralizeStrength}
              min={0}
              max={2.5}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  <!-- ─── Wave ─────────────────────────────────────────────────────────────── -->
  <FieldGroup label="Wave" variant="section">
    <div class="field-stack">
      <Field label="Warp X" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.displacement.enableWaveWarpX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.displacement.enableWaveWarpX = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Warp Y" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.displacement.enableWaveWarpY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.displacement.enableWaveWarpY = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Cross-axis X" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.displacement.enableWaveOffAxisX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.displacement.enableWaveOffAxisX = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Cross-axis Y" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.displacement.enableWaveOffAxisY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.displacement.enableWaveOffAxisY = next),
              )}
          />
        {/snippet}
      </Field>
      <Field label="Noise Map" labelAs="span">
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            value={store.displacement.enableWaveNoiseMap ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) =>
              setBoolean(
                value as 'on' | 'off',
                (next) => (store.displacement.enableWaveNoiseMap = next),
              )}
          />
        {/snippet}
      </Field>
      <Field
        label="Frequency X"
        labelAs="span"
        headerValue={{ value: store.displacement.waveWarpXMultiplier, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.displacement.waveWarpXMultiplier}
            min={0}
            max={4}
            step={0.1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Frequency Y"
        labelAs="span"
        headerValue={{ value: store.displacement.waveWarpYMultiplier, decimals: 1 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.displacement.waveWarpYMultiplier}
            min={0}
            max={4}
            step={0.1}
            numericInput
          />
        {/snippet}
      </Field>
      <Field
        label="Amplitude"
        labelAs="span"
        headerValue={{ value: store.displacement.waveWarpDivisor, decimals: 2 }}
      >
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.displacement.waveWarpDivisor}
            min={0.25}
            max={4}
            step={0.05}
            numericInput
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  <!-- ─── Color Swap ───────────────────────────────────────────────────────── -->
  <FieldGroup label="Color Swap" variant="section">
    <SegmentedControl
      value={store.displacement.enablePaletteSwap ? 'on' : 'off'}
      options={toggleOptions}
      onchange={(v) => (store.displacement.enablePaletteSwap = v === 'on')}
      size="sm"
      fullWidth
    />
    {#if store.displacement.enablePaletteSwap}
      <div class="field-stack toggle-detail">
        <Field
          label="Scale"
          labelAs="span"
          headerValue={{ value: store.displacement.paletteSwapScale, decimals: 3 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapScale}
              min={0}
              max={0.1}
              step={0.001}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Width"
          labelAs="span"
          headerValue={{ value: store.displacement.paletteSwapWidth, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapWidth}
              min={0}
              max={1}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>
        <Field
          label="Offset"
          labelAs="span"
          headerValue={{ value: store.displacement.paletteSwapOffset, decimals: 4 }}
        >
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapOffset}
              min={0}
              max={0.02}
              step={0.0005}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  {#if onExportPng}
    <ButtonGroup fullWidth>
      <Button onclick={onExportPng}>Export PNG</Button>
    </ButtonGroup>
  {/if}
</div>

<style>
  .expert-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }

  .field-stack {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
  }

  .variation-status {
    font-size: 1.1rem;
    line-height: 1.5;
    color: var(--text-muted);
  }

  .toggle-detail {
    margin-top: 0.8rem;
  }
</style>
