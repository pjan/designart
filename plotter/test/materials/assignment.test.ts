import { describe, expect, it } from 'vitest';
import { scalarFieldFromSampler } from '../../src/lib/scalarfield';
import {
  applyDirectionalLightnessOffset,
  applyHslMaterialJitter,
  createMaterialNoiseCache,
  normalizedNoiseAt,
  tangentDirectionLabel,
} from '../../src/lib/materials';
import { runtime } from './helpers';

describe('materials assignment helpers', () => {
  it('normalizes scalar noise with cache reuse', () => {
    const field = scalarFieldFromSampler((x) => x, { kind: 'gradient', rangeKind: 'unit' });
    const cache = createMaterialNoiseCache();
    const a = normalizedNoiseAt({ field, x: 50, y: 0, scale: 1, cache, bounds: { minX: 0, minY: 0, maxX: 100, maxY: 1 } });
    const b = normalizedNoiseAt({ field, x: 50, y: 0, scale: 1, cache, bounds: { minX: 0, minY: 0, maxX: 100, maxY: 1 } });
    expect(a).toBeCloseTo(b);
    expect(cache.byScale.size).toBe(1);
  });

  it('applies HSL jitter and directional offsets', () => {
    const jittered = applyHslMaterialJitter([0.5, 0.5, 0.5], { hue: 0.01, lightness: 0.01 }, runtime(1));
    expect(jittered[0]).toBeGreaterThanOrEqual(0);
    expect(applyDirectionalLightnessOffset([0, 0, 0.5], 'up', { labels: { up: 0.1 } })[2]).toBeCloseTo(0.6);
    expect(tangentDirectionLabel({ x: 1, y: 0 }, ['right', 'down', 'left', 'up'])).toBe('right');
  });
});
