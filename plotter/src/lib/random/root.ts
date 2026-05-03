import { deriveSeed, normalizeSeed } from './seed.ts';
import { createRandomStream } from './stream.ts';
import type { RandomRoot, RandomStream, SeedInput } from './types.ts';

export class DefaultRandomRoot implements RandomRoot {
  readonly masterSeed: number;
  readonly algorithm?: string;

  constructor(seed: SeedInput, options: { algorithm?: string } = {}) {
    this.masterSeed = normalizeSeed(seed);
    this.algorithm = options.algorithm;
  }

  stream(label: string): RandomStream {
    return createRandomStream(this.seedFor(label), label);
  }

  seedFor(label: string): number {
    return deriveSeed(this.masterSeed, label);
  }
}

export function createRandomRoot(
  seed: SeedInput,
  options?: { algorithm?: string },
): RandomRoot {
  return new DefaultRandomRoot(seed, options);
}
