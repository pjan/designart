// ─── Field types ──────────────────────────────────────────────────────────────

export const FIELD_TYPES = [
  'perlin', 'curl', 'vortex', 'spiral', 'sinusoidal',
  'dipole', 'perlinVortex', 'domainWarp', 'streamFunction',
  'ridged', 'cylinder', 'beltrami', 'custom', 'constant',
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

// ─── FieldLayer ───────────────────────────────────────────────────────────────
// Flat all-number struct. Non-applicable params have sensible defaults;
// the engine only reads what the field type needs.

export interface FieldLayer {
  type: FieldType;
  weight: number;
  noiseScale: number;       // perlin, curl, perlinVortex, domainWarp, streamFunction, ridged, beltrami
  angleMultiplier: number;  // perlin, perlinVortex, domainWarp, ridged, beltrami
  angle: number;            // constant — base angle in radians [0, 2π)
  spiralRamp: number;       // spiral — angular ramp rate per pixel
  frequency: number;        // sinusoidal — spatial frequency
  phaseOffset: number;      // sinusoidal — phase offset in radians
  warpAmount: number;       // domainWarp
  obstacleRadius: number;   // cylinder
  centerX: number;          // vortex, spiral, dipole, perlinVortex, cylinder
  centerY: number;          // vortex, spiral, dipole, perlinVortex, cylinder
  centerX2: number;         // dipole
  centerY2: number;         // dipole
  formula: string;          // custom
}

// ─── Schema types ─────────────────────────────────────────────────────────────

export interface NumericMeta {
  min: number;
  max: number;
  step: number;
  label: string;
}

export type FieldLayerMeta = Partial<Record<keyof Omit<FieldLayer, 'type' | 'weight' | 'formula'>, NumericMeta>>;

// ─── FIELD_TYPE_SCHEMA ────────────────────────────────────────────────────────
// noiseScale ranges derived from NOISE_SCALE_RANGES in the original sketch.

export const FIELD_TYPE_SCHEMA: Record<FieldType, FieldLayerMeta> = {
  perlin: {
    noiseScale:      { min: 0.0001, max: 0.002,  step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.5,    max: 8,      step: 0.1,    label: 'Angle multiplier' },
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
    centerX:    { min: -0.5,   max: 1.5,   step: 0.05,   label: 'Center X' },
    centerY:    { min: -0.5,   max: 1.5,   step: 0.05,   label: 'Center Y' },
  },
  sinusoidal: {
    frequency:   { min: 0.0005, max: 0.01, step: 0.0005, label: 'Frequency' },
    phaseOffset: { min: 0,      max: 6.28, step: 0.393,  label: 'Phase offset (rad)' },
  },
  dipole: {
    centerX:  { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 1 X' },
    centerY:  { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 1 Y' },
    centerX2: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 2 X' },
    centerY2: { min: -0.5, max: 1.5, step: 0.05, label: 'Pole 2 Y' },
  },
  perlinVortex: {
    noiseScale:      { min: 0.0001, max: 0.002, step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.5,    max: 6,     step: 0.1,    label: 'Angle multiplier' },
    centerX:         { min: -0.5,   max: 1.5,   step: 0.05,   label: 'Center X' },
    centerY:         { min: -0.5,   max: 1.5,   step: 0.05,   label: 'Center Y' },
  },
  domainWarp: {
    noiseScale:      { min: 0.0005, max: 0.008, step: 0.0005, label: 'Noise scale' },
    angleMultiplier: { min: 0.5,    max: 6,     step: 0.1,    label: 'Angle multiplier' },
    warpAmount:      { min: 10,     max: 500,   step: 10,     label: 'Warp amount' },
  },
  streamFunction: {
    noiseScale: { min: 0.001, max: 0.015, step: 0.0005, label: 'Noise scale' },
  },
  ridged: {
    noiseScale:      { min: 0.0001, max: 0.006, step: 0.0001, label: 'Noise scale' },
    angleMultiplier: { min: 0.3,    max: 1.0,   step: 0.05,   label: 'Angle multiplier' },
  },
  cylinder: {
    centerX:        { min: -0.5, max: 1.5, step: 0.05, label: 'Center X' },
    centerY:        { min: -0.5, max: 1.5, step: 0.05, label: 'Center Y' },
    obstacleRadius: { min: 0.05, max: 0.4, step: 0.01, label: 'Obstacle radius' },
  },
  beltrami: {
    noiseScale:      { min: 0.001, max: 0.02, step: 0.001, label: 'Noise scale' },
    angleMultiplier: { min: 0.1,   max: 2.5,  step: 0.05,  label: 'Complexity (B)' },
  },
  // custom has no numeric sliders — the formula textarea is rendered directly in the Panel
  custom: {},
  constant: {
    angle: { min: 0, max: 6.28, step: 0.393, label: 'Base angle (rad)' },
  },
} satisfies Record<FieldType, FieldLayerMeta>;

// ─── Defaults ─────────────────────────────────────────────────────────────────

export function createDefaultLayer(type: FieldType): FieldLayer {
  const schema = FIELD_TYPE_SCHEMA[type];
  return {
    type,
    weight: 1,
    noiseScale:      schema.noiseScale?.min      ?? 0,
    angleMultiplier: schema.angleMultiplier?.min  ?? 1,
    angle:           schema.angle?.min            ?? 0,
    spiralRamp:      schema.spiralRamp?.min       ?? 0.001,
    frequency:       schema.frequency?.min        ?? 0.001,
    phaseOffset:     schema.phaseOffset?.min      ?? 0,
    warpAmount:      schema.warpAmount?.min       ?? 0,
    obstacleRadius:  schema.obstacleRadius?.min   ?? 0.15,
    centerX:  0.5,
    centerY:  0.5,
    centerX2: 0.67,
    centerY2: 0.5,
    formula:  type === 'custom' ? 'sin(x * 0.01) + cos(y * 0.008)' : '',
  };
}
