import { describe, expect, it } from 'vitest';
import { applyVignette } from '../../src/lib/materials';
import { sampleBuffer } from './helpers';

describe('materials vignette', () => {
  it('darkens edges more than the center', () => {
    const input = sampleBuffer(5, 5);
    const out = applyVignette(input, { strength: 0.8, power: 2 });
    const center = out.data[4 * (2 * 5 + 2)] ?? 0;
    const corner = out.data[0] ?? 0;
    expect(center).toBeGreaterThan(corner);
  });
});
