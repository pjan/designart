import type { RngLike } from '../../src/lib/random';
import { expect } from 'vitest';

export class TestRng implements RngLike {
  private state: number;

  constructor(seed = 1) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 0x100000000;
  }
}

export const bounds = { x: 0, y: 0, width: 100, height: 100 };

export function expectInBounds(point: { x: number; y: number }): void {
  expect(point.x).toBeGreaterThanOrEqual(0);
  expect(point.x).toBeLessThanOrEqual(100);
  expect(point.y).toBeGreaterThanOrEqual(0);
  expect(point.y).toBeLessThanOrEqual(100);
}
