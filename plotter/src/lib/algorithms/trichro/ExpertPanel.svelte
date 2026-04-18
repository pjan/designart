<script lang="ts">
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import {
    TRICHRO_DIRECTIONS,
    TRICHRO_LABEL_LIGHTNESS_OFFSET_MODES,
    TRICHRO_PALETTE_MODES,
    TRICHRO_PALETTE_NAMES,
    TRICHRO_PALETTE_RANGE_VALUES,
    TRICHRO_SETUP_PROFILES,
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

  const setupProfileOptions = TRICHRO_SETUP_PROFILES.map((value) => ({
    value,
    label:
      value === 'complexWarped'
        ? 'Complex & Warped'
        : value.charAt(0).toUpperCase() + value.slice(1),
  }));

  const paletteModeOptions = TRICHRO_PALETTE_MODES.map((value) => ({
    value,
    label: value === 'bw' ? 'B&W' : value.charAt(0).toUpperCase() + value.slice(1),
  }));

  const paletteOptions = TRICHRO_PALETTE_NAMES.map((value) => ({ value, label: value }));

  const booleanOptions = [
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
      value === 'default' ? 'Default' : value === 'diagonal' ? 'Diagonal' : 'Zeroed',
  }));

  const directionOptions = [
    { value: 'auto', label: 'Auto' },
    ...TRICHRO_DIRECTIONS.map((value) => ({ value, label: directionLabel(value) })),
  ];

  const drawGridDivisionOptions = [
    { value: '1', label: '1x' },
    { value: '2', label: '2x' },
    { value: '3', label: '3x' },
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
    <Button onclick={onRegenerate}>Regenerate</Button>
    <Button onclick={randomizeSeed}>Randomize Seed</Button>
    {#if onExportPng}
      <Button onclick={onExportPng}>Export PNG</Button>
    {/if}
    {#if onSwitchToExplore}
      <Button onclick={onSwitchToExplore}>Back to Explore</Button>
    {/if}
  </ButtonGroup>

  <FieldGroup label="Seed" variant="section">
    <div class="field-stack">
      <NumberInput
        value={store.structure.seed}
        min={0}
        max={0x3fffffff}
        step={1}
        onchange={handleSeedChange}
      />
      <Select
        value={store.structure.setupProfile}
        options={setupProfileOptions}
        onchange={(value) => (store.structure.setupProfile = value)}
      />
    </div>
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
      <div>
        <p class="slider-label">Palette Field Tension</p>
        <Slider
          value={store.palette.paletteFieldTension}
          min={10}
          max={200}
          step={1}
          oninput={(value) => (store.palette.paletteFieldTension = value)}
          onchange={(value) => (store.palette.paletteFieldTension = value)}
        />
      </div>
      <div>
        <p class="slider-label">Centroid Palette Chance</p>
        <Slider
          value={store.palette.centroidPaletteChance}
          min={0}
          max={100}
          step={1}
          oninput={(value) => (store.palette.centroidPaletteChance = value)}
          onchange={(value) => (store.palette.centroidPaletteChance = value)}
        />
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Base Palette Range</p>
          <Select
            value={String(store.palette.paletteVariantPercentBase)}
            options={paletteRangeOptions}
            onchange={(value) => (store.palette.paletteVariantPercentBase = Number(value) as 10 | 40 | 70 | 100)}
          />
        </div>
        <div>
          <p class="slider-label">Alt Palette Range</p>
          <Select
            value={String(store.palette.paletteVariantPercentAlt)}
            options={paletteRangeOptions}
            onchange={(value) => (store.palette.paletteVariantPercentAlt = Number(value) as 10 | 40 | 70 | 100)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Palette Divisions X</p>
          <Slider
            value={store.palette.paletteDivisionsX}
            min={0}
            max={8}
            step={1}
            oninput={(value) => (store.palette.paletteDivisionsX = value)}
            onchange={(value) => (store.palette.paletteDivisionsX = value)}
          />
        </div>
        <div>
          <p class="slider-label">Palette Divisions Y</p>
          <Slider
            value={store.palette.paletteDivisionsY}
            min={0}
            max={8}
            step={1}
            oninput={(value) => (store.palette.paletteDivisionsY = value)}
            onchange={(value) => (store.palette.paletteDivisionsY = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Separate Variants</p>
          <Select
            value={store.palette.separatePaletteVariants ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.palette.separatePaletteVariants = next))}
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
      <div>
        <p class="slider-label">Palette Lightness Jitter</p>
        <Slider
          value={store.palette.paletteLightnessJitter}
          min={0}
          max={0.4}
          step={0.01}
          oninput={(value) => (store.palette.paletteLightnessJitter = value)}
          onchange={(value) => (store.palette.paletteLightnessJitter = value)}
        />
      </div>
      <div>
        <p class="slider-label">Palette Lightness Noise Scale</p>
        <Slider
          value={store.palette.paletteLightnessNoiseScale}
          min={1}
          max={200}
          step={1}
          oninput={(value) => (store.palette.paletteLightnessNoiseScale = value)}
          onchange={(value) => (store.palette.paletteLightnessNoiseScale = value)}
        />
      </div>
      <Select
        value={store.palette.labelLightnessOffsetsMode}
        options={labelOffsetOptions}
        onchange={(value) => (store.palette.labelLightnessOffsetsMode = value)}
      />
    </div>
  </FieldGroup>

  <FieldGroup label="Structure" variant="section">
    <div class="field-stack">
      <div>
        <p class="slider-label">Grid Cell Size</p>
        <Slider
          value={store.structure.gridCellSize}
          min={25}
          max={150}
          step={1}
          oninput={(value) => (store.structure.gridCellSize = value)}
          onchange={(value) => (store.structure.gridCellSize = value)}
        />
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Max Shape Width</p>
          <Slider
            value={store.structure.maxShapeWidthCells}
            min={1}
            max={8}
            step={1}
            oninput={(value) => (store.structure.maxShapeWidthCells = value)}
            onchange={(value) => (store.structure.maxShapeWidthCells = value)}
          />
        </div>
        <div>
          <p class="slider-label">Max Shape Height</p>
          <Slider
            value={store.structure.maxShapeHeightCells}
            min={1}
            max={8}
            step={1}
            oninput={(value) => (store.structure.maxShapeHeightCells = value)}
            onchange={(value) => (store.structure.maxShapeHeightCells = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Max Step Count</p>
          <Slider
            value={store.structure.maxStepCount}
            min={0}
            max={8}
            step={1}
            oninput={(value) => (store.structure.maxStepCount = value)}
            onchange={(value) => (store.structure.maxStepCount = value)}
          />
        </div>
        <div>
          <p class="slider-label">Extrusion Noise Scale</p>
          <Slider
            value={store.structure.extrusionNoiseScale}
            min={1}
            max={1000}
            step={1}
            oninput={(value) => (store.structure.extrusionNoiseScale = value)}
            onchange={(value) => (store.structure.extrusionNoiseScale = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Box Weight</p>
          <Slider
            value={store.structure.boxShapeWeight}
            min={0}
            max={4}
            step={0.25}
            oninput={(value) => (store.structure.boxShapeWeight = value)}
            onchange={(value) => (store.structure.boxShapeWeight = value)}
          />
        </div>
        <div>
          <p class="slider-label">Stepped Weight</p>
          <Slider
            value={store.structure.steppedShapeWeight}
            min={0}
            max={4}
            step={0.25}
            oninput={(value) => (store.structure.steppedShapeWeight = value)}
            onchange={(value) => (store.structure.steppedShapeWeight = value)}
          />
        </div>
        <div>
          <p class="slider-label">Cut Corner Weight</p>
          <Slider
            value={store.structure.cutCornerShapeWeight}
            min={0}
            max={4}
            step={0.25}
            oninput={(value) => (store.structure.cutCornerShapeWeight = value)}
            onchange={(value) => (store.structure.cutCornerShapeWeight = value)}
          />
        </div>
      </div>
      <div>
        <p class="slider-label">Fill Target</p>
        <Slider
          value={store.structure.targetFillPercent}
          min={95}
          max={100}
          step={0.1}
          oninput={(value) => (store.structure.targetFillPercent = value)}
          onchange={(value) => (store.structure.targetFillPercent = value)}
        />
      </div>
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Group Skip Chance</p>
          <Slider
            value={store.structure.groupSkipChance}
            min={0}
            max={100}
            step={1}
            oninput={(value) => (store.structure.groupSkipChance = value)}
            onchange={(value) => (store.structure.groupSkipChance = value)}
          />
        </div>
        <div>
          <p class="slider-label">Polygon Prune Chance</p>
          <Slider
            value={store.structure.polygonPruneChance}
            min={0}
            max={100}
            step={1}
            oninput={(value) => (store.structure.polygonPruneChance = value)}
            onchange={(value) => (store.structure.polygonPruneChance = value)}
          />
        </div>
        <div>
          <p class="slider-label">Echo Copy Chance</p>
          <Slider
            value={store.structure.echoCopyChance}
            min={0}
            max={100}
            step={1}
            oninput={(value) => (store.structure.echoCopyChance = value)}
            onchange={(value) => (store.structure.echoCopyChance = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Max Echo Copies</p>
          <Slider
            value={store.structure.maxEchoCopies}
            min={0}
            max={6}
            step={1}
            oninput={(value) => (store.structure.maxEchoCopies = value)}
            onchange={(value) => (store.structure.maxEchoCopies = value)}
          />
        </div>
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
        <div>
          <p class="slider-label">Frame Threshold Px</p>
          <Slider
            value={store.structure.frameThresholdPx}
            min={0}
            max={200}
            step={1}
            oninput={(value) => (store.structure.frameThresholdPx = value)}
            onchange={(value) => (store.structure.frameThresholdPx = value)}
          />
        </div>
        <div>
          <p class="slider-label">Frame Threshold Warp</p>
          <Slider
            value={store.structure.frameThresholdWarp}
            min={0}
            max={2}
            step={0.05}
            oninput={(value) => (store.structure.frameThresholdWarp = value)}
            onchange={(value) => (store.structure.frameThresholdWarp = value)}
          />
        </div>
        <div>
          <p class="slider-label">Frame Noise Scale</p>
          <Slider
            value={store.structure.frameNoiseScale}
            min={1}
            max={200}
            step={1}
            oninput={(value) => (store.structure.frameNoiseScale = value)}
            onchange={(value) => (store.structure.frameNoiseScale = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Detail Noise Threshold</p>
          <Slider
            value={store.structure.detailNoiseThreshold}
            min={0}
            max={1}
            step={0.01}
            oninput={(value) => (store.structure.detailNoiseThreshold = value)}
            onchange={(value) => (store.structure.detailNoiseThreshold = value)}
          />
        </div>
        <div>
          <p class="slider-label">Detail Noise Scale</p>
          <Slider
            value={store.structure.detailNoiseScale}
            min={0.1}
            max={5}
            step={0.1}
            oninput={(value) => (store.structure.detailNoiseScale = value)}
            onchange={(value) => (store.structure.detailNoiseScale = value)}
          />
        </div>
      </div>
    </div>
  </FieldGroup>

  <FieldGroup label="Displacement" variant="section">
    <div class="field-stack">
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Warp Layer</p>
          <Select
            value={store.displacement.enableWarpLayer ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWarpLayer = next))}
          />
        </div>
        <div>
          <p class="slider-label">UV Spiralize</p>
          <Select
            value={store.displacement.enableUvSpiralize ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableUvSpiralize = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">UV Warp Scale</p>
          <Slider
            value={store.displacement.uvWarpScale}
            min={0}
            max={5}
            step={0.05}
            oninput={(value) => (store.displacement.uvWarpScale = value)}
            onchange={(value) => (store.displacement.uvWarpScale = value)}
          />
        </div>
        <div>
          <p class="slider-label">UV Warp Strength</p>
          <Slider
            value={store.displacement.uvWarpStrength}
            min={0}
            max={2}
            step={0.05}
            oninput={(value) => (store.displacement.uvWarpStrength = value)}
            onchange={(value) => (store.displacement.uvWarpStrength = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Spiralize Scale</p>
          <Slider
            value={store.displacement.uvSpiralizeScale}
            min={0.25}
            max={2}
            step={0.05}
            oninput={(value) => (store.displacement.uvSpiralizeScale = value)}
            onchange={(value) => (store.displacement.uvSpiralizeScale = value)}
          />
        </div>
        <div>
          <p class="slider-label">Spiralize Strength</p>
          <Slider
            value={store.displacement.uvSpiralizeStrength}
            min={0}
            max={2.5}
            step={0.05}
            oninput={(value) => (store.displacement.uvSpiralizeStrength = value)}
            onchange={(value) => (store.displacement.uvSpiralizeStrength = value)}
          />
        </div>
        <div>
          <p class="slider-label">Spiral Map Scale</p>
          <Slider
            value={store.displacement.uvSpiralMapScale}
            min={100}
            max={1500}
            step={10}
            oninput={(value) => (store.displacement.uvSpiralMapScale = value)}
            onchange={(value) => (store.displacement.uvSpiralMapScale = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Wave Noise Map</p>
          <Select
            value={store.displacement.enableWaveNoiseMap ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveNoiseMap = next))}
          />
        </div>
        <div>
          <p class="slider-label">Wave Warp X</p>
          <Select
            value={store.displacement.enableWaveWarpX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveWarpX = next))}
          />
        </div>
        <div>
          <p class="slider-label">Wave Warp Y</p>
          <Select
            value={store.displacement.enableWaveWarpY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveWarpY = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Off Axis X</p>
          <Select
            value={store.displacement.enableWaveOffAxisX ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveOffAxisX = next))}
          />
        </div>
        <div>
          <p class="slider-label">Off Axis Y</p>
          <Select
            value={store.displacement.enableWaveOffAxisY ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.displacement.enableWaveOffAxisY = next))}
          />
        </div>
      </div>
      <div class="field-grid field-grid-three">
        <div>
          <p class="slider-label">Wave X Multiplier</p>
          <Slider
            value={store.displacement.waveWarpXMultiplier}
            min={0}
            max={4}
            step={0.1}
            oninput={(value) => (store.displacement.waveWarpXMultiplier = value)}
            onchange={(value) => (store.displacement.waveWarpXMultiplier = value)}
          />
        </div>
        <div>
          <p class="slider-label">Wave Y Multiplier</p>
          <Slider
            value={store.displacement.waveWarpYMultiplier}
            min={0}
            max={4}
            step={0.1}
            oninput={(value) => (store.displacement.waveWarpYMultiplier = value)}
            onchange={(value) => (store.displacement.waveWarpYMultiplier = value)}
          />
        </div>
        <div>
          <p class="slider-label">Wave Divisor</p>
          <Slider
            value={store.displacement.waveWarpDivisor}
            min={0.25}
            max={4}
            step={0.05}
            oninput={(value) => (store.displacement.waveWarpDivisor = value)}
            onchange={(value) => (store.displacement.waveWarpDivisor = value)}
          />
        </div>
      </div>
    </div>
  </FieldGroup>

  <FieldGroup label="Line / Shading" variant="section">
    <div class="field-stack">
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Outline Chance</p>
          <Slider
            value={store.line.outlineChance}
            min={0}
            max={100}
            step={1}
            oninput={(value) => (store.line.outlineChance = value)}
            onchange={(value) => (store.line.outlineChance = value)}
          />
        </div>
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
        <div>
          <p class="slider-label">Line Thickness</p>
          <Slider
            value={store.line.lineThickness}
            min={0}
            max={3}
            step={0.1}
            oninput={(value) => (store.line.lineThickness = value)}
            onchange={(value) => (store.line.lineThickness = value)}
          />
        </div>
        <div>
          <p class="slider-label">Line Contrast</p>
          <Slider
            value={store.line.lineContrast}
            min={0}
            max={1}
            step={0.01}
            oninput={(value) => (store.line.lineContrast = value)}
            onchange={(value) => (store.line.lineContrast = value)}
          />
        </div>
        <div>
          <p class="slider-label">Shading Strength</p>
          <Slider
            value={store.line.shadingStrength}
            min={0.1}
            max={0.8}
            step={0.01}
            oninput={(value) => (store.line.shadingStrength = value)}
            onchange={(value) => (store.line.shadingStrength = value)}
          />
        </div>
      </div>
    </div>
  </FieldGroup>

  <FieldGroup label="Overlay" variant="section">
    <div class="field-stack">
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Draw Grid</p>
          <Select
            value={store.overlay.drawGrid ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.overlay.drawGrid = next))}
          />
        </div>
        <div>
          <p class="slider-label">Grid Divisions</p>
          <Select
            value={String(store.overlay.drawGridDivisions)}
            options={drawGridDivisionOptions}
            onchange={(value) => (store.overlay.drawGridDivisions = Number(value) as 1 | 2 | 3)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Grid Bleed Through</p>
          <Slider
            value={store.overlay.gridBleedThroughChance}
            min={0}
            max={100}
            step={1}
            oninput={(value) => (store.overlay.gridBleedThroughChance = value)}
            onchange={(value) => (store.overlay.gridBleedThroughChance = value)}
          />
        </div>
        <div>
          <p class="slider-label">Grid Line Weight</p>
          <Slider
            value={store.overlay.gridLineWeight}
            min={0.25}
            max={2}
            step={0.05}
            oninput={(value) => (store.overlay.gridLineWeight = value)}
            onchange={(value) => (store.overlay.gridLineWeight = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Palette Swap Warp</p>
          <Select
            value={store.overlay.enablePaletteSwapWarp ? 'on' : 'off'}
            options={booleanOptions}
            onchange={(value) => setBoolean(value as 'on' | 'off', (next) => (store.overlay.enablePaletteSwapWarp = next))}
          />
        </div>
        <div>
          <p class="slider-label">Swap Arm Width</p>
          <Slider
            value={store.overlay.paletteSwapArmWidth}
            min={0}
            max={1}
            step={0.01}
            oninput={(value) => (store.overlay.paletteSwapArmWidth = value)}
            onchange={(value) => (store.overlay.paletteSwapArmWidth = value)}
          />
        </div>
      </div>
      <div class="field-grid field-grid-two">
        <div>
          <p class="slider-label">Swap Warp Scale</p>
          <Slider
            value={store.overlay.paletteSwapWarpScale}
            min={0}
            max={0.1}
            step={0.001}
            oninput={(value) => (store.overlay.paletteSwapWarpScale = value)}
            onchange={(value) => (store.overlay.paletteSwapWarpScale = value)}
          />
        </div>
        <div>
          <p class="slider-label">Swap Noise Offset</p>
          <Slider
            value={store.overlay.paletteSwapNoiseOffset}
            min={0}
            max={0.02}
            step={0.0005}
            oninput={(value) => (store.overlay.paletteSwapNoiseOffset = value)}
            onchange={(value) => (store.overlay.paletteSwapNoiseOffset = value)}
          />
        </div>
      </div>
    </div>
  </FieldGroup>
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
