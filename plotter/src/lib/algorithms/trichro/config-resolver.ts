import type {
  TrichroDirection,
  TrichroLabelLightnessOffsetsMode,
  TrichroPaletteMode,
  TrichroParams,
  TrichroPaletteRangeValue,
} from './params.ts';

export interface ResolvedPaletteStateConfig {
  activePaletteName: string;
  paletteMode: TrichroPaletteMode;
  paletteVariantPercentBase: TrichroPaletteRangeValue;
  paletteVariantPercentAlt: TrichroPaletteRangeValue;
}

export interface ResolvedSceneConfig {
  seed: number;
  gridCellSize: number;
  maxShapeWidthCells: number;
  maxShapeHeightCells: number;
  maxStepCount: number;
  extrusionNoiseScale: number;
  widthNoiseScale: number;
  heightNoiseScale: number;
  extrusionLengthWeights: Array<[number, number]>;
  forcedExtrusionDirection: TrichroDirection | null;
  forcedStepDirection: TrichroDirection | null;
  boxShapeWeight: number;
  steppedShapeWeight: number;
  cutCornerShapeWeight: number;
  targetFillPercent: number;
  groupSkipChance: number;
  polygonPruneChance: number;
  echoCopyChance: number;
  maxEchoCopies: number;
  enableGridReplication: boolean;
  replicationTileSize: [number, number];
  allowFractionalExtrusions: boolean;
  rejectNearFrame: boolean;
  frameThresholdPx: number;
  frameThresholdWarp: number;
  frameNoiseScale: number;
  applyDetailPass: boolean;
  detailNoiseThreshold: number;
  detailNoiseScale: number;
  separatePaletteVariants: boolean;
  centroidPaletteChance: number;
}

export interface ResolvedMaterialConfig {
  singlePaletteMode: boolean;
  paletteFieldTension: number;
  paletteLightnessJitter: number;
  paletteLightnessNoiseScale: number;
  labelLightnessOffsetsMode: TrichroLabelLightnessOffsetsMode;
}

export interface ResolvedRenderDataConfig {
  structureSeed: number;
  outlineChance: number;
  gridBleedThroughChance: number;
  uvSpiralMapScale: number;
}

export interface ResolvedWebGlConfig {
  strokeBorder: boolean;
  drawGrid: boolean;
  combinedSeed: number;
  shadingStrength: number;
  lineContrast: number;
  lineThickness: number;
  gridLineWeight: number;
  drawGridDivisions: 1 | 2 | 3;
  enableWarpLayer: boolean;
  uvWarpScale: number;
  uvWarpStrength: number;
  enableUvSpiralize: boolean;
  uvSpiralizeScale: number;
  uvSpiralizeStrength: number;
  enablePaletteSwapWarp: boolean;
  paletteSwapWarpScale: number;
  paletteSwapNoiseOffset: number;
  paletteSwapArmWidth: number;
  enableWaveNoiseMap: boolean;
  enableWaveWarpX: boolean;
  enableWaveWarpY: boolean;
  enableWaveOffAxisY: boolean;
  enableWaveOffAxisX: boolean;
  waveWarpXMultiplier: number;
  waveWarpYMultiplier: number;
  waveWarpDivisor: number;
  singlePaletteMode: boolean;
  desaturate: boolean;
}

export interface ResolvedTrichroConfig {
  paletteState: ResolvedPaletteStateConfig;
  scene: ResolvedSceneConfig;
  material: ResolvedMaterialConfig;
  renderData: ResolvedRenderDataConfig;
  webgl: ResolvedWebGlConfig;
}

export function resolveTrichroConfig(params: Readonly<TrichroParams>): ResolvedTrichroConfig {
  return {
    paletteState: {
      activePaletteName: params.palette.activePaletteName,
      paletteMode: params.palette.paletteMode,
      paletteVariantPercentBase: params.palette.paletteVariantPercentBase,
      paletteVariantPercentAlt: params.palette.paletteVariantPercentAlt,
    },
    scene: {
      seed: params.structure.seed,
      gridCellSize: params.structure.gridCellSize,
      maxShapeWidthCells: params.structure.maxShapeWidthCells,
      maxShapeHeightCells: params.structure.maxShapeHeightCells,
      maxStepCount: params.structure.maxStepCount,
      extrusionNoiseScale: params.structure.extrusionNoiseScale,
      widthNoiseScale: params.structure.widthNoiseScale,
      heightNoiseScale: params.structure.heightNoiseScale,
      extrusionLengthWeights: params.structure.extrusionLengthWeights.map((entry) => [...entry]),
      forcedExtrusionDirection: params.structure.forcedExtrusionDirection,
      forcedStepDirection: params.structure.forcedStepDirection,
      boxShapeWeight: params.structure.boxShapeWeight,
      steppedShapeWeight: params.structure.steppedShapeWeight,
      cutCornerShapeWeight: params.structure.cutCornerShapeWeight,
      targetFillPercent: params.structure.targetFillPercent,
      groupSkipChance: params.structure.groupSkipChance,
      polygonPruneChance: params.structure.polygonPruneChance,
      echoCopyChance: params.structure.echoCopyChance,
      maxEchoCopies: params.structure.maxEchoCopies,
      enableGridReplication: params.structure.enableGridReplication,
      replicationTileSize: [...params.structure.replicationTileSize] as [number, number],
      allowFractionalExtrusions: params.structure.allowFractionalExtrusions,
      rejectNearFrame: params.structure.rejectNearFrame,
      frameThresholdPx: params.structure.frameThresholdPx,
      frameThresholdWarp: params.structure.frameThresholdWarp,
      frameNoiseScale: params.structure.frameNoiseScale,
      applyDetailPass: params.structure.applyDetailPass,
      detailNoiseThreshold: params.structure.detailNoiseThreshold,
      detailNoiseScale: params.structure.detailNoiseScale,
      separatePaletteVariants: params.palette.separatePaletteVariants,
      centroidPaletteChance: params.palette.centroidPaletteChance,
    },
    material: {
      singlePaletteMode: params.palette.singlePaletteMode,
      paletteFieldTension: params.palette.paletteFieldTension,
      paletteLightnessJitter: params.palette.paletteLightnessJitter,
      paletteLightnessNoiseScale: params.palette.paletteLightnessNoiseScale,
      labelLightnessOffsetsMode: params.palette.labelLightnessOffsetsMode,
    },
    renderData: {
      structureSeed: params.structure.seed,
      outlineChance: params.line.outlineChance,
      gridBleedThroughChance: params.overlay.gridBleedThroughChance,
      uvSpiralMapScale: params.displacement.uvSpiralMapScale,
    },
    webgl: {
      strokeBorder: params.line.strokeBorder,
      drawGrid: params.overlay.drawGrid,
      combinedSeed: params.structure.seed + params.palette.seed * 0.17 + params.line.seed * 0.031,
      shadingStrength: params.line.shadingStrength,
      lineContrast: params.line.lineContrast,
      lineThickness: params.line.lineThickness,
      gridLineWeight: params.overlay.gridLineWeight,
      drawGridDivisions: params.overlay.drawGridDivisions,
      enableWarpLayer: params.displacement.enableWarpLayer,
      uvWarpScale: params.displacement.uvWarpScale,
      uvWarpStrength: params.displacement.uvWarpStrength,
      enableUvSpiralize: params.displacement.enableUvSpiralize,
      uvSpiralizeScale: params.displacement.uvSpiralizeScale,
      uvSpiralizeStrength: params.displacement.uvSpiralizeStrength,
      enablePaletteSwapWarp: params.overlay.enablePaletteSwapWarp,
      paletteSwapWarpScale: params.overlay.paletteSwapWarpScale,
      paletteSwapNoiseOffset: params.overlay.paletteSwapNoiseOffset,
      paletteSwapArmWidth: params.overlay.paletteSwapArmWidth,
      enableWaveNoiseMap: params.displacement.enableWaveNoiseMap,
      enableWaveWarpX: params.displacement.enableWaveWarpX,
      enableWaveWarpY: params.displacement.enableWaveWarpY,
      enableWaveOffAxisY: params.displacement.enableWaveOffAxisY,
      enableWaveOffAxisX: params.displacement.enableWaveOffAxisX,
      waveWarpXMultiplier: params.displacement.waveWarpXMultiplier,
      waveWarpYMultiplier: params.displacement.waveWarpYMultiplier,
      waveWarpDivisor: params.displacement.waveWarpDivisor,
      singlePaletteMode: params.palette.singlePaletteMode,
      desaturate: params.palette.paletteMode === 'bw',
    },
  };
}
