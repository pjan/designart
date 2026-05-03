import type { SeedInput } from './types.ts';

export const RANDOM_DERIVATION_VERSION = 1;

const ZERO_SEED_FALLBACK = 0x6d2b79f5;
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

function utf8Bytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

export function fnv1a32(bytes: Uint8Array): number {
  let hash = FNV_OFFSET;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

export function normalizeSeed(seed: SeedInput): number {
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) {
      throw new Error('Seed number must be finite');
    }
    return Math.floor(seed) >>> 0;
  }
  return fnv1a32(utf8Bytes(seed));
}

export function deriveSeed(parentSeed: SeedInput, label: string): number {
  if (label.length === 0) {
    throw new Error('Random seed label must not be empty');
  }
  const parentSeedUint32 = normalizeSeed(parentSeed);
  const hash = fnv1a32(
    utf8Bytes(`designart-random:v${RANDOM_DERIVATION_VERSION}:${parentSeedUint32}:${label}`),
  );
  return hash === 0 ? ZERO_SEED_FALLBACK : hash;
}

export function deriveOwnedSeeds<K extends string>(
  rootSeed: SeedInput,
  labels: Record<K, string>,
): Record<K, number> {
  const entries = Object.entries(labels) as Array<[K, string]>;
  const seeds = {} as Record<K, number>;
  for (const [key, label] of entries) {
    seeds[key] = deriveSeed(rootSeed, label);
  }
  return seeds;
}
