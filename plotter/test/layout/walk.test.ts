import { describe, expect, it } from 'vitest';
import type { RandomStream, WeightedEntry } from '../../src/lib/random/index.ts';
import {
  createGridOccupancy,
  getCell,
  randomOrthogonalWalk,
} from '../../src/lib/layout/index.ts';

class SequenceRandomStream implements RandomStream {
  readonly seed = 1;
  readonly label = 'sequence';
  #index = 0;

  constructor(private readonly values: readonly number[]) {}

  next(): number {
    const value = this.values[this.#index % this.values.length] ?? 0;
    this.#index++;
    return value;
  }

  float(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  int(min: number, max: number): number {
    return Math.floor(this.float(Math.ceil(min), Math.floor(max) + 1));
  }

  bool(probability = 0.5): boolean {
    return this.next() < probability;
  }

  percent(percent = 50): boolean {
    return this.bool(percent / 100);
  }

  choice<T>(values: readonly T[]): T {
    const value = values[this.int(0, values.length - 1)];
    if (value === undefined) throw new Error('invalid sequence choice');
    return value;
  }

  weighted<T>(entries: readonly WeightedEntry<T>[]): T {
    const entry = entries.find((candidate) => candidate.weight > 0);
    if (!entry) throw new Error('invalid sequence weighted choice');
    return entry.value;
  }

  shuffle<T>(values: readonly T[]): T[] {
    return [...values];
  }

  mutateShuffle<T>(values: T[]): T[] {
    return values;
  }

  gaussian(): number {
    return 0;
  }

  fork(label: string): RandomStream {
    return new SequenceRandomStream(this.values.map((value) => value + label.length * 0));
  }
}

describe('layout random walk', () => {
  it('accepts deterministic orthogonal steps and can mark visited cells', () => {
    const grid = createGridOccupancy({ columns: 4, rows: 4 });
    const result = randomOrthogonalWalk({
      occupancy: grid,
      start: { col: 1, row: 1 },
      steps: 2,
      markVisited: true,
    }, { rng: new SequenceRandomStream([0.26, 0.51]) });

    expect(result.terminatedBy).toBe('steps');
    expect(result.accepted).toBe(2);
    expect(result.segments).toEqual([
      { from: { col: 1, row: 1 }, to: { col: 2, row: 1 }, direction: 'right' },
      { from: { col: 2, row: 1 }, to: { col: 2, row: 2 }, direction: 'down' },
    ]);
    expect(getCell(grid, { col: 2, row: 1 })).toBe(0);
    expect(getCell(result.occupancy, { col: 2, row: 1 })).toBe(1);
    expect(getCell(result.occupancy, { col: 2, row: 2 })).toBe(1);
  });

  it('keeps occupancy identity when markVisited is false', () => {
    const grid = createGridOccupancy({ columns: 2, rows: 2 });
    const result = randomOrthogonalWalk({
      occupancy: grid,
      start: { col: 0, row: 0 },
      steps: 1,
      markVisited: false,
    }, { rng: new SequenceRandomStream([0.26]) });

    expect(result.occupancy).toBe(grid);
  });
});
