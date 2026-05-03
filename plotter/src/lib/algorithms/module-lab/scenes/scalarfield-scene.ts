import type { Rect } from '$lib/geometry';
import {
  computeScalarFieldStats,
  createScalarField,
  rasterizeScalarField,
  sampleDerivatives,
  type RasterScalarFieldData,
  type ScalarDerivativeSample,
  type ScalarField,
  type ScalarFieldConfig,
  type ScalarFieldStats,
} from '$lib/scalarfield';
import type { ModuleLabParams } from '../params.ts';

export interface ScalarfieldVectorSample extends ScalarDerivativeSample {
  readonly x: number;
  readonly y: number;
}

export interface ScalarfieldContourSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly level: number;
}

export interface ScalarfieldSceneData {
  readonly domain: Rect;
  readonly field: ScalarField;
  readonly raster: RasterScalarFieldData;
  readonly stats: ScalarFieldStats;
  readonly contours: readonly ScalarfieldContourSegment[];
  readonly gradients: readonly ScalarfieldVectorSample[];
}

export function buildScalarfieldScene(params: Readonly<ModuleLabParams>): ScalarfieldSceneData {
  const domain = {
    x: 0,
    y: 0,
    width: params.canvasWidth,
    height: params.canvasHeight,
  };
  const field = createScalarField(configForParams(params, domain));
  const size = Math.max(24, Math.min(512, Math.floor(params.scalarfield.resolution)));
  const raster = rasterizeScalarField(field, domain, size, size);
  const stats = computeScalarFieldStats(field, domain, Math.min(96, size), Math.min(96, size), {
    percentiles: [5, 50, 95],
  });
  const contours = params.scalarfield.contourEnabled
    ? buildContours(raster, params.scalarfield.contourLevels)
    : [];
  const gradients = params.scalarfield.gradientEnabled
    ? buildGradientSamples(field, domain, params.scalarfield.gradientStep)
    : [];

  return { domain, field, raster, stats, contours, gradients };
}

function configForParams(params: Readonly<ModuleLabParams>, domain: Rect): ScalarFieldConfig {
  const { scalarfield: s, seed } = params;
  switch (s.fieldType) {
    case 'perlin':
    case 'value':
    case 'white':
      return {
        type: 'noise',
        noiseType: s.fieldType,
        seed,
        frequency: s.frequency,
        amplitude: s.amplitude,
        z: s.z,
      };
    case 'linearGradient':
      return {
        type: 'linearGradient',
        from: { x: domain.x, y: domain.y + domain.height },
        to: { x: domain.x + domain.width, y: domain.y },
      };
    case 'radialGradient':
      return {
        type: 'radialGradient',
        center: { x: domain.x + domain.width * 0.5, y: domain.y + domain.height * 0.5 },
        radius: Math.min(domain.width, domain.height) * 0.48,
        innerValue: 1,
        outerValue: 0,
        falloff: 'smootherstep',
      };
    case 'angularGradient':
      return {
        type: 'angularGradient',
        center: { x: domain.x + domain.width * 0.5, y: domain.y + domain.height * 0.5 },
        turns: 1,
      };
    case 'distance':
      return {
        type: 'distance',
        point: { x: domain.x + domain.width * 0.5, y: domain.y + domain.height * 0.5 },
        normalizeBy: Math.hypot(domain.width, domain.height) * 0.5,
        invert: true,
      };
    case 'sdfCircle':
      return {
        type: 'sdf',
        shape: {
          type: 'circle',
          center: { x: domain.x + domain.width * 0.5, y: domain.y + domain.height * 0.5 },
          radius: Math.min(domain.width, domain.height) * 0.28,
        },
        output: 'edgeBand',
        bandWidth: 80,
      };
    case 'sdfPolygon':
      return {
        type: 'sdf',
        shape: {
          type: 'polygon',
          points: [
            { x: domain.width * 0.5, y: domain.height * 0.18 },
            { x: domain.width * 0.82, y: domain.height * 0.7 },
            { x: domain.width * 0.22, y: domain.height * 0.78 },
          ],
          cornerRadius: 16,
        },
        output: 'edgeBand',
        bandWidth: 70,
      };
    case 'formula':
      return {
        type: 'formula',
        expression: s.formula,
        outputRange: 'unknown',
      };
    case 'transformedNoise':
      return {
        type: 'transform',
        source: {
          type: 'noise',
          noiseType: 'perlin',
          seed,
          frequency: s.frequency,
          amplitude: s.amplitude,
          z: s.z,
        },
        transforms: [
          { type: 'contrast', amount: 1.8, pivot: 0.5 },
          { type: 'smoothstep', edge0: 0.22, edge1: 0.82 },
          { type: 'saturate' },
        ],
      };
    case 'composite':
      return {
        type: 'composite',
        op: 'screen',
        sources: [
          {
            type: 'noise',
            noiseType: 'perlin',
            seed,
            frequency: s.frequency,
            amplitude: s.amplitude,
            z: s.z,
          },
          {
            type: 'radialGradient',
            center: { x: domain.width * 0.55, y: domain.height * 0.48 },
            radius: Math.min(domain.width, domain.height) * 0.55,
            innerValue: 1,
            outerValue: 0,
            falloff: 'smoothstep',
          },
        ],
      };
  }
}

function buildGradientSamples(
  field: ScalarField,
  domain: Rect,
  step: number,
): readonly ScalarfieldVectorSample[] {
  const spacing = Math.max(12, step);
  const samples: ScalarfieldVectorSample[] = [];
  for (let y = domain.y + spacing * 0.5; y < domain.y + domain.height; y += spacing) {
    for (let x = domain.x + spacing * 0.5; x < domain.x + domain.width; x += spacing) {
      samples.push({ x, y, ...sampleDerivatives(field, x, y, spacing * 0.2) });
    }
  }
  return samples;
}

function buildContours(
  raster: RasterScalarFieldData,
  levels: number,
): readonly ScalarfieldContourSegment[] {
  const range = raster.range ?? { min: 0, max: 1 };
  const count = Math.max(1, Math.floor(levels));
  const segments: ScalarfieldContourSegment[] = [];
  if (range.max <= range.min) return segments;
  for (let i = 1; i <= count; i++) {
    const level = range.min + (i / (count + 1)) * (range.max - range.min);
    segments.push(...marchingSquares(raster, level));
  }
  return segments;
}

function marchingSquares(
  raster: RasterScalarFieldData,
  level: number,
): ScalarfieldContourSegment[] {
  const out: ScalarfieldContourSegment[] = [];
  const { width, height, values, domain } = raster;
  if (width < 2 || height < 2) return out;
  const toWorld = (col: number, row: number) => ({
    x: domain.x + (col / (width - 1)) * domain.width,
    y: domain.y + (row / (height - 1)) * domain.height,
  });

  for (let row = 0; row < height - 1; row++) {
    for (let col = 0; col < width - 1; col++) {
      const v0 = values[col + row * width] ?? 0;
      const v1 = values[col + 1 + row * width] ?? 0;
      const v2 = values[col + 1 + (row + 1) * width] ?? 0;
      const v3 = values[col + (row + 1) * width] ?? 0;
      const p0 = toWorld(col, row);
      const p1 = toWorld(col + 1, row);
      const p2 = toWorld(col + 1, row + 1);
      const p3 = toWorld(col, row + 1);
      const crossings = [
        crossing(p0, p1, v0, v1, level),
        crossing(p1, p2, v1, v2, level),
        crossing(p2, p3, v2, v3, level),
        crossing(p3, p0, v3, v0, level),
      ].filter(isPoint);
      if (crossings.length === 2) {
        const a = crossings[0] ?? null;
        const b = crossings[1] ?? null;
        if (!a || !b) continue;
        out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, level });
      } else if (crossings.length === 4) {
        const a = crossings[0] ?? null;
        const b = crossings[1] ?? null;
        const c = crossings[2] ?? null;
        const d = crossings[3] ?? null;
        if (!a || !b || !c || !d) continue;
        out.push(
          { x1: a.x, y1: a.y, x2: b.x, y2: b.y, level },
          { x1: c.x, y1: c.y, x2: d.x, y2: d.y, level },
        );
      }
    }
  }
  return out;
}

function isPoint(point: { x: number; y: number } | null): point is { x: number; y: number } {
  return point !== null;
}

function crossing(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number },
  va: number,
  vb: number,
  level: number,
): { x: number; y: number } | null {
  if ((va < level && vb < level) || (va > level && vb > level) || va === vb) return null;
  const t = (level - va) / (vb - va);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}
