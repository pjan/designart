import { describe, expect, it } from 'vitest';
import { applyFilmGrain, applyGrain, applyLuminanceSpeckle, applyMezzotint } from '../../src/lib/materials';
import { averageDelta, runtime, sampleBuffer } from './helpers';

describe('materials grain', () => {
  it('is deterministic for the same stream seed', () => {
    const input = sampleBuffer();
    expect(applyGrain(input, { amount: 12 }, runtime(4)).data)
      .toEqual(applyGrain(input, { amount: 12 }, runtime(4)).data);
  });

  it('stronger grain produces larger average delta', () => {
    const input = sampleBuffer();
    expect(averageDelta(input, applyGrain(input, { amount: 20 }, runtime(2))))
      .toBeGreaterThan(averageDelta(input, applyGrain(input, { amount: 4 }, runtime(2))));
  });

  it('applies film, luminance speckle, and mezzotint without changing dimensions', () => {
    const input = sampleBuffer();
    expect(applyFilmGrain(input, { amount: 10 }, runtime(1)).data).toHaveLength(input.data.length);
    expect(applyLuminanceSpeckle(input, { amount: 30, darkProbability: 0.5 }, runtime(1)).data).toHaveLength(input.data.length);
    expect(applyMezzotint(input, { amount: 30 }, runtime(1)).data).toHaveLength(input.data.length);
  });
});
