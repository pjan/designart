import { createRandomRoot } from '../../src/lib/random';
import type { PackingRuntime, PackedSiblingCircle } from '../../src/lib/packing';
import { expect } from 'vitest';

export function runtime(seed = 1234, label = 'packing-test'): PackingRuntime {
  return { rng: createRandomRoot(seed, { algorithm: label }).stream('main') };
}

export function expectNoCircleOverlaps(
  circles: readonly PackedSiblingCircle[],
  spacing = 0,
): void {
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i];
      const b = circles[j];
      if (!a || !b) continue;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      expect(distance + 1e-6).toBeGreaterThanOrEqual(a.radius + b.radius + spacing);
    }
  }
}

export function expectInsideEnclosure(
  enclosure: PackedSiblingCircle,
  circles: readonly PackedSiblingCircle[],
): void {
  for (const circle of circles) {
    expect(Math.hypot(enclosure.x - circle.x, enclosure.y - circle.y) + circle.radius)
      .toBeLessThanOrEqual(enclosure.radius + 1e-6);
  }
}
