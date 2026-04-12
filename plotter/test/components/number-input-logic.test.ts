import { describe, it, expect } from 'vitest';
import {
  clamp,
  autoDecimals,
  applyStep,
  parseInput,
  formatValue,
} from '../../src/lib/components/primitives/number-input-logic.js';

describe('clamp', () => {
  it('returns value within range unchanged', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps to min', () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  it('clamps to max', () => {
    expect(clamp(11, 0, 10)).toBe(10);
  });

  it('handles -Infinity min', () => {
    expect(clamp(-999, -Infinity, 10)).toBe(-999);
  });

  it('handles Infinity max', () => {
    expect(clamp(999, 0, Infinity)).toBe(999);
  });
});

describe('autoDecimals', () => {
  it('returns 0 for integer step', () => {
    expect(autoDecimals(1)).toBe(0);
    expect(autoDecimals(10)).toBe(0);
  });

  it('returns 1 for step with one decimal place', () => {
    expect(autoDecimals(0.5)).toBe(1);
  });

  it('returns 2 for step with two decimal places', () => {
    expect(autoDecimals(0.01)).toBe(2);
  });

  it('returns 3 for step with three decimal places', () => {
    expect(autoDecimals(0.001)).toBe(3);
  });
});

describe('applyStep', () => {
  it('increments by step', () => {
    expect(applyStep(5, 1, 1, -Infinity, Infinity)).toBe(6);
  });

  it('decrements by step', () => {
    expect(applyStep(5, 1, -1, -Infinity, Infinity)).toBe(4);
  });

  it('clamps result to max', () => {
    expect(applyStep(9, 1, 1, 0, 10)).toBe(10);
    expect(applyStep(10, 1, 1, 0, 10)).toBe(10);
  });

  it('clamps result to min', () => {
    expect(applyStep(1, 1, -1, 0, 10)).toBe(0);
    expect(applyStep(0, 1, -1, 0, 10)).toBe(0);
  });

  it('handles decimal step without floating point drift', () => {
    // 0.1 + 0.1 + 0.1 = 0.30000000000000004 without rounding
    const result = applyStep(0.2, 0.1, 1, -Infinity, Infinity);
    expect(result).toBe(0.3);
  });

  it('handles negative values', () => {
    expect(applyStep(-5, 1, 1, -Infinity, Infinity)).toBe(-4);
    expect(applyStep(-5, 1, -1, -Infinity, Infinity)).toBe(-6);
  });

  it('handles large step', () => {
    expect(applyStep(0, 10, 1, 0, 100)).toBe(10);
    expect(applyStep(100, 10, -1, 0, 100)).toBe(90);
  });
});

describe('parseInput', () => {
  it('parses a valid integer string', () => {
    expect(parseInput('42')).toBe(42);
  });

  it('parses a valid negative string', () => {
    expect(parseInput('-10')).toBe(-10);
  });

  it('parses a valid decimal string', () => {
    expect(parseInput('3.14')).toBe(3.14);
  });

  it('returns null for empty string', () => {
    expect(parseInput('')).toBeNull();
  });

  it('returns null for non-numeric string', () => {
    expect(parseInput('abc')).toBeNull();
  });

  it('returns null for partial input like lone minus', () => {
    expect(parseInput('-')).toBeNull();
  });

  it('returns null for just a decimal point', () => {
    expect(parseInput('.')).toBeNull();
  });
});

describe('formatValue', () => {
  it('formats integer with 0 decimals', () => {
    expect(formatValue(42, 0)).toBe('42');
  });

  it('formats float with 2 decimals', () => {
    expect(formatValue(3.1, 2)).toBe('3.10');
  });

  it('rounds to specified decimals', () => {
    expect(formatValue(3.14159, 2)).toBe('3.14');
  });

  it('formats negative number', () => {
    expect(formatValue(-5, 0)).toBe('-5');
  });

  it('pads trailing zeros', () => {
    expect(formatValue(1, 3)).toBe('1.000');
  });
});
