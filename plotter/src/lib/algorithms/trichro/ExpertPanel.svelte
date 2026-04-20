<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import {
    TRICHRO_DIRECTIONS,
    TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES,
    TRICHRO_PALETTE_MODES,
    TRICHRO_PALETTE_NAMES,
    TRICHRO_PALETTE_RANGE_VALUES,
    setAllTrichroSeeds,
    type TrichroParams,
  } from './params.ts';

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

  const paletteOptions = TRICHRO_PALETTE_NAMES.map((value) => ({ value, label: value }));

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

  const labelOffsetOptions = TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES.map((value) => ({
    value,
    label:
      value === 'default' ? 'Default' : value === 'diagonal' ? 'Diagonal' : 'None',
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
  <ButtonGroup variant="spaced">
    <Button onclick={randomizeSeed}>Randomize Seed</Button>
    {#if onSwitchToExplore}
      <Button onclick={onSwitchToExplore}>Back to Explore</Button>
    {/if}
  </ButtonGroup>

  <FieldGroup label="Seed" variant="section">
    <NumberInput
      value={store.structure.seed}
      min={0}
      max={0x3fffffff}
      step={1}
      onchange={handleSeedChange}
    />
  </FieldGroup>

  <FieldGroup label="Palette" variant="section">
    <div class="field-stack">
      <Select
        value={store.palette.activePaletteName}
        options={paletteOptions}
        onchange={(value) => (store.palette.activePaletteName = value)}
      />
      <Select
        value={store.palette.paletteMode}
        options={paletteModeOptions}
        onchange={(value) => (store.palette.paletteMode = value)}
      />
      <Field label="Palette Field Tension" labelAs="span" headerValue={{ value: store.palette.fieldTension, decimals: 0 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.fieldTension}
            min={10}
            max={200}
            step={1}
          />
        {/snippet}
      </Field>
      <Field label="Centroid Palette Chance" labelAs="span" headerValue={{ value: store.structure.centroidChance, decimals: 0 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.centroidChance}
            min={0}
            max={100}
            step={1}
          />
        {/snippet}
      </Field>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Base Palette Range</p>
          <Select
            value={String(store.palette.variantRangeBase)}
            options={paletteRangeOptions}
            onchange={(value) => (store.palette.variantRangeBase = Number(value) as 10 | 40 | 70 | 100)}
          />
        </div>
        <div>
          <p class="slider-label">Alt Palette Range</p>
          <Select
            value={String(store.palette.variantRangeAlt)}
            options={paletteRangeOptions}
            onchange={(value) => (store.palette.variantRangeAlt = Number(value) as 10 | 40 | 70 | 100)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <Field label="Palette Divisions X" labelAs="span" headerValue={{ value: store.palette.divisionsX, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.palette.divisionsX}
              min={0}
              max={8}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Palette Divisions Y" labelAs="span" headerValue={{ value: store.palette.divisionsY, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.palette.divisionsY}
              min={0}
              max={8}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Separate Variants</p>
          <Select
            value={store.structure.separatePaletteVariants ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.structure.separatePaletteVariants = next))}
          />
        </div>
        <div>
          <p class="slider-label">Single Palette Mode</p>
          <Select
            value={store.palette.singlePaletteMode ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.palette.singlePaletteMode = next))}
          />
        </div>
      </div>
      <Field label="Palette Lightness Jitter" labelAs="span" headerValue={{ value: store.palette.lightnessJitter, decimals: 2 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.lightnessJitter}
            min={0}
            max={0.4}
            step={0.01}
          />
        {/snippet}
      </Field>
      <Field label="Palette Lightness Noise Scale" labelAs="span" headerValue={{ value: store.palette.lightnessNoiseScale, decimals: 0 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.palette.lightnessNoiseScale}
            min={1}
            max={200}
            step={1}
          />
        {/snippet}
      </Field>
      <Select
        value={store.palette.labelLightnessOffsetsMode}
        options={labelOffsetOptions}
        onchange={(value) => (store.palette.labelLightnessOffsetsMode = value)}
      />
    </div>
  </FieldGroup>

  <FieldGroup label="Structure" variant="section">
    <div class="field-stack">
      <Field label="Grid Cell Size" labelAs="span" headerValue={{ value: store.structure.gridCellSize, decimals: 0 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.gridCellSize}
            min={25}
            max={150}
            step={1}
          />
        {/snippet}
      </Field>
      <div class="field-grid field-grid-two">
        <Field label="Max Shape Width" labelAs="span" headerValue={{ value: store.structure.maxShapeWidthCells, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.maxShapeWidthCells}
              min={1}
              max={8}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Max Shape Height" labelAs="span" headerValue={{ value: store.structure.maxShapeHeightCells, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.maxShapeHeightCells}
              min={1}
              max={8}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div class="field-grid field-grid-two">
        <Field label="Width Variation" labelAs="span" headerValue={{ value: store.structure.widthNoiseScale, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.widthNoiseScale}
              min={1}
              max={1500}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Height Variation" labelAs="span" headerValue={{ value: store.structure.heightNoiseScale, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.heightNoiseScale}
              min={1}
              max={1500}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div class="field-grid field-grid-two">
        <Field label="Max Step Count" labelAs="span" headerValue={{ value: store.structure.maxStepCount, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.maxStepCount}
              min={0}
              max={8}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Extrusion Noise Scale" labelAs="span" headerValue={{ value: store.structure.extrusionNoiseScale, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.extrusionNoiseScale}
              min={1}
              max={1000}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div class="field-grid field-grid-three">
        <Field label="Box Weight" labelAs="span" headerValue={{ value: store.structure.boxShapeWeight, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.boxShapeWeight}
              min={0}
              max={4}
              step={0.25}
            />
          {/snippet}
        </Field>
        <Field label="Stepped Weight" labelAs="span" headerValue={{ value: store.structure.steppedShapeWeight, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.steppedShapeWeight}
              min={0}
              max={4}
              step={0.25}
            />
          {/snippet}
        </Field>
        <Field label="Cut Corner Weight" labelAs="span" headerValue={{ value: store.structure.cutCornerShapeWeight, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.cutCornerShapeWeight}
              min={0}
              max={4}
              step={0.25}
            />
          {/snippet}
        </Field>
      </div>
      <Field label="Fill Target" labelAs="span" headerValue={{ value: store.structure.targetFillPercent, decimals: 1 }}>
        {#snippet children(control)}
          <Slider
            id={control.id}
            aria-labelledby={control.labelId}
            bind:value={store.structure.targetFillPercent}
            min={95}
            max={100}
            step={0.1}
          />
        {/snippet}
      </Field>
      <div class="field-grid field-grid-three">
        <Field label="Group Skip Chance" labelAs="span" headerValue={{ value: store.structure.groupSkipChance, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.groupSkipChance}
              min={0}
              max={100}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Polygon Prune Chance" labelAs="span" headerValue={{ value: store.structure.polygonPruneChance, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.polygonPruneChance}
              min={0}
              max={100}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Echo Copy Chance" labelAs="span" headerValue={{ value: store.structure.echoCopyChance, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.echoCopyChance}
              min={0}
              max={100}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div class="field-grid field-grid-two">
        <Field label="Max Echo Copies" labelAs="span" headerValue={{ value: store.structure.maxEchoCopies, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.maxEchoCopies}
              min={0}
              max={6}
              step={1}
            />
          {/snippet}
        </Field>
        <div>
          <p class="slider-label">Allow Fractional Extrusions</p>
          <Select
            value={store.structure.allowFractionalExtrusions ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.structure.allowFractionalExtrusions = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Forced Extrusion Direction</p>
          <Select
            value={getDirectionValue(store.structure.forcedExtrusionDirection)}
            options={directionOptions}
            onchange={(value) => setDirectionValue(value, (next) => (store.structure.forcedExtrusionDirection = next))}
          />
        </div>
        <div>
          <p class="slider-label">Forced Step Direction</p>
          <Select
            value={getDirectionValue(store.structure.forcedStepDirection)}
            options={directionOptions}
            onchange={(value) => setDirectionValue(value, (next) => (store.structure.forcedStepDirection = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Grid Replication</p>
          <Select
            value={store.structure.enableGridReplication ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.structure.enableGridReplication = next))}
          />
        </div>
        <div>
          <p class="slider-label">Reject Near Frame</p>
          <Select
            value={store.structure.rejectNearFrame ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.structure.rejectNearFrame = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Replication Tile Width</p>
          <NumberInput
            value={store.structure.replicationTileSize[0]}
            min={1}
            max={12}
            step={1}
            onchange={(value) => (store.structure.replicationTileSize = [value, store.structure.replicationTileSize[1]])}
          />
        </div>
        <div>
          <p class="slider-label">Replication Tile Height</p>
          <NumberInput
            value={store.structure.replicationTileSize[1]}
            min={1}
            max={12}
            step={1}
            onchange={(value) => (store.structure.replicationTileSize = [store.structure.replicationTileSize[0], value])}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <Field label="Frame Threshold Px" labelAs="span" headerValue={{ value: store.structure.frameThresholdPx, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameThresholdPx}
              min={0}
              max={200}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Frame Threshold Warp" labelAs="span" headerValue={{ value: store.structure.frameThresholdWarp, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameThresholdWarp}
              min={0}
              max={2}
              step={0.05}
            />
          {/snippet}
        </Field>
        <Field label="Frame Noise Scale" labelAs="span" headerValue={{ value: store.structure.frameNoiseScale, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.structure.frameNoiseScale}
              min={1}
              max={200}
              step={1}
            />
          {/snippet}
        </Field>
      </div>
      <div>
        <p class="slider-label">Detail Pass</p>
        <Select
          value={store.structure.applyDetailPass ? 'on' : 'off'}
          options={booleanOptions}
          onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.structure.applyDetailPass = next))}
        />
      </div>
      {#if store.structure.applyDetailPass}
        <div class="field-grid field-grid-two">
          <Field label="Detail Threshold" labelAs="span" headerValue={{ value: store.structure.detailNoiseThreshold, decimals: 2 }}>
            {#snippet children(control)}
              <Slider
                id={control.id}
                aria-labelledby={control.labelId}
                bind:value={store.structure.detailNoiseThreshold}
                min={0}
                max={1}
                step={0.01}
              />
            {/snippet}
          </Field>
          <Field label="Detail Scale" labelAs="span" headerValue={{ value: store.structure.detailNoiseScale, decimals: 1 }}>
            {#snippet children(control)}
              <Slider
                id={control.id}
                aria-labelledby={control.labelId}
                bind:value={store.structure.detailNoiseScale}
                min={0.1}
                max={5}
                step={0.1}
              />
            {/snippet}
          </Field>
        </div>
      {/if}
    </div>
  </FieldGroup>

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
        <Field label="Spread" labelAs="span" headerValue={{ value: store.displacement.warpScale, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.warpScale}
              min={0}
              max={5}
              step={0.05}
            />
          {/snippet}
        </Field>
        <Field label="Strength" labelAs="span" headerValue={{ value: store.displacement.warpStrength, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.warpStrength}
              min={0}
              max={2}
              step={0.05}
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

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
        <Field label="Cluster Size" labelAs="span" headerValue={{ value: store.displacement.spiralMapScale, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralMapScale}
              min={100}
              max={1500}
              step={10}
            />
          {/snippet}
        </Field>
        <Field label="Radius" labelAs="span" headerValue={{ value: store.displacement.spiralizeScale, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralizeScale}
              min={0.25}
              max={2}
              step={0.05}
            />
          {/snippet}
        </Field>
        <Field label="Strength" labelAs="span" headerValue={{ value: store.displacement.spiralizeStrength, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.spiralizeStrength}
              min={0}
              max={2.5}
              step={0.05}
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  <FieldGroup label="Wave" variant="section">
    <div class="field-stack">
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Warp X</p>
          <Select
            value={store.displacement.enableWaveWarpX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveWarpX = next))}
          />
        </div>
        <div>
          <p class="slider-label">Warp Y</p>
          <Select
            value={store.displacement.enableWaveWarpY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveWarpY = next))}
          />
        </div>
        <div>
          <p class="slider-label">Noise Map</p>
          <Select
            value={store.displacement.enableWaveNoiseMap ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveNoiseMap = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Cross-axis X</p>
          <Select
            value={store.displacement.enableWaveOffAxisX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveOffAxisX = next))}
          />
        </div>
        <div>
          <p class="slider-label">Cross-axis Y</p>
          <Select
            value={store.displacement.enableWaveOffAxisY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveOffAxisY = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <Field label="Frequency X" labelAs="span" headerValue={{ value: store.displacement.waveWarpXMultiplier, decimals: 1 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.waveWarpXMultiplier}
              min={0}
              max={4}
              step={0.1}
            />
          {/snippet}
        </Field>
        <Field label="Frequency Y" labelAs="span" headerValue={{ value: store.displacement.waveWarpYMultiplier, decimals: 1 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.waveWarpYMultiplier}
              min={0}
              max={4}
              step={0.1}
            />
          {/snippet}
        </Field>
        <Field label="Amplitude" labelAs="span" headerValue={{ value: store.displacement.waveWarpDivisor, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.waveWarpDivisor}
              min={0.25}
              max={4}
              step={0.05}
            />
          {/snippet}
        </Field>
      </div>
    </div>
  </FieldGroup>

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
        <Field label="Scale" labelAs="span" headerValue={{ value: store.displacement.paletteSwapScale, decimals: 3 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapScale}
              min={0}
              max={0.1}
              step={0.001}
            />
          {/snippet}
        </Field>
        <Field label="Width" labelAs="span" headerValue={{ value: store.displacement.paletteSwapWidth, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapWidth}
              min={0}
              max={1}
              step={0.01}
            />
          {/snippet}
        </Field>
        <Field label="Offset" labelAs="span" headerValue={{ value: store.displacement.paletteSwapOffset, decimals: 4 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.displacement.paletteSwapOffset}
              min={0}
              max={0.02}
              step={0.0005}
            />
          {/snippet}
        </Field>
      </div>
    {/if}
  </FieldGroup>

  <FieldGroup label="Line / Shading" variant="section">
    <div class="field-stack">
      <div class="field-grid field-grid-three">
        <Field label="Outline Chance" labelAs="span" headerValue={{ value: store.line.outlineChance, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.line.outlineChance}
              min={0}
              max={100}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Grid Bleed Through" labelAs="span" headerValue={{ value: store.overlay.gridBleedThroughChance, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.overlay.gridBleedThroughChance}
              min={0}
              max={100}
              step={1}
            />
          {/snippet}
        </Field>
        <div>
          <p class="slider-label">Stroke Border</p>
          <Select
            value={store.line.strokeBorder ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.line.strokeBorder = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <Field label="Line Thickness" labelAs="span" headerValue={{ value: store.line.lineThickness, decimals: 1 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.line.lineThickness}
              min={0}
              max={3}
              step={0.1}
            />
          {/snippet}
        </Field>
        <Field label="Line Contrast" labelAs="span" headerValue={{ value: store.line.lineContrast, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.line.lineContrast}
              min={0}
              max={1}
              step={0.01}
            />
          {/snippet}
        </Field>
        <Field label="Shading Strength" labelAs="span" headerValue={{ value: store.line.shadingStrength, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.line.shadingStrength}
              min={0.1}
              max={0.8}
              step={0.01}
            />
          {/snippet}
        </Field>
      </div>
    </div>
  </FieldGroup>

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
        <Field label="Divisions" labelAs="span" headerValue={{ value: store.overlay.drawGridDivisions, decimals: 0 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.overlay.drawGridDivisions}
              min={1}
              max={3}
              step={1}
            />
          {/snippet}
        </Field>
        <Field label="Line Weight" labelAs="span" headerValue={{ value: store.overlay.gridLineWeight, decimals: 2 }}>
          {#snippet children(control)}
            <Slider
              id={control.id}
              aria-labelledby={control.labelId}
              bind:value={store.overlay.gridLineWeight}
              min={0.25}
              max={2}
              step={0.05}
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

  .toggle-detail {
    margin-top: 0.8rem;
  }

  .field-grid {
    display: grid;
    gap: 1.2rem;
  }

  .field-grid-two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .field-grid-three {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .slider-label {
    margin: 0 0 0.5rem;
    font-size: 1.1rem;
    color: var(--text-subtle);
  }

  @media (max-width: 720px) {
    .field-grid-two,
    .field-grid-three {
      grid-template-columns: 1fr;
    }
  }
</style>
