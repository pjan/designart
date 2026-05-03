import { expect } from 'vitest';

export const line = [
  { x: 0, y: 0 },
  { x: 3, y: 0 },
  { x: 3, y: 4 },
] as const;

export function expectPointClose(actual: { x: number; y: number }, expected: { x: number; y: number }, precision = 6): void {
  expect(actual.x).toBeCloseTo(expected.x, precision);
  expect(actual.y).toBeCloseTo(expected.y, precision);
}

