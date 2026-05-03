import { deriveSeed, normalizeSeed } from './seed.ts';
import { Sfc32 } from './sfc32.ts';
import type { RandomStream, SeedInput, WeightedEntry } from './types.ts';

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${name} must be finite`);
  }
}

function assertProbability(value: number, name: string, max: number): void {
  assertFinite(value, name);
  if (value < 0 || value > max) {
    throw new Error(`${name} must be in [0, ${max}]`);
  }
}

export class Sfc32RandomStream implements RandomStream {
  readonly seed: number;
  readonly label: string;

  readonly #generator: Sfc32;
  #gaussianSpare: number | undefined;

  constructor(seed: SeedInput, label = 'default') {
    this.seed = normalizeSeed(seed);
    this.label = label;
    this.#generator = new Sfc32(
      deriveSeed(this.seed, 'sfc32.a'),
      deriveSeed(this.seed, 'sfc32.b'),
      deriveSeed(this.seed, 'sfc32.c'),
      deriveSeed(this.seed, 'sfc32.d'),
    );
  }

  next(): number {
    return this.#generator.next();
  }

  float(min: number, max: number): number {
    assertFinite(min, 'min');
    assertFinite(max, 'max');
    if (max < min) {
      throw new Error('max must be greater than or equal to min');
    }
    return min + (max - min) * this.next();
  }

  int(min: number, max: number): number {
    assertFinite(min, 'min');
    assertFinite(max, 'max');
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    if (hi < lo) {
      throw new Error('max must be greater than or equal to min');
    }
    return Math.floor(this.float(lo, hi + 1));
  }

  bool(probability = 0.5): boolean {
    assertProbability(probability, 'probability', 1);
    return this.next() < probability;
  }

  percent(percent = 50): boolean {
    assertProbability(percent, 'percent', 100);
    return this.bool(percent / 100);
  }

  choice<T>(values: readonly T[]): T {
    if (values.length === 0) {
      throw new Error('choice() requires at least one value');
    }
    const value = values[this.int(0, values.length - 1)];
    if (value === undefined) {
      throw new Error('choice() produced an invalid index');
    }
    return value;
  }

  weighted<T>(entries: readonly WeightedEntry<T>[]): T {
    let total = 0;
    for (const entry of entries) {
      if (!Number.isFinite(entry.weight)) {
        throw new Error('weighted() entries must have finite weights');
      }
      if (entry.weight > 0) total += entry.weight;
    }
    if (total <= 0) {
      throw new Error('weighted() requires at least one positive weight');
    }

    let pick = this.float(0, total);
    for (const entry of entries) {
      if (entry.weight <= 0) continue;
      pick -= entry.weight;
      if (pick < 0) return entry.value;
    }

    const fallback = [...entries].reverse().find((entry) => entry.weight > 0);
    if (!fallback) {
      throw new Error('weighted() could not resolve a fallback entry');
    }
    return fallback.value;
  }

  shuffle<T>(values: readonly T[]): T[] {
    return this.mutateShuffle([...values]);
  }

  mutateShuffle<T>(values: T[]): T[] {
    for (let index = values.length - 1; index > 0; index--) {
      const swapIndex = this.int(0, index);
      const current = values[index];
      const swap = values[swapIndex];
      if (current === undefined || swap === undefined) continue;
      values[index] = swap;
      values[swapIndex] = current;
    }
    return values;
  }

  gaussian(mean = 0, stdDev = 1): number {
    assertFinite(mean, 'mean');
    assertFinite(stdDev, 'stdDev');
    if (this.#gaussianSpare !== undefined) {
      const spare = this.#gaussianSpare;
      this.#gaussianSpare = undefined;
      return mean + spare * stdDev;
    }

    let u: number;
    let v: number;
    let s: number;
    do {
      u = this.float(-1, 1);
      v = this.float(-1, 1);
      s = u * u + v * v;
    } while (s <= 0 || s >= 1);

    const multiplier = Math.sqrt((-2 * Math.log(s)) / s);
    this.#gaussianSpare = v * multiplier;
    return mean + u * multiplier * stdDev;
  }

  fork(label: string): RandomStream {
    if (label.length === 0) {
      throw new Error('Random stream fork label must not be empty');
    }
    return new Sfc32RandomStream(deriveSeed(this.seed, `${this.label}.${label}`), `${this.label}.${label}`);
  }
}

export function createRandomStream(seed: SeedInput, label?: string): RandomStream {
  return new Sfc32RandomStream(seed, label);
}
