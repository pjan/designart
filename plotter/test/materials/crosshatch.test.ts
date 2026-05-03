import { describe, expect, it } from 'vitest';
import { applyCrosshatchGrain, constantMask } from '../../src/lib/materials';
import { averageDelta, runtime, sampleBuffer, expectSameDimensions } from './helpers';

describe('applyCrosshatchGrain', () => {
  it('is deterministic for the same seed', () => {
    const input = sampleBuffer();
    const a = applyCrosshatchGrain(input, { amount: 15 }, runtime(3));
    const b = applyCrosshatchGrain(input, { amount: 15 }, runtime(3));
    expect(a.data).toEqual(b.data);
  });

  it('preserves buffer dimensions', () => {
    const input = sampleBuffer(16, 12);
    const result = applyCrosshatchGrain(input, { amount: 10 }, runtime(1));
    expectSameDimensions(input, result);
  });

  it('changes luminance in oriented bands', () => {
    const input = sampleBuffer();
    const result = applyCrosshatchGrain(input, { amount: 20 }, runtime(1));
    expect(averageDelta(input, result)).toBeGreaterThan(0);
  });

  it('stronger amount produces larger average delta', () => {
    const input = sampleBuffer();
    const weak = applyCrosshatchGrain(input, { amount: 5 }, runtime(1));
    const strong = applyCrosshatchGrain(input, { amount: 40 }, runtime(1));
    expect(averageDelta(input, strong)).toBeGreaterThan(averageDelta(input, weak));
  });

  it('zero amount produces no change', () => {
    const input = sampleBuffer();
    const result = applyCrosshatchGrain(input, { amount: 0 }, runtime(1));
    expect(result.data).toEqual(input.data);
  });

  it('respects mask', () => {
    const input = sampleBuffer();
    const zeroMask = constantMask(0);
    const result = applyCrosshatchGrain(input, { amount: 20, mask: zeroMask }, runtime(1));
    // Zero mask means no change
    expect(result.data).toEqual(input.data);
  });

  it('does not mutate the input buffer', () => {
    const input = sampleBuffer();
    const dataCopy = new Uint8ClampedArray(input.data);
    applyCrosshatchGrain(input, { amount: 20 }, runtime(1));
    expect(input.data).toEqual(dataCopy);
  });
});
