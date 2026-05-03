import { describe, expect, it } from 'vitest';
import {
  generateContourFill,
  generateCrossHatchFill,
  generateFill,
  generateFlowHatchFill,
  generateHatchFill,
  generateStippleFill,
  generateStripeFill,
  generateTileFill,
  marchingSquaresSegments,
} from '../../src/lib/fills';
import { createRandomStream } from '../../src/lib/random';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';

const region = { kind: 'rect' as const, rect: { x: 0, y: 0, width: 100, height: 80 } };
const runtime = () => ({ rng: createRandomStream(123, 'fills-test') });

describe('fill generators', () => {
  it('generates hatch, cross-hatch, and stripe line fills', () => {
    const hatch = generateHatchFill({ region, angle: 0, spacing: 20, maxLines: 10, minSegmentLength: 5 });
    expect(hatch.lines.length).toBeGreaterThan(0);
    expect(hatch.points).toHaveLength(0);

    const cross = generateCrossHatchFill({
      region,
      passes: [
        { angle: 0, spacing: 20, role: 'a' },
        { angle: Math.PI / 2, spacing: 20, role: 'b' },
      ],
    });
    expect(new Set(cross.lines.map((line) => line.role))).toEqual(new Set(['a', 'b']));

    const stripe = generateStripeFill({ region, angle: 0, stripeWidth: 6, gapWidth: 14, minSegmentLength: 5 });
    expect(stripe.lines.length).toBeGreaterThan(0);
    expect(stripe.lines.every((line) => line.width === 6)).toBe(true);
    expect(() => generateHatchFill({ region, angle: 0, spacing: 0 })).toThrow(/spacing/i);
  });

  it('generates deterministic stipple and tile fills', () => {
    const a = generateStippleFill({ region, method: 'poisson', count: 12, minSpacing: 10, maxAttempts: 300 }, runtime());
    const b = generateStippleFill({ region, method: 'poisson', count: 12, minSpacing: 10, maxAttempts: 300 }, runtime());
    expect(a.points).toEqual(b.points);
    expect(a.points.length).toBeGreaterThan(1);

    const jittered = generateStippleFill({ region, method: 'jitteredR2', count: 8, radius: [1, 2] }, runtime());
    expect(jittered.points).toHaveLength(8);

    const tiles = generateTileFill({
      region,
      lattice: 'hex',
      spacing: 24,
      maxTiles: 20,
      orientation: { type: 'angle', angle: 0.25 },
      scale: [1, 2],
    }, runtime());
    expect(tiles.tiles.length).toBeGreaterThan(0);
    expect(tiles.tiles.every((tile) => tile.angle === 0.25)).toBe(true);
  });

  it('generates stitched contour line fills from scalar fields', () => {
    const segments = marchingSquaresSegments({
      width: 2,
      height: 2,
      values: new Float32Array([0, 1, 1, 0]),
      domain: { x: 0, y: 0, width: 10, height: 10 },
      range: { min: 0, max: 1 },
    }, 0.5);
    expect(segments).toHaveLength(2);

    const field = scalarFieldFromSampler((x) => x / 100, { kind: 'formula', rangeKind: 'unit' });
    const result = generateContourFill({ region, field, levels: [0.5], cellSize: 10, minSegmentLength: 1 });
    expect(result.lines.length).toBeGreaterThan(0);
    expect(result.lines.some((line) => line.points.length > 2)).toBe(true);
  });

  it('generates flow-hatch lines with documented seed methods and Euler integration', () => {
    for (const seedMethod of ['random', 'grid', 'jitteredGrid'] as const) {
      const result = generateFlowHatchFill({
        region,
        sampler: { sample: () => ({ angle: 0, speed: 1 }) },
        seedMethod,
        count: 8,
        stepSize: 5,
        minLength: 10,
        maxLength: 30,
      }, runtime());
      expect(result.lines.length).toBeGreaterThan(0);
      expect(result.lines[0]?.points.at(-1)?.x).toBeGreaterThan(result.lines[0]?.points[0]?.x ?? Infinity);
    }
  });

  it('dispatches FillPatternConfig through generateFill', () => {
    const result = generateFill({ kind: 'hatch', options: { region, angle: 0, spacing: 20 } }, runtime());
    expect(result.lines.length).toBeGreaterThan(0);
  });
});
