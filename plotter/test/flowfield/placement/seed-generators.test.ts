import { describe, expect, it } from 'vitest';
import { createSeeds } from '../../../src/lib/flowfield/placement/seed-generators.ts';
import type { Rect } from '../../../src/lib/geometry';
import { scalarFieldFromSampler } from '../../../src/lib/scalarfield';
import { TestRng } from '../../sampling/helpers.ts';

const bounds: Rect = { x: 0, y: 0, width: 100, height: 100 };

describe('createSeeds', () => {
  it('creates deterministic random and halton seeds within bounds', () => {
    const a = createSeeds({ type: 'random', bounds, count: 5, rng: new TestRng(7) });
    const b = createSeeds({ type: 'random', bounds, count: 5, rng: new TestRng(7) });
    const halton = createSeeds({ type: 'halton', bounds, count: 5, rng: new TestRng(7) });

    expect(a).toEqual(b);
    expect(halton).toHaveLength(5);
    expect(halton.every((point) => point.x >= 0 && point.x <= 100 && point.y >= 0 && point.y <= 100))
      .toBe(true);
  });

  it('creates grid, hex, edge, path, and phyllotaxis seeds', () => {
    expect(createSeeds({ type: 'jitteredGrid', bounds, spacing: 25, rng: new TestRng() }).length).toBeGreaterThan(0);
    expect(createSeeds({ type: 'hexGrid', bounds, spacing: 25, rng: new TestRng() }).length).toBeGreaterThan(0);
    expect(createSeeds({ type: 'edge', bounds, spacing: 50, edges: ['top'], rng: new TestRng() }))
      .toEqual([{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }]);
    expect(createSeeds({
      type: 'path',
      bounds,
      spacing: 50,
      path: [{ x: 0, y: 50 }, { x: 100, y: 50 }],
      rng: new TestRng(),
    })).toEqual([{ x: 0, y: 50 }, { x: 50, y: 50 }, { x: 100, y: 50 }]);
    expect(createSeeds({ type: 'phyllotaxis', bounds, count: 12, rng: new TestRng() })).toHaveLength(12);
  });

  it('creates poisson and variable poisson seeds with spacing', () => {
    const seeds = createSeeds({ type: 'poissonDisk', bounds, spacing: 20, count: 8, rng: new TestRng(2) });
    expect(seeds.length).toBeGreaterThan(1);
    for (let i = 0; i < seeds.length; i++) {
      for (let j = i + 1; j < seeds.length; j++) {
        expect(Math.hypot(seeds[i]!.x - seeds[j]!.x, seeds[i]!.y - seeds[j]!.y)).toBeGreaterThanOrEqual(19.99);
      }
    }

    const variable = createSeeds({
      type: 'variablePoissonDisk',
      bounds,
      minSpacing: 8,
      maxSpacing: 24,
      count: 8,
      rng: new TestRng(2),
    }, {
      importance: scalarFieldFromSampler(
        (x) => (x > 50 ? 1 : 0),
        { kind: 'formula', rangeKind: 'unit', label: 'importance' },
      ),
    });
    expect(variable.length).toBeGreaterThan(1);

    expect(() => createSeeds({
      type: 'variablePoissonDisk',
      bounds,
      minSpacing: 24,
      maxSpacing: 8,
      count: 8,
      rng: new TestRng(2),
    })).not.toThrow();
    expect(() => createSeeds({
      type: 'poissonDisk',
      bounds,
      spacing: 0,
      count: 8,
      rng: new TestRng(2),
    })).toThrow(/spacing/i);
    expect(() => createSeeds({
      type: 'variablePoissonDisk',
      bounds,
      minSpacing: -1,
      maxSpacing: 8,
      count: 8,
      rng: new TestRng(2),
    })).toThrow(/spacing/i);
  });

  it('creates contour, clustered, and critical point seeds', () => {
    const contour = createSeeds({
      type: 'contour',
      bounds,
      spacing: 20,
      contourScalarField: scalarFieldFromSampler(
        (x) => x / 100,
        { kind: 'formula', rangeKind: 'unit', label: 'contour' },
      ),
      contourValue: 0.5,
      rng: new TestRng(),
    });
    expect(contour.length).toBeGreaterThan(0);
    expect(contour.every((point) => Math.abs(point.x - 50) < 11)).toBe(true);

    const clustered = createSeeds({
      type: 'clustered',
      bounds,
      count: 6,
      clusterSize: 3,
      spacing: 30,
      rng: new TestRng(3),
    });
    expect(clustered).toHaveLength(6);

    expect(() => createSeeds({ type: 'criticalPoints', bounds, rng: new TestRng() })).toThrow();
    expect(createSeeds({
      type: 'criticalPoints',
      bounds,
      criticalPoints: [{ x: 50, y: 50, type: 'center' }],
      rng: new TestRng(),
    })).toEqual([{ x: 50, y: 50 }]);
  });
});
