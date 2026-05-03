import { describe, expect, it } from 'vitest';
import { applyCanvasWeave } from '../../src/lib/materials';
import { averageDelta, runtime, sampleBuffer } from './helpers';

describe('materials weave', () => {
  it('adds deterministic weave darkening', () => {
    const input = sampleBuffer();
    const out = applyCanvasWeave(input, { spacingX: 2, spacingY: 2, strength: 12, jitter: 0 }, runtime(1));
    expect(averageDelta(input, out)).toBeGreaterThan(0);
    expect(out.data).toEqual(applyCanvasWeave(input, { spacingX: 2, spacingY: 2, strength: 12, jitter: 0 }, runtime(9)).data);
  });
});
