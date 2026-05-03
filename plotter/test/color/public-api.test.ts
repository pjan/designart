import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  createColorScale,
  hexToRgb01,
  interpolateHex,
  normalizeHex,
  oklchToHex,
  rgb01ToHex,
  sampleColorScale,
} from '../../src/lib/color/index.ts';

describe('color public API', () => {
  it('exports conversion, interpolation, metrics, and scale helpers', () => {
    expect(typeof normalizeHex).toBe('function');
    expect(typeof hexToRgb01).toBe('function');
    expect(typeof rgb01ToHex).toBe('function');
    expect(typeof oklchToHex).toBe('function');
    expect(typeof interpolateHex).toBe('function');
    expect(typeof contrastRatio).toBe('function');
    expect(typeof createColorScale).toBe('function');
    expect(typeof sampleColorScale).toBe('function');
  });
});
