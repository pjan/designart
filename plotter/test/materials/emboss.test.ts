import { describe, expect, it } from 'vitest';
import { applyBokashiGradient, applyEmboss, normalMapFromBuffer } from '../../src/lib/materials';
import { sampleBuffer } from './helpers';

describe('materials emboss and bokashi', () => {
  it('creates normal maps and emboss outputs with preserved dimensions', () => {
    const input = sampleBuffer();
    expect(normalMapFromBuffer(input, 1).data).toHaveLength(input.data.length);
    expect(applyEmboss(input, { strength: 1 }).data).toHaveLength(input.data.length);
  });

  it('applies axis-constrained bokashi blur deterministically', () => {
    const input = sampleBuffer();
    expect(applyBokashiGradient(input, { direction: 'horizontal', strength: 0.5, radius: 2 }).data)
      .toEqual(applyBokashiGradient(input, { direction: 'horizontal', strength: 0.5, radius: 2 }).data);
  });
});
