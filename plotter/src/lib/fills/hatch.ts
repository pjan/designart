import type { RandomStream } from '$lib/random';
import type {
  CrossHatchFillOptions,
  FillDensitySource,
  FillPolyline,
  FillResult,
  HatchFillOptions,
  StripeFillOptions,
} from './types.ts';
import { acceptFillDensity, sampleFillDensity } from './density.ts';
import { clipSegmentToFillRegion, fillRegionBounds } from './region.ts';
import { fillLineResult, mergeFillResults } from './result.ts';

export function generateHatchFill(options: HatchFillOptions, runtime?: { rng: RandomStream }): FillResult {
  assertPositive(options.spacing, 'spacing');
  const lines = hatchLines(options, options.angle, options.spacing, 'hatch', runtime?.rng);
  return fillLineResult(lines, { generated: generatedLineCount(options, options.spacing), fragments: lines.length });
}

export function generateCrossHatchFill(options: CrossHatchFillOptions, runtime?: { rng: RandomStream }): FillResult {
  const results = options.passes.map((pass, index) => {
    assertPositive(pass.spacing, 'spacing');
    const lines = hatchLines(
      { ...options, ...pass },
      pass.angle,
      pass.spacing,
      pass.role ?? `pass-${index}`,
      runtime?.rng?.fork(`cross-${index}`),
      pass.densityThreshold,
    );
    return fillLineResult(lines, { generated: generatedLineCount(options, pass.spacing), fragments: lines.length });
  });
  return mergeFillResults(results);
}

export function generateStripeFill(options: StripeFillOptions, runtime?: { rng: RandomStream }): FillResult {
  assertPositive(options.stripeWidth, 'stripeWidth');
  const spacing = options.stripeWidth + Math.max(0, options.gapWidth);
  assertPositive(spacing, 'spacing');
  const lines = hatchLines(options, options.angle, spacing, 'stripe', runtime?.rng, undefined, options.stripeWidth);
  return fillLineResult(lines, { generated: generatedLineCount(options, spacing), fragments: lines.length });
}

function hatchLines(
  options: HatchFillOptions | CrossHatchFillOptions | StripeFillOptions,
  angle: number,
  spacing: number,
  role: string,
  rng?: RandomStream,
  densityThreshold?: number,
  width?: number,
): FillPolyline[] {
  const bounds = fillRegionBounds(options.region);
  const center = { x: (bounds.minX + bounds.maxX) * 0.5, y: (bounds.minY + bounds.maxY) * 0.5 };
  const safeAngle = Number.isFinite(angle) ? angle : 0;
  const radius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * 0.65 * Math.max(0.1, 'hatchScope' in options ? options.hatchScope ?? 1 : 1);
  const count = generatedLineCount(options, spacing);
  const rawPhase = 'phase' in options ? options.phase : undefined;
  const phase = Number.isFinite(rawPhase) ? rawPhase ?? 0 : 0;
  const start = -((count - 1) * spacing) * 0.5 + phase;
  const lines: FillPolyline[] = [];
  const dropout = clamp01(options.dropout ?? 0);
  const density = densityFor(options);
  const accept = (point: { x: number; y: number }) => {
    if (!density) return true;
    if (densityThreshold !== undefined && !densityThresholdAccept(options, point, densityThreshold)) return false;
    return rng ? acceptFillDensity(density, point, rng) : densityThresholdAccept(options, point, 0);
  };

  for (let i = 0; i < count; i++) {
    if (rng && dropout > 0 && rng.bool(dropout)) continue;
    const localAngle = safeAngle + randomRange(rng, -(options.angleJitter ?? 0), options.angleJitter ?? 0);
    const localDir = { x: Math.cos(localAngle), y: Math.sin(localAngle) };
    const localNormal = { x: -localDir.y, y: localDir.x };
    const offset = start + i * spacing;
    const anchor = {
      x: center.x + localNormal.x * offset + randomRange(rng, -(options.positionJitter ?? 0), options.positionJitter ?? 0),
      y: center.y + localNormal.y * offset + randomRange(rng, -(options.positionJitter ?? 0), options.positionJitter ?? 0),
    };
    const halfLength = radius * (1 + randomRange(rng, -(options.lengthJitter ?? 0), options.lengthJitter ?? 0));
    lines.push(...clipSegmentToFillRegion(
      {
        a: { x: anchor.x - localDir.x * halfLength, y: anchor.y - localDir.y * halfLength },
        b: { x: anchor.x + localDir.x * halfLength, y: anchor.y + localDir.y * halfLength },
      },
      options.region,
      {
        step: 6,
        minSegmentLength: options.minSegmentLength,
        minSegmentLengthFraction: options.minSegmentLengthFraction,
        shortenBy: options.shortenBy,
        role,
        width,
        accept,
      },
    ));
  }

  const max = Math.max(0, Math.floor(('maxLines' in options ? options.maxLines : undefined) ?? Number.POSITIVE_INFINITY));
  return Number.isFinite(max) ? lines.slice(0, max) : lines;
}

function generatedLineCount(options: HatchFillOptions | CrossHatchFillOptions | StripeFillOptions, spacing: number): number {
  const bounds = fillRegionBounds(options.region);
  const radius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) * 0.65 * Math.max(0.1, 'hatchScope' in options ? options.hatchScope ?? 1 : 1);
  const count = Math.ceil((radius * 2) / Math.max(1, spacing)) + 2;
  const max = Math.max(0, Math.floor(('maxLines' in options ? options.maxLines : undefined) ?? count));
  return Math.min(count, max);
}

function densityThresholdAccept(options: HatchFillOptions | CrossHatchFillOptions | StripeFillOptions, point: { x: number; y: number }, threshold: number): boolean {
  const density = densityFor(options);
  if (!density) return true;
  return sampleFillDensity(density, point) >= threshold;
}

function densityFor(options: HatchFillOptions | CrossHatchFillOptions | StripeFillOptions): FillDensitySource | undefined {
  return 'density' in options ? options.density : undefined;
}

function randomRange(rng: RandomStream | undefined, min: number, max: number): number {
  if (!rng || min === max) return 0;
  return rng.float(min, max);
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive finite number`);
}
