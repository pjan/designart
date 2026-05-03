import { describe, expect, it } from 'vitest';
import { circlePackingCoverage, packCircles, type PackedCircle } from '../../src/lib/packing';
import { CircleSpatialHash } from '../../src/lib/packing/circles.ts';
import { expectNoCircleOverlaps, runtime } from './helpers.ts';

describe('packing circles', () => {
  it('indexes nearby variable-radius circles, including negative coordinates', () => {
    const hash = new CircleSpatialHash(10);
    const a: PackedCircle = { x: -0.1, y: -0.1, radius: 4, attempt: 1, clearance: 4 };
    const b: PackedCircle = { x: 55, y: 55, radius: 5, attempt: 2, clearance: 5 };
    hash.insert(a);
    hash.insert(b);

    expect(hash.query(0, 0, 8)).toEqual([a]);
    expect(hash.query(0, 0, 8)).toHaveLength(1);
    expect(hash.query(50, 50, 12)).toEqual([b]);
  });

  it('computes coverage without clamping', () => {
    expect(circlePackingCoverage([], 100)).toBe(0);
    expect(
      circlePackingCoverage([{ x: 0, y: 0, radius: 2, attempt: 1, clearance: 2 }], 4 * Math.PI),
    ).toBeCloseTo(1, 12);
    expect(() => circlePackingCoverage([], 0)).toThrow();
  });

  it('packs deterministic non-overlapping circles inside rect bounds', () => {
    const options = {
      bounds: { x: 0, y: 0, width: 200, height: 160 },
      count: 20,
      minRadius: 4,
      maxRadius: 18,
      spacing: 2,
      maxAttempts: 2000,
    };

    const first = packCircles(options, runtime(11));
    const second = packCircles(options, runtime(11));

    expect(first).toEqual(second);
    expect(first.terminatedBy).toBe('count');
    expect(first.items).toHaveLength(20);
    expectNoCircleOverlaps(first.items, 2);
    for (const circle of first.items) {
      expect(circle.x - circle.radius - 2).toBeGreaterThanOrEqual(-1e-6);
      expect(circle.y - circle.radius - 2).toBeGreaterThanOrEqual(-1e-6);
      expect(circle.x + circle.radius + 2).toBeLessThanOrEqual(200 + 1e-6);
      expect(circle.y + circle.radius + 2).toBeLessThanOrEqual(160 + 1e-6);
    }
  });

  it('supports seeded circles and generated count semantics', () => {
    const seededCircles = [{ type: 'circle' as const, center: { x: 30, y: 30 }, radius: 10 }];
    const result = packCircles(
      {
        bounds: { x: 0, y: 0, width: 140, height: 140 },
        count: 0,
        minRadius: 4,
        maxRadius: 20,
        seededCircles,
      },
      runtime(2),
    );

    expect(result.terminatedBy).toBe('count');
    expect(result.attempts).toBe(0);
    expect(result.items).toEqual([
      expect.objectContaining({ x: 30, y: 30, radius: 10, fixed: true, attempt: 0 }),
    ]);
    expect(result.items[0]?.clearance).not.toBe(10);
  });

  it('throws for invalid or overlapping seeded circles', () => {
    const base = {
      bounds: { x: 0, y: 0, width: 100, height: 100 },
      count: 1,
      minRadius: 4,
      maxRadius: 20,
    };
    expect(() =>
      packCircles(
        {
          ...base,
          seededCircles: [{ type: 'circle', center: { x: 4, y: 4 }, radius: 10 }],
        },
        runtime(),
      ),
    ).toThrow();
    expect(() =>
      packCircles(
        {
          ...base,
          seededCircles: [
            { type: 'circle', center: { x: 30, y: 30 }, radius: 10 },
            { type: 'circle', center: { x: 35, y: 30 }, radius: 10 },
          ],
        },
        runtime(),
      ),
    ).toThrow();
  });

  it('validates radius and overlap options', () => {
    const base = {
      bounds: { x: 0, y: 0, width: 50, height: 50 },
      count: 1,
      minRadius: 10,
      maxRadius: 4,
    };
    expect(() => packCircles(base, runtime())).toThrow();
    expect(() =>
      packCircles({ ...base, minRadius: 2, maxRadius: 4, overlapProbability: 2 }, runtime()),
    ).toThrow();
  });

  it('handles samplers, center bias, and controlled overlap', () => {
    let radiusCalls = 0;
    let candidateCalls = 0;
    const strict = packCircles(
      {
        bounds: { x: 0, y: 0, width: 120, height: 120 },
        count: 4,
        minRadius: 10,
        maxRadius: 10,
        radiusSampler: () => {
          radiusCalls++;
          return 10;
        },
        candidateSampler: () => {
          candidateCalls++;
          return { x: 60, y: 60 };
        },
        maxAttempts: 12,
        maxConsecutiveRejects: 12,
      },
      runtime(4),
    );

    expect(radiusCalls).toBe(strict.attempts);
    expect(candidateCalls).toBe(strict.attempts);
    expect(strict.items).toHaveLength(1);
    expect(strict.terminatedBy).toBe('maxAttempts');

    const overlap = packCircles(
      {
        bounds: { x: 0, y: 0, width: 120, height: 120 },
        count: 3,
        minRadius: 10,
        maxRadius: 10,
        radiusSampler: 'uniform',
        candidateSampler: () => ({ x: 60, y: 60 }),
        overlapProbability: 1,
        maxAttempts: 10,
      },
      runtime(5),
    );

    expect(overlap.items).toHaveLength(3);
    expect(overlap.items.some((circle) => circle.clearance < circle.radius)).toBe(true);
  });

  it('reports max-radius-capped clearance above radius', () => {
    const result = packCircles(
      {
        bounds: { x: 0, y: 0, width: 200, height: 200 },
        count: 1,
        minRadius: 5,
        maxRadius: 10,
        candidateSampler: () => ({ x: 100, y: 100 }),
      },
      runtime(9),
    );

    expect(result.items[0]?.radius).toBe(10);
    expect(result.items[0]?.clearance).toBeGreaterThan(10);
  });

  it('can pick the highest-clearance candidate from multiple probes', () => {
    const candidates = [
      { x: 12, y: 12 },
      { x: 100, y: 100 },
    ];
    let index = 0;

    const result = packCircles(
      {
        bounds: { x: 0, y: 0, width: 200, height: 200 },
        count: 1,
        minRadius: 2,
        maxRadius: 50,
        candidateSelection: 'bestClearance',
        candidatesPerAttempt: 2,
        candidateSampler: () => candidates[index++ % candidates.length] ?? { x: 0, y: 0 },
      },
      runtime(12),
    );

    expect(result.items[0]).toEqual(expect.objectContaining({ x: 100, y: 100, radius: 50 }));
  });

  it('can shrink sampled radii into available gaps', () => {
    const base = {
      bounds: { x: 0, y: 0, width: 100, height: 100 },
      count: 1,
      minRadius: 2,
      maxRadius: 20,
      radiusSampler: () => 20,
      candidateSampler: () => ({ x: 10, y: 10 }),
      maxAttempts: 1,
    };

    const strict = packCircles(base, runtime(13));
    const shrink = packCircles({ ...base, shrinkToFit: true }, runtime(13));

    expect(strict.items).toHaveLength(0);
    expect(shrink.items[0]).toEqual(expect.objectContaining({ x: 10, y: 10, radius: 10 }));
  });
});
