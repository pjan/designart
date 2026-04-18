export function createHashFromSeed(seed: number): string {
  let state = seed >>> 0;
  let hash = '0x';
  for (let index = 0; index < 64; index += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    hash += ((state >>> 0) & 0xf).toString(16);
  }
  return hash;
}

export class DualHashRandom {
  readonly hash: string;
  #useA = false;
  readonly #prngA: () => number;
  readonly #prngB: () => number;

  constructor(hash: string) {
    this.hash = hash;
    this.#prngA = this.#makePrng(hash.slice(2, 34));
    this.#prngB = this.#makePrng(hash.slice(34, 66));
    for (let index = 0; index < 1_000_000; index += 2) {
      this.#prngA();
      this.#prngB();
    }
  }

  static fromSeed(seed: number): DualHashRandom {
    return new DualHashRandom(createHashFromSeed(seed));
  }

  #makePrng(hashHalf: string): () => number {
    let a = parseInt(hashHalf.slice(0, 8), 16);
    let b = parseInt(hashHalf.slice(8, 16), 16);
    let c = parseInt(hashHalf.slice(16, 24), 16);
    let d = parseInt(hashHalf.slice(24, 32), 16);
    return () => {
      a |= 0;
      b |= 0;
      c |= 0;
      d |= 0;
      const value = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + value) | 0;
      return (value >>> 0) / 4294967296;
    };
  }

  dec(): number {
    this.#useA = !this.#useA;
    return this.#useA ? this.#prngA() : this.#prngB();
  }

  num(min: number, max: number): number {
    return min + (max - min) * this.dec();
  }

  int(min: number, max: number): number {
    return Math.floor(this.num(min, max + 1));
  }

  bool(percent = 50): boolean {
    return this.dec() < percent / 100;
  }

  choice<T>(values: readonly T[]): T {
    if (values.length === 0) {
      throw new Error('DualHashRandom.choice() requires at least one value');
    }
    const choice = values[this.int(0, values.length - 1)];
    if (choice === undefined) {
      throw new Error('DualHashRandom.choice() produced an invalid index');
    }
    return choice;
  }

  weightedChoice<T>(...pairs: Array<[number, T]>): T {
    if (pairs.length === 0) {
      throw new Error('DualHashRandom.weightedChoice() requires at least one weighted pair');
    }
    let total = 0;
    const cumulative: number[] = [];
    for (const [weight] of pairs) {
      total += weight;
      cumulative.push(total);
    }
    const pick = this.dec() * total;
    for (let index = 0; index < cumulative.length; index += 1) {
      const threshold = cumulative[index];
      const pair = pairs[index];
      if (threshold !== undefined && pair !== undefined && threshold > pick) {
        return pair[1];
      }
    }
    const fallbackPair = pairs[pairs.length - 1];
    if (!fallbackPair) {
      throw new Error('DualHashRandom.weightedChoice() could not resolve a fallback pair');
    }
    return fallbackPair[1];
  }
}
