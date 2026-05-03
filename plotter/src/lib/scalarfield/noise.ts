import { createRandomStream, type RandomStream, type SeedInput } from '$lib/random';
import type { ScalarField } from './types.ts';

const VALUE_NOISE_X_SHIFT_BITS = 4;
const VALUE_NOISE_X_STRIDE = 1 << VALUE_NOISE_X_SHIFT_BITS;
const VALUE_NOISE_Z_SHIFT_BITS = 8;
const VALUE_NOISE_Z_STRIDE = 1 << VALUE_NOISE_Z_SHIFT_BITS;
const VALUE_NOISE_TABLE_MASK = 8190;

function cosineSmooth(value: number): number {
  return 0.5 * (1 - Math.cos(value * Math.PI));
}

function readNoiseTable(table: readonly number[], index: number): number {
  return table[index & VALUE_NOISE_TABLE_MASK] ?? 0;
}

export class ValueNoise3D {
  readonly #table: number[];

  constructor(random: RandomStream) {
    this.#table = new Array(VALUE_NOISE_TABLE_MASK + 1);
    for (let tableIndex = 0; tableIndex <= VALUE_NOISE_TABLE_MASK; tableIndex += 1) {
      this.#table[tableIndex] = random.next();
    }
  }

  sample(sampleX: number, sampleY = 0, sampleZ = 0): number {
    const x = Math.abs(sampleX);
    const y = Math.abs(sampleY);
    const z = Math.abs(sampleZ);
    let floorX = Math.floor(x);
    let floorY = Math.floor(y);
    let floorZ = Math.floor(z);
    let fracX = x - floorX;
    let fracY = y - floorY;
    let fracZ = z - floorZ;
    let total = 0;
    let amplitude = 0.5;

    for (let octaveIndex = 0; octaveIndex < 3; octaveIndex += 1) {
      let tableOffset =
        floorX + (floorY << VALUE_NOISE_X_SHIFT_BITS) + (floorZ << VALUE_NOISE_Z_SHIFT_BITS);
      const blendX = cosineSmooth(fracX);
      const blendY = cosineSmooth(fracY);
      const blendZ = cosineSmooth(fracZ);

      let lowerFront = readNoiseTable(this.#table, tableOffset);
      lowerFront += blendX * (readNoiseTable(this.#table, tableOffset + 1) - lowerFront);
      let upperFront = readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE);
      upperFront +=
        blendX *
        (readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE + 1) - upperFront);
      lowerFront += blendY * (upperFront - lowerFront);

      tableOffset += VALUE_NOISE_Z_STRIDE;
      let lowerBack = readNoiseTable(this.#table, tableOffset);
      lowerBack += blendX * (readNoiseTable(this.#table, tableOffset + 1) - lowerBack);
      let upperBack = readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE);
      upperBack +=
        blendX *
        (readNoiseTable(this.#table, tableOffset + VALUE_NOISE_X_STRIDE + 1) - upperBack);
      lowerBack += blendY * (upperBack - lowerBack);

      lowerFront += blendZ * (lowerBack - lowerFront);
      total += lowerFront * amplitude;
      amplitude *= 0.8;

      floorX <<= 1;
      floorY <<= 1;
      floorZ <<= 1;
      fracX *= 2;
      fracY *= 2;
      fracZ *= 2;

      if (fracX >= 1) {
        floorX += 1;
        fracX -= 1;
      }
      if (fracY >= 1) {
        floorY += 1;
        fracY -= 1;
      }
      if (fracZ >= 1) {
        floorZ += 1;
        fracZ -= 1;
      }
    }

    return total;
  }

  toScalarField(label = 'valueNoise3D'): ScalarField {
    return {
      sample: (x, y = 0, z = 0) => this.sample(x, y, z),
      metadata: {
        kind: 'noise',
        rangeKind: 'unit',
        range: { min: 0, max: 1 },
        label,
      },
    };
  }
}

export function createValueNoise3D(random: RandomStream): ValueNoise3D {
  return new ValueNoise3D(random);
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(t: number, a: number, b: number): number {
  return a + t * (b - a);
}

function grad(hash: number, x: number, y: number): number {
  const h = hash & 3;
  const u = h < 2 ? x : y;
  const v = h < 2 ? y : x;
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
}

export class PerlinNoise {
  readonly #perm: Uint8Array;

  constructor(seedOrRandom: SeedInput | RandomStream) {
    const random = typeof seedOrRandom === 'object' && 'next' in seedOrRandom
      ? seedOrRandom
      : createRandomStream(seedOrRandom, 'perlin');
    const p = new Uint8Array(256);
    for (let index = 0; index < 256; index += 1) {
      p[index] = index;
    }
    for (let index = 255; index > 0; index -= 1) {
      const swapIndex = Math.floor(random.next() * (index + 1));
      const current = p[index] ?? 0;
      p[index] = p[swapIndex] ?? current;
      p[swapIndex] = current;
    }
    this.#perm = new Uint8Array(512);
    for (let index = 0; index < 512; index += 1) {
      this.#perm[index] = p[index & 255] ?? 0;
    }
  }

  noise(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const a = ((this.#perm[xi] ?? 0) + yi) & 255;
    const b = ((this.#perm[xi + 1] ?? 0) + yi) & 255;
    const aa = this.#perm[a] ?? 0;
    const ab = this.#perm[a + 1] ?? 0;
    const ba = this.#perm[b] ?? 0;
    const bb = this.#perm[b + 1] ?? 0;
    const result = lerp(
      v,
      lerp(u, grad(aa, xf, yf), grad(ba, xf - 1, yf)),
      lerp(u, grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1)),
    );
    return (result + 1) / 2;
  }

  sample(x: number, y = 0): number {
    return this.noise(x, y);
  }

  toScalarField(label = 'perlinNoise'): ScalarField {
    return {
      sample: (x, y = 0) => this.noise(x, y),
      metadata: {
        kind: 'noise',
        rangeKind: 'unit',
        range: { min: 0, max: 1 },
        label,
      },
    };
  }
}

export function createPerlinNoise(seedOrRandom: SeedInput | RandomStream): PerlinNoise {
  return new PerlinNoise(seedOrRandom);
}
