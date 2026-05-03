import type { ParticleBuffer, ParticleTrailBuffer, ParticleTrailPolyline, Segment, TrailExtractionOptions, TrailRecordOptions } from './types.ts';
import { assertPositiveInteger } from './utils.ts';

export function createParticleTrailBuffer(
  particleCapacity: number,
  historyLength: number,
): ParticleTrailBuffer {
  assertPositiveInteger(particleCapacity, 'particleCapacity');
  assertPositiveInteger(historyLength, 'historyLength');
  const total = particleCapacity * historyLength;
  return {
    particleCapacity,
    historyLength,
    x: new Float32Array(total),
    y: new Float32Array(total),
    width: new Float32Array(total),
    alpha: new Float32Array(total),
    age: new Float32Array(total),
    written: new Uint16Array(particleCapacity),
    head: 0,
  };
}

function optionValue(option: number | ((particle: number, buffer: ParticleBuffer) => number) | undefined, particle: number, buffer: ParticleBuffer, fallback: number): number {
  if (option === undefined) return fallback;
  return typeof option === 'number' ? option : option(particle, buffer);
}

export function recordParticleTrails(
  trails: ParticleTrailBuffer,
  particles: ParticleBuffer,
  options: TrailRecordOptions = {},
): void {
  for (let index = 0; index < Math.min(particles.count, trails.particleCapacity); index++) {
    if (particles.active[index] !== 1) continue;
    const slot = index * trails.historyLength + trails.head;
    trails.x[slot] = particles.x[index] ?? 0;
    trails.y[slot] = particles.y[index] ?? 0;
    trails.width[slot] = optionValue(options.width, index, particles, particles.radius[index] ?? 1);
    trails.alpha[slot] = optionValue(options.alpha, index, particles, particles.alpha[index] ?? 1);
    trails.age[slot] = optionValue(options.age, index, particles, particles.age[index] ?? 0);
    trails.written[index] = Math.min(trails.historyLength, (trails.written[index] ?? 0) + 1);
  }
  trails.head = (trails.head + 1) % trails.historyLength;
}

export function particleTrailPolyline(
  trails: ParticleTrailBuffer,
  particleIndex: number,
  options: TrailExtractionOptions = {},
): ParticleTrailPolyline {
  const written = Math.min(trails.written[particleIndex] ?? 0, trails.historyLength);
  const points = [];
  const widths = [];
  const alphas = [];
  const count = options.includeUnwritten ? trails.historyLength : written;
  for (let offset = 0; offset < count; offset++) {
    const history = (trails.head + trails.historyLength - count + offset) % trails.historyLength;
    const slot = particleIndex * trails.historyLength + history;
    if (!options.includeUnwritten && (trails.age[slot] ?? 0) === 0) continue;
    points.push({ x: trails.x[slot] ?? 0, y: trails.y[slot] ?? 0 });
    widths.push(trails.width[slot] ?? 1);
    alphas.push(trails.alpha[slot] ?? 1);
  }
  return { particleIndex, points, widths, alphas };
}

export function particleTrailPolylines(
  trails: ParticleTrailBuffer,
  particles: ParticleBuffer,
  options: TrailExtractionOptions = {},
): readonly ParticleTrailPolyline[] {
  const polylines = [];
  for (let index = 0; index < Math.min(particles.count, trails.particleCapacity); index++) {
    if (!options.includeInactive && particles.active[index] !== 1) continue;
    const polyline = particleTrailPolyline(trails, index, options);
    if (polyline.points.length >= (options.minPoints ?? 1)) polylines.push(polyline);
  }
  return polylines;
}

export function particleTrailSegments(
  trails: ParticleTrailBuffer,
  particles: ParticleBuffer,
  options: TrailExtractionOptions = {},
): readonly Segment[] {
  const segments: Segment[] = [];
  for (const polyline of particleTrailPolylines(trails, particles, { minPoints: 2, ...options })) {
    for (let index = 1; index < polyline.points.length; index++) {
      const a = polyline.points[index - 1];
      const b = polyline.points[index];
      if (!a || !b) continue;
      segments.push({ a, b });
    }
  }
  return segments;
}
