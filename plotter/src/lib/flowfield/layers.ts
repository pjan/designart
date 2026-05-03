import type { ScalarFieldConfig } from '$lib/scalarfield';

// ─── Field types ──────────────────────────────────────────────────────────────

export const FIELD_TYPES = [
  'constant',
  'perlin',
  'curl',
  'vortex',
  'spiral',
  'sinusoidal',
  'dipole',
  'perlinVortex',
  'domainWarp',
  'streamFunction',
  'ridged',
  'cylinder',
  'beltrami',
  'custom',
  'fbm',
  'concentricRipples',
  'julia',
  'nFoldLattice',
  'gravitationalLens',
  'harmonicSeries',
  'phaseField',
  'phasePortrait',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export type FlowScalarSource =
  | { type: 'default' }
  | { type: 'ref'; id: string }
  | { type: 'inline'; config: ScalarFieldConfig };

// ─── FieldLayer ───────────────────────────────────────────────────────────────
// Flat all-number struct. Non-applicable params have sensible defaults;
// the engine only reads what the field type needs.

export interface FieldLayer {
  type: FieldType;
  weight: number;
  noiseScale: number;      // perlin, curl, perlinVortex, domainWarp, streamFunction, ridged, beltrami, fbm
  angleMultiplier: number; // perlin, perlinVortex, domainWarp, ridged, beltrami, gravitationalLens, harmonicSeries
  angle: number;           // constant — base angle in radians [0, 2π)
  spiralRamp: number;      // spiral
  frequency: number;       // sinusoidal, concentricRipples, nFoldLattice, harmonicSeries
  phaseOffset: number;     // sinusoidal, nFoldLattice
  warpAmount: number;      // domainWarp
  obstacleRadius: number;  // cylinder, gravitationalLens
  centerX: number;         // vortex, spiral, dipole, perlinVortex, cylinder, gravitationalLens, concentricRipples, phasePortrait
  centerY: number;         // same as centerX
  centerX2: number;        // dipole
  centerY2: number;        // dipole
  formula: string;         // custom
  fbmOctaves: number;      // default 4, range 1–8
  fbmGain: number;         // default 0.5 (Hurst H=1), range 0.3–1.0
  cReal: number;           // default -0.7
  cImag: number;           // default 0.27
  iterations: number;      // default 4, range 1–8
  folds: number;           // default 3, range 1–8
  frequency2: number;      // default 0.005
  harmonics: number;       // default 4, range 1–8
  variant: string;         // 'vanDerPol'|'lorenz2d'|'lotkaVolterra' for phasePortrait; 'julia'|'mandelbrot' for julia
  portraitA: number;       // default 1.0
  portraitB: number;       // default 1.0
  noiseSeed: number;       // default 0; stored but not yet active
  // Optional scalar sources for scalar-driven layers. Inline sources are compiled
  // by flowfield preparation, not stored back on this serializable layer object.
  scalarSource?: FlowScalarSource;
  warpXSource?: FlowScalarSource;
  warpYSource?: FlowScalarSource;
}

// ─── Schema types ─────────────────────────────────────────────────────────────

export interface NumericMeta {
  min: number;
  max: number;
  step: number;
  label: string;
}

export type FieldLayerMeta = Partial<
  Record<
    keyof Omit<FieldLayer, 'type' | 'weight' | 'formula' | 'variant' | 'scalarSource' | 'warpXSource' | 'warpYSource'>,
    NumericMeta
  >
>;

// ─── FIELD_TYPE_SCHEMA ────────────────────────────────────────────────────────
// noiseScale ranges derived from NOISE_SCALE_RANGES in the original sketch.

export const FIELD_TYPE_SCHEMA: Record<FieldType, FieldLayerMeta> = {
  constant: {
    angle: { min: 0, max: 6.28, step: 0.393, label: 'Base angle (rad)' },
  },
  perlin: {
    noiseScale: { min: 0.0001, max: 0.002, step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.5, max: 8, step: 0.1, label: 'Angle multiplier' },
  },
  curl: {
    noiseScale: { min: 0.0005, max: 0.008, step: 0.0005, label: 'Noise scale' },
  },
  vortex: {
    centerX: { min: -0.5, max: 1.5, step: 0.05, label: 'Center X' },
    centerY: { min: -0.5, max: 1.5, step: 0.05, label: 'Center Y' },
  },
  spiral: {
    spiralRamp: { min: 0.0005, max: 0.005, step: 0.0001, label: 'Angular ramp' },
    centerX: { min: -0.5, max: 1.5, step: 0.05, label: 'Center X' },
    centerY: { min: -0.5, max: 1.5, step: 0.05, label: 'Center Y' },
  },
  sinusoidal: {
    frequency: { min: 0.0005, max: 0.01, step: 0.0005, label: 'Frequency' },
    phaseOffset: { min: 0, max: 6.28, step: 0.393, label: 'Phase offset (rad)' },
  },
  dipole: {
    centerX: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 1 X' },
    centerY: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 1 Y' },
    centerX2: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 2 X' },
    centerY2: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 2 Y' },
  },
  perlinVortex: {
    noiseScale: { min: 0.0001, max: 0.002, step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.5, max: 6, step: 0.1, label: 'Angle multiplier' },
    centerX: { min: -0.5, max: 1.5, step: 0.05, label: 'Center X' },
    centerY: { min: -0.5, max: 1.5, step: 0.05, label: 'Center Y' },
  },
  domainWarp: {
    noiseScale: { min: 0.0005, max: 0.008, step: 0.0005, label: 'Noise scale' },
    angleMultiplier: { min: 0.5, max: 6, step: 0.1, label: 'Angle multiplier' },
    warpAmount: { min: 10, max: 500, step: 10, label: 'Warp amount' },
  },
  streamFunction: {
    noiseScale: { min: 0.001, max: 0.015, step: 0.0005, label: 'Noise scale' },
  },
  ridged: {
    noiseScale: { min: 0.0001, max: 0.006, step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.3, max: 1.0, step: 0.05, label: 'Angle multiplier' },
  },
  cylinder: {
    centerX: { min: -0.5, max: 1.5, step: 0.05, label: 'Center X' },
    centerY: { min: -0.5, max: 1.5, step: 0.05, label: 'Center Y' },
    obstacleRadius: { min: 0.05, max: 0.4, step: 0.01, label: 'Obstacle radius' },
  },
  beltrami: {
    noiseScale: { min: 0.001, max: 0.02, step: 0.001, label: 'Noise scale' },
    angleMultiplier: { min: 0.1, max: 2.5, step: 0.05, label: 'Complexity (B)' },
  },
  // custom has no numeric sliders — the formula textarea is rendered directly in the Panel
  custom: {},
  fbm: {
    noiseScale:      { min: 0.0001, max: 0.002,  step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.5,    max: 8,       step: 0.1,    label: 'Angle multiplier' },
    fbmOctaves:      { min: 1,      max: 8,       step: 1,      label: 'Octaves' },
    fbmGain:         { min: 0.3,    max: 1.0,     step: 0.05,   label: 'Gain (2^-H)' },
  },
  concentricRipples: {
    centerX:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre X' },
    centerY:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre Y' },
    frequency:       { min: 0.002,  max: 0.05,    step: 0.001,  label: 'Frequency' },
    angleMultiplier: { min: 0.5,    max: 4,       step: 0.1,    label: 'Angle multiplier' },
  },
  julia: {
    centerX:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre X' },
    centerY:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre Y' },
    cReal:           { min: -2.0,   max: 2.0,     step: 0.01,   label: 'c real' },
    cImag:           { min: -2.0,   max: 2.0,     step: 0.01,   label: 'c imaginary' },
    iterations:      { min: 1,      max: 8,       step: 1,      label: 'Iterations' },
  },
  nFoldLattice: {
    frequency:       { min: 0.001,  max: 0.02,    step: 0.001,  label: 'Frequency' },
    folds:           { min: 1,      max: 8,       step: 1,      label: 'Folds' },
    phaseOffset:     { min: 0,      max: 6.28,    step: 0.393,  label: 'Phase offset (rad)' },
  },
  gravitationalLens: {
    centerX:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Mass X' },
    centerY:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Mass Y' },
    obstacleRadius:  { min: 0.03,   max: 0.4,     step: 0.01,   label: 'Influence radius' },
    angleMultiplier: { min: 0.5,    max: 3.0,     step: 0.1,    label: 'Lens exponent' },
  },
  harmonicSeries: {
    frequency:       { min: 0.001,  max: 0.015,   step: 0.001,  label: 'Base frequency' },
    harmonics:       { min: 1,      max: 8,       step: 1,      label: 'Harmonics' },
    angleMultiplier: { min: 0.3,    max: 3.0,     step: 0.1,    label: 'Angle multiplier' },
  },
  phaseField: {
    frequency:       { min: 0.001,  max: 0.02,    step: 0.001,  label: 'Frequency 1' },
    frequency2:      { min: 0.001,  max: 0.02,    step: 0.001,  label: 'Frequency 2' },
  },
  phasePortrait: {
    centerX:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre X' },
    centerY:         { min: -0.5,   max: 1.5,     step: 0.05,   label: 'Centre Y' },
    portraitA:       { min: 0.1,    max: 4.0,     step: 0.1,    label: 'Parameter A' },
    portraitB:       { min: 0.1,    max: 4.0,     step: 0.1,    label: 'Parameter B' },
  },
} satisfies Record<FieldType, FieldLayerMeta>;

// ─── Field type flags ─────────────────────────────────────────────────────────
// Non-schema metadata about each field type's behaviour.

export interface FieldTypeFlags {
  /** True when the field has no singularities (undefined / infinite angle).
   *  Used by Fidenza's isFieldCoherent check to skip coherence sampling. */
  noSingularities?: boolean;
}

export const FIELD_TYPE_FLAGS: Record<FieldType, FieldTypeFlags> = {
  constant:          { noSingularities: true  },
  perlin:            {},
  curl:              {},
  vortex:            {},
  spiral:            { noSingularities: true  },
  sinusoidal:        { noSingularities: true  },
  dipole:            {},
  perlinVortex:      {},
  domainWarp:        {},
  streamFunction:    {},
  ridged:            { noSingularities: true  },
  cylinder:          {},
  beltrami:          {},
  custom:            {},
  fbm:               {},
  concentricRipples: { noSingularities: true  },
  julia:             {},
  nFoldLattice:      { noSingularities: true  },
  gravitationalLens: {},
  harmonicSeries:    { noSingularities: true  },
  phaseField:        { noSingularities: true  },
  phasePortrait:     {},
};

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function createDefaultLayer(type: FieldType): FieldLayer {
  const schema = FIELD_TYPE_SCHEMA[type];
  return {
    type,
    weight: 1,
    noiseScale:      schema.noiseScale?.min       ?? 0,
    angleMultiplier: schema.angleMultiplier?.min  ?? 1,
    angle:           schema.angle?.min            ?? 0,
    spiralRamp:      schema.spiralRamp?.min       ?? 0.001,
    frequency:       schema.frequency?.min        ?? 0.001,
    phaseOffset:     schema.phaseOffset?.min      ?? 0,
    warpAmount:      schema.warpAmount?.min        ?? 0,
    obstacleRadius:  schema.obstacleRadius?.min    ?? 0.15,
    centerX:   0.5,
    centerY:   0.5,
    centerX2:  0.67,
    centerY2:  0.5,
    formula: type === 'custom' ? 'sin(x * 0.01) + cos(y * 0.008)' : '',
    fbmOctaves:  schema.fbmOctaves?.min  ?? 4,
    fbmGain:     schema.fbmGain?.min     ?? 0.5,
    cReal:       schema.cReal?.min       ?? -0.7,
    cImag:       schema.cImag?.min       ?? 0.27,
    iterations:  schema.iterations?.min  ?? 4,
    folds:       schema.folds?.min       ?? 3,
    frequency2:  schema.frequency2?.min  ?? 0.005,
    harmonics:   schema.harmonics?.min   ?? 4,
    variant:     type === 'phasePortrait' ? 'vanDerPol'
               : type === 'julia'        ? 'julia'
               : '',
    portraitA:   schema.portraitA?.min   ?? 1.0,
    portraitB:   schema.portraitB?.min   ?? 1.0,
    noiseSeed:   0,
  };
}
