import { describe, expect, it } from 'vitest';
import { encloseCircles, packCircleSiblings } from '../../src/lib/packing';
import { expectInsideEnclosure, expectNoCircleOverlaps, runtime } from './helpers.ts';

describe('packing sibling circles', () => {
  it('handles empty, single, and two-circle cases', () => {
    expect(packCircleSiblings([])).toEqual({ circles: [], enclosingRadius: 0 });
    expect(packCircleSiblings([5])).toEqual({
      circles: [{ x: 0, y: 0, radius: 5 }],
      enclosingRadius: 5,
    });
    const two = packCircleSiblings([5, 7]);
    expect(two.circles).toHaveLength(2);
    expect(
      Math.hypot(
        (two.circles[0]?.x ?? 0) - (two.circles[1]?.x ?? 0),
        (two.circles[0]?.y ?? 0) - (two.circles[1]?.y ?? 0),
      ),
    ).toBeCloseTo(12, 6);
  });

  it('places varied radii without overlaps and encloses the result', () => {
    const result = packCircleSiblings([12, 8, 5, 11, 6, 4, 9]);
    expectNoCircleOverlaps(result.circles);
    expectInsideEnclosure({ x: 0, y: 0, radius: result.enclosingRadius }, result.circles);
  });

  it('places the module-lab default sibling ramp without overlaps', () => {
    const count = 28;
    const min = 5;
    const max = 28;
    const radii = Array.from({ length: count }, (_, index) => {
      const t = count <= 1 ? 0 : index / (count - 1);
      return max * Math.pow(min / max, t);
    });

    const result = packCircleSiblings(radii);

    expect(result.circles).toHaveLength(count);
    expectNoCircleOverlaps(result.circles);
    expectInsideEnclosure({ x: 0, y: 0, radius: result.enclosingRadius }, result.circles);
  });

  it('supports deterministic runtime shuffle and requires runtime when enabled', () => {
    expect(() => packCircleSiblings([3, 4, 5], { shuffle: true })).toThrow();
    const first = packCircleSiblings([3, 4, 5, 6], { shuffle: true }, runtime(44));
    const second = packCircleSiblings([3, 4, 5, 6], { shuffle: true }, runtime(44));
    expect(first).toEqual(second);
    expectNoCircleOverlaps(first.circles);
  });

  it('computes enclosing circles for basis cases', () => {
    expect(encloseCircles([])).toEqual({ x: 0, y: 0, radius: 0 });
    expect(encloseCircles([{ x: 3, y: 4, radius: 5 }])).toEqual({ x: 3, y: 4, radius: 5 });
    const two = encloseCircles([
      { x: 0, y: 0, radius: 2 },
      { x: 10, y: 0, radius: 4 },
    ]);
    expect(two.radius).toBeCloseTo(8, 6);
    expectInsideEnclosure(two, [
      { x: 0, y: 0, radius: 2 },
      { x: 10, y: 0, radius: 4 },
    ]);

    const three = [
      { x: 0, y: 0, radius: 2 },
      { x: 16, y: 0, radius: 3 },
      { x: 5, y: 14, radius: 4 },
    ];
    const enclosure = encloseCircles(three);
    expectInsideEnclosure(enclosure, three);
    expect(enclosure.radius).toBeGreaterThan(10);
  });

  it('throws on invalid inputs', () => {
    expect(() => packCircleSiblings([1, 0])).toThrow();
    expect(() => encloseCircles([{ x: Number.NaN, y: 0, radius: 1 }])).toThrow();
  });
});
