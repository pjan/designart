import { assertPositiveInteger } from './utils.ts';
import type { ConstraintBuffer, ConstraintSolveOptions, ParticleBuffer } from './types.ts';

export function createConstraintBuffer(capacity: number): ConstraintBuffer {
  assertPositiveInteger(capacity, 'capacity');
  return {
    capacity,
    count: 0,
    indexA: new Uint32Array(capacity),
    indexB: new Uint32Array(capacity),
    restLength: new Float32Array(capacity),
    stiffness: new Float32Array(capacity),
  };
}

export function addConstraint(
  buffer: ConstraintBuffer,
  indexA: number,
  indexB: number,
  restLength: number,
  stiffness = 1,
): number {
  if (buffer.count >= buffer.capacity) return -1;
  const index = buffer.count++;
  buffer.indexA[index] = indexA;
  buffer.indexB[index] = indexB;
  buffer.restLength[index] = restLength;
  buffer.stiffness[index] = stiffness;
  return index;
}

export function clearConstraints(buffer: ConstraintBuffer): void {
  buffer.count = 0;
}

export function solveConstraints(
  constraints: ConstraintBuffer,
  particles: ParticleBuffer,
  options: ConstraintSolveOptions,
): void {
  const damping = options.damping ?? 1;
  for (let iteration = 0; iteration < options.iterations; iteration++) {
    for (let index = 0; index < constraints.count; index++) {
      const a = constraints.indexA[index] ?? 0;
      const b = constraints.indexB[index] ?? 0;
      if (particles.active[a] !== 1 || particles.active[b] !== 1) continue;
      const dx = (particles.x[b] ?? 0) - (particles.x[a] ?? 0);
      const dy = (particles.y[b] ?? 0) - (particles.y[a] ?? 0);
      const dist = Math.hypot(dx, dy);
      if (dist <= 1e-9) continue;
      const massA = particles.mass[a] ?? 1;
      const massB = particles.mass[b] ?? 1;
      const totalMass = massA + massB;
      const moveA = totalMass === 0 ? 0.5 : massB / totalMass;
      const moveB = totalMass === 0 ? 0.5 : massA / totalMass;
      const correction = ((dist - (constraints.restLength[index] ?? 0)) / dist) * (constraints.stiffness[index] ?? 1) * damping;
      particles.x[a] = (particles.x[a] ?? 0) + dx * correction * moveA;
      particles.y[a] = (particles.y[a] ?? 0) + dy * correction * moveA;
      particles.x[b] = (particles.x[b] ?? 0) - dx * correction * moveB;
      particles.y[b] = (particles.y[b] ?? 0) - dy * correction * moveB;
    }
  }
}
