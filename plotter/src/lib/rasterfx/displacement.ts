import type { Vec2 } from '$lib/geometry';
import { assertRgbaBuffer, cloneRgbaBuffer, writeRgba01 } from './buffer.ts';
import { sampleRgba } from './sample.ts';
import type {
  ApplyDisplacementOptions,
  AttractorDisplacementOptions,
  CurlDisplacementOptions,
  LensDisplacementOptions,
  NoiseDisplacementOptions,
  RasterAttractor,
  RasterSampleOptions,
  RgbaBuffer,
  ScanPassDisplacementOptions,
  WaveDisplacementOptions,
} from './types.ts';

export function applyDisplacement(
  buffer: RgbaBuffer,
  options: ApplyDisplacementOptions,
): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const amount = options.amount ?? 1;
  const out = new Uint8ClampedArray(buffer.data.length);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const displacement = sampleField(options.field, x, y);
      if (!Number.isFinite(displacement.x) || !Number.isFinite(displacement.y)) {
        throw new Error('displacement field must return finite x and y values');
      }
      const rgba = sampleRgba(buffer, x + displacement.x * amount, y + displacement.y * amount, options);
      writeRgba01(out, 4 * (y * buffer.width + x), rgba);
    }
  }
  return { width: buffer.width, height: buffer.height, data: out };
}

export function applyNoiseDisplacement(
  buffer: RgbaBuffer,
  options: NoiseDisplacementOptions,
): RgbaBuffer {
  const frequency = options.frequency ?? 1;
  const angle = options.angle ?? 0;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return applyDisplacement(buffer, {
    ...options,
    field: (x, y) => {
      const nx = options.noise(x * frequency, y * frequency) * options.amplitude;
      const ny = options.noise(x * frequency + 31.7, y * frequency + 47.3) * options.amplitude;
      return { x: nx * cos - ny * sin, y: nx * sin + ny * cos };
    },
  });
}

export function applyCurlDisplacement(
  buffer: RgbaBuffer,
  options: CurlDisplacementOptions,
): RgbaBuffer {
  const frequency = options.frequency ?? 1;
  const epsilon = options.epsilon ?? 1;
  return applyDisplacement(buffer, {
    ...options,
    field: (x, y) => {
      const sx = x * frequency;
      const sy = y * frequency;
      const dNdx = (options.noise(sx + epsilon, sy) - options.noise(sx - epsilon, sy)) / (2 * epsilon);
      const dNdy = (options.noise(sx, sy + epsilon) - options.noise(sx, sy - epsilon)) / (2 * epsilon);
      return { x: dNdy * options.amplitude, y: -dNdx * options.amplitude };
    },
  });
}

export function applyAttractorDisplacement(
  buffer: RgbaBuffer,
  options: AttractorDisplacementOptions,
): RgbaBuffer {
  return applyDisplacement(buffer, {
    ...options,
    field: (x, y) => attractorOffset(x, y, options.attractors, options.maxDisplacement),
  });
}

export function applyLensDisplacement(
  buffer: RgbaBuffer,
  options: LensDisplacementOptions,
): RgbaBuffer {
  if (!Number.isFinite(options.radius) || options.radius <= 0) {
    throw new Error('lens radius must be a positive finite number');
  }
  return applyDisplacement(buffer, {
    ...options,
    field: (x, y) => lensOffset(x, y, options),
  });
}

export function applyWaveDisplacement(
  buffer: RgbaBuffer,
  options: WaveDisplacementOptions,
): RgbaBuffer {
  if (!Number.isFinite(options.wavelength) || options.wavelength <= 0) {
    throw new Error('wave wavelength must be a positive finite number');
  }
  const angle = options.angle ?? 0;
  const phase = options.phase ?? 0;
  const frequency = (Math.PI * 2) / options.wavelength;
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  const perpX = -Math.sin(angle);
  const perpY = Math.cos(angle);
  return applyDisplacement(buffer, {
    ...options,
    field: (x, y) => {
      const projected = x * dirX + y * dirY;
      const amount = options.amplitude * Math.sin(projected * frequency + phase);
      return { x: perpX * amount, y: perpY * amount };
    },
  });
}

export function applyScanPassDisplacement(
  buffer: RgbaBuffer,
  options: ScanPassDisplacementOptions,
): RgbaBuffer {
  assertRgbaBuffer(buffer);
  const { direction, amount, every: everyOption, ...sampleOptions } = options;
  const every = Math.max(1, Math.floor(everyOption ?? 1));
  const field = (x: number, y: number): Vec2 => {
    const line = direction === 'x' ? y : x;
    if (line % every !== 0) return { x: 0, y: 0 };
    const offset = typeof amount === 'function' ? amount(line) : amount;
    return direction === 'x' ? { x: offset, y: 0 } : { x: 0, y: offset };
  };
  return applyDisplacement(buffer, { ...sampleOptions, interpolation: 'nearest', field });
}

function sampleField(field: ApplyDisplacementOptions['field'], x: number, y: number): Vec2 {
  return typeof field === 'function' ? field(x, y) : field.sample(x, y);
}

function attractorOffset(
  x: number,
  y: number,
  attractors: readonly RasterAttractor[],
  maxDisplacement: number | undefined,
): Vec2 {
  let totalX = 0;
  let totalY = 0;
  for (const attractor of attractors) {
    const dx = attractor.x - x;
    const dy = attractor.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-9) continue;
    const radius = attractor.radius ?? Infinity;
    const weight = falloffWeight(dist, radius, attractor.falloff ?? 'linear');
    totalX += (dx / dist) * attractor.strength * weight;
    totalY += (dy / dist) * attractor.strength * weight;
  }
  const magnitude = Math.hypot(totalX, totalY);
  if (maxDisplacement !== undefined && magnitude > maxDisplacement && magnitude > 0) {
    const scale = maxDisplacement / magnitude;
    totalX *= scale;
    totalY *= scale;
  }
  return { x: totalX, y: totalY };
}

function falloffWeight(
  dist: number,
  radius: number,
  falloff: NonNullable<RasterAttractor['falloff']>,
): number {
  const t = radius === Infinity ? 0 : dist / radius;
  switch (falloff) {
    case 'smoothstep': {
      const s = Math.max(0, Math.min(1, 1 - t));
      return s * s * (3 - 2 * s);
    }
    case 'inverse':
      return radius / Math.max(1, dist);
    case 'inverseSquare':
      return (radius * radius) / Math.max(1, dist * dist);
    case 'linear':
      return Math.max(0, 1 - t);
  }
}

function lensOffset(x: number, y: number, options: LensDisplacementOptions): Vec2 {
  const dx = x - options.center.x;
  const dy = y - options.center.y;
  const dist = Math.hypot(dx, dy);
  if (dist >= options.radius || dist < 1e-9) return { x: 0, y: 0 };
  const t = dist / options.radius;
  const kind = options.kind ?? 'barrel';
  if (kind === 'twirl') {
    const angle = options.strength * (1 - t);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const sx = options.center.x + dx * cos - dy * sin;
    const sy = options.center.y + dx * sin + dy * cos;
    return { x: sx - x, y: sy - y };
  }
  const scale = lensScale(t, options.strength, kind);
  const sx = options.center.x + dx * scale;
  const sy = options.center.y + dy * scale;
  return { x: sx - x, y: sy - y };
}

function lensScale(
  t: number,
  strength: number,
  kind: NonNullable<LensDisplacementOptions['kind']>,
): number {
  switch (kind) {
    case 'pinch':
      return Math.pow(t, 1 + strength) / Math.max(t, 1e-9);
    case 'bulge':
      return Math.pow(t, 1 / Math.max(1e-9, 1 + strength)) / Math.max(t, 1e-9);
    case 'barrel':
      return 1 + strength * t * t;
    case 'twirl':
      return 1;
  }
}

export function displacedClone(buffer: RgbaBuffer, options: RasterSampleOptions = {}): RgbaBuffer {
  void options;
  return cloneRgbaBuffer(buffer);
}
