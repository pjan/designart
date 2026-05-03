import { createConstraintBuffer, addConstraint, solveConstraints } from './constraints.ts';
import { addParticle, createParticleBuffer } from './particles.ts';
import { createParticleSpatialIndex } from './spatial-index.ts';
import { distanceSq } from './utils.ts';
import type { DifferentialGrowthOptions, DifferentialGrowthStepOptions, DifferentialGrowthStepResult, DifferentialGrowthSystem, DifferentialGrowthTopology, Segment, SimulationRuntime, Vec2 } from './types.ts';

function createTopology(capacity: number): DifferentialGrowthTopology {
  const next = new Int32Array(capacity);
  const previous = new Int32Array(capacity);
  next.fill(-1);
  previous.fill(-1);
  return { capacity, next, previous, head: -1, tail: -1 };
}

export function createDifferentialGrowthSystem(
  options: DifferentialGrowthOptions,
  _runtime: SimulationRuntime,
): DifferentialGrowthSystem {
  const particles = createParticleBuffer(options.nodeCapacity);
  const constraints = createConstraintBuffer(options.nodeCapacity * 2);
  const topology = createTopology(options.nodeCapacity);
  let previous = -1;
  for (const point of options.points) {
    const index = addParticle(particles, { x: point.x, y: point.y, mass: 1 });
    if (index < 0) break;
    if (topology.head < 0) topology.head = index;
    if (previous >= 0) {
      topology.next[previous] = index;
      topology.previous[index] = previous;
      addConstraint(constraints, previous, index, Math.hypot((particles.x[index] ?? 0) - (particles.x[previous] ?? 0), (particles.y[index] ?? 0) - (particles.y[previous] ?? 0)), 1);
    }
    previous = index;
    topology.tail = index;
  }
  if (options.closed && topology.head >= 0 && topology.tail >= 0) {
    topology.next[topology.tail] = topology.head;
    topology.previous[topology.head] = topology.tail;
    addConstraint(constraints, topology.tail, topology.head, Math.hypot((particles.x[topology.head] ?? 0) - (particles.x[topology.tail] ?? 0), (particles.y[topology.head] ?? 0) - (particles.y[topology.tail] ?? 0)), 1);
  }
  const bounds = options.bounds ?? { x: -1000, y: -1000, width: 2000, height: 2000 };
  return {
    particles,
    constraints,
    topology,
    spatialIndex: createParticleSpatialIndex(bounds, options.repulsionRadius, options.nodeCapacity),
    closed: options.closed ?? false,
    repulsionRadius: options.repulsionRadius,
    repulsionStrength: options.repulsionStrength,
    maxEdgeLength: options.maxEdgeLength,
    minEdgeLength: options.minEdgeLength ?? 0,
    constraintIterations: options.constraintIterations ?? 4,
    time: 0,
    stepCount: 0,
  };
}

function orderedIndices(system: DifferentialGrowthSystem): number[] {
  const out: number[] = [];
  let current = system.topology.head;
  const guard = system.particles.capacity + 1;
  for (let i = 0; current >= 0 && i < guard; i++) {
    out.push(current);
    current = system.topology.next[current] ?? -1;
    if (system.closed && current === system.topology.head) break;
  }
  return out;
}

export function stepDifferentialGrowth(
  system: DifferentialGrowthSystem,
  options: DifferentialGrowthStepOptions,
): DifferentialGrowthStepResult {
  let subdivided = 0;
  const indices = orderedIndices(system);
  for (let aIndex = 0; aIndex < indices.length; aIndex++) {
    const a = indices[aIndex] ?? 0;
    for (let bIndex = aIndex + 2; bIndex < indices.length; bIndex++) {
      const b = indices[bIndex] ?? 0;
      if (system.closed && aIndex === 0 && bIndex === indices.length - 1) continue;
      const d2 = distanceSq(system.particles.x[a] ?? 0, system.particles.y[a] ?? 0, system.particles.x[b] ?? 0, system.particles.y[b] ?? 0);
      const r2 = system.repulsionRadius * system.repulsionRadius;
      if (d2 <= 1e-9 || d2 > r2) continue;
      const d = Math.sqrt(d2);
      const force = (1 - d / system.repulsionRadius) * system.repulsionStrength * options.dt;
      const dx = ((system.particles.x[a] ?? 0) - (system.particles.x[b] ?? 0)) / d * force;
      const dy = ((system.particles.y[a] ?? 0) - (system.particles.y[b] ?? 0)) / d * force;
      system.particles.x[a] = (system.particles.x[a] ?? 0) + dx;
      system.particles.y[a] = (system.particles.y[a] ?? 0) + dy;
      system.particles.x[b] = (system.particles.x[b] ?? 0) - dx;
      system.particles.y[b] = (system.particles.y[b] ?? 0) - dy;
    }
  }
  solveConstraints(system.constraints, system.particles, { iterations: system.constraintIterations });
  if (options.subdivide) {
    for (const a of [...orderedIndices(system)]) {
      const b = system.topology.next[a] ?? -1;
      if (b < 0 || (!system.closed && a === system.topology.tail)) continue;
      const dist = Math.hypot((system.particles.x[b] ?? 0) - (system.particles.x[a] ?? 0), (system.particles.y[b] ?? 0) - (system.particles.y[a] ?? 0));
      if (dist <= system.maxEdgeLength || dist <= system.minEdgeLength) continue;
      const m = addParticle(system.particles, { x: ((system.particles.x[a] ?? 0) + (system.particles.x[b] ?? 0)) * 0.5, y: ((system.particles.y[a] ?? 0) + (system.particles.y[b] ?? 0)) * 0.5 });
      if (m < 0) continue;
      system.topology.next[a] = m;
      system.topology.previous[m] = a;
      system.topology.next[m] = b;
      system.topology.previous[b] = m;
      addConstraint(system.constraints, a, m, dist * 0.5, 1);
      addConstraint(system.constraints, m, b, dist * 0.5, 1);
      subdivided++;
    }
  }
  system.time += options.dt;
  system.stepCount++;
  return { nodeCount: system.particles.count, subdivided, constraintIterations: system.constraintIterations };
}

export function differentialGrowthPolyline(system: DifferentialGrowthSystem): readonly Vec2[] {
  return orderedIndices(system).map((index) => ({ x: system.particles.x[index] ?? 0, y: system.particles.y[index] ?? 0 }));
}

export function differentialGrowthSegments(system: DifferentialGrowthSystem): readonly Segment[] {
  const points = differentialGrowthPolyline(system);
  const segments: Segment[] = [];
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    if (a && b) segments.push({ a, b });
  }
  if (system.closed && points.length > 2) {
    const a = points[points.length - 1];
    const b = points[0];
    if (a && b) segments.push({ a, b });
  }
  return segments;
}
