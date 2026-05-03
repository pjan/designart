export const STAIRWAVES_RANDOM_SEED_LABELS = [
  'structure',
  'contour',
  'palette',
  'outline',
  'surface',
  'material',
] as const;

export const STAIRWAVES_RANDOM_STREAMS = {
  structureWaveCount: 'structure.wave-count',
  structureSpacing: 'structure.spacing',
  contourControlPoints: 'contour.control-points',
  contourNoise: 'contour.noise',
  contourRepair: 'contour.repair',
  paletteSequence: 'palette.sequence',
  paletteBorder: 'palette.border',
  outlineStyle: 'outline.style',
  surfaceHatch: 'surface.hatch',
  surfaceShadow: 'surface.shadow',
  materialFrame: 'material.frame',
  materialGrain: 'material.grain',
} as const;
