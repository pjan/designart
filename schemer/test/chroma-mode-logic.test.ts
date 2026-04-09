import { describe, it, expect } from 'vitest';
import { findOverridesExceedingCaps } from '../src/lib/chroma-mode-logic.js';

describe('findOverridesExceedingCaps', () => {
  it('returns empty array when colorOverrides is null', () => {
    expect(findOverridesExceedingCaps(null, [0.1, 0.1, 0.1])).toEqual([]);
  });

  it('returns empty array when colorOverrides is empty object', () => {
    expect(findOverridesExceedingCaps({}, [0.1, 0.1, 0.1])).toEqual([]);
  });

  it('returns empty array when all overrides are within caps', () => {
    const overrides = { '1,0': { H: 250, C: 0.05 }, '1,1': { H: 250, C: 0.08 } };
    expect(findOverridesExceedingCaps(overrides, [0.1, 0.1, 0.1])).toEqual([]);
  });

  it('returns keys of overrides that exceed their level cap', () => {
    const overrides = { '1,0': { H: 250, C: 0.15 }, '1,1': { H: 250, C: 0.05 } };
    expect(findOverridesExceedingCaps(overrides, [0.1, 0.1, 0.1])).toEqual(['1,0']);
  });

  it('returns multiple keys when multiple overrides exceed caps', () => {
    const overrides = {
      '1,0': { H: 250, C: 0.15 },
      '1,1': { H: 250, C: 0.12 },
      '1,2': { H: 250, C: 0.05 },
    };
    const result = findOverridesExceedingCaps(overrides, [0.1, 0.1, 0.1]);
    expect(result.length).toBe(2);
    expect(result).toContain('1,0');
    expect(result).toContain('1,1');
  });

  it('correctly parses level index from the override key', () => {
    const overrides = { '2,1': { H: 100, C: 0.2 } };
    expect(findOverridesExceedingCaps(overrides, [0.3, 0.05, 0.3])).toEqual(['2,1']);
  });

  it('treats missing cap as Infinity (override is always valid)', () => {
    const overrides = { '1,5': { H: 250, C: 0.5 } };
    expect(findOverridesExceedingCaps(overrides, [0.1, 0.1])).toEqual([]);
  });

  it('override exactly at cap is NOT considered exceeding', () => {
    expect(findOverridesExceedingCaps({ '1,0': { H: 250, C: 0.1 } }, [0.1])).toEqual([]);
  });

  it('override just barely above cap IS considered exceeding', () => {
    expect(findOverridesExceedingCaps({ '1,0': { H: 250, C: 0.100001 } }, [0.1])).toEqual(['1,0']);
  });

  it('handles overrides across different hue rows', () => {
    const overrides = {
      '1,0': { H: 250, C: 0.15 },
      '3,0': { H: 100, C: 0.15 },
      '2,1': { H: 50, C: 0.05 },
    };
    const result = findOverridesExceedingCaps(overrides, [0.1, 0.1]);
    expect(result.length).toBe(2);
    expect(result).toContain('1,0');
    expect(result).toContain('3,0');
  });
});
