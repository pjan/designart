/**
 * Seeded pseudo-random number generator using the mulberry32 algorithm.
 * Produces deterministic, reproducible sequences from a given seed.
 * No p5.js dependency — safe to use in tests and outside the sketch lifecycle.
 */
export class Rng {
  readonly #seed: number;
  #state: number;

  constructor(seed: number) {
    this.#seed = seed >>> 0;
    this.#state = this.#seed;
  }

  /** Reset to the original seed, replaying the same sequence. */
  reset(): void {
    this.#state = this.#seed;
  }

  /** Returns the next value in [0, 1). */
  next(): number {
    // mulberry32
    this.#state = (this.#state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.#state ^ (this.#state >>> 15), 1 | this.#state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  random(): number;
  random(max: number): number;
  random(min: number, max: number): number;
  random(minOrMax?: number, max?: number): number {
    const r = this.next();
    if (minOrMax === undefined) return r;
    if (max === undefined) return r * minOrMax;
    return minOrMax + r * (max - minOrMax);
  }

  /** Returns a random integer in [min, max] inclusive. */
  randomInt(min: number, max: number): number {
    return Math.floor(this.random(min, max + 1));
  }
}

export function createRng(seed: number): Rng {
  return new Rng(seed);
}
