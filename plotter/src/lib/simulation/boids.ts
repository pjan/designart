import { addParticle, createParticleBuffer, integrateParticles } from './particles.ts';
import { applyBoundaryPolicy } from './boundaries.ts';
import { createParticleTrailBuffer, particleTrailPolylines, recordParticleTrails } from './trails.ts';
import { createParticleSpatialIndex, queryParticleNeighbors, rebuildParticleSpatialIndex } from './spatial-index.ts';
import { activeCount, limitPair, rangeValue } from './utils.ts';
import type { BoidRules, BoidStepOptions, BoidStepResult, BoidSystem, BoidSystemOptions, ParticleTrailPolyline, SimulationRuntime, Vec2 } from './types.ts';

export function createBoidSystem(options: BoidSystemOptions, runtime: SimulationRuntime): BoidSystem {
  const particles = createParticleBuffer(options.count);
  for (let index = 0; index < options.count; index++) {
    const angle = runtime.rng.float(0, Math.PI * 2);
    const speed = rangeValue(options.initialSpeed, 1, runtime);
    addParticle(particles, {
      x: runtime.rng.float(options.bounds.x, options.bounds.x + options.bounds.width),
      y: runtime.rng.float(options.bounds.y, options.bounds.y + options.bounds.height),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: options.radius ?? 1,
      species: options.speciesCount ? index % options.speciesCount : 0,
    });
  }
  return {
    particles,
    trails: options.trailLength ? createParticleTrailBuffer(options.count, options.trailLength) : undefined,
    spatialIndex: createParticleSpatialIndex(options.bounds, Math.max(1, options.radius ?? 8), options.count),
    time: 0,
    stepCount: 0,
  };
}

export function stepBoidSystem(system: BoidSystem, rules: BoidRules, options: BoidStepOptions): BoidStepResult {
  rebuildParticleSpatialIndex(system.spatialIndex, system.particles);
  const scratch: number[] = [];
  let neighborChecks = 0;
  let neighborTotal = 0;
  for (let index = 0; index < system.particles.count; index++) {
    if (system.particles.active[index] !== 1) continue;
    queryParticleNeighbors(system.spatialIndex, system.particles, system.particles.x[index] ?? 0, system.particles.y[index] ?? 0, rules.perceptionRadius, scratch);
    let sepX = 0; let sepY = 0; let aliX = 0; let aliY = 0; let cohX = 0; let cohY = 0; let count = 0;
    for (const other of scratch) {
      if (other === index || system.particles.active[other] !== 1) continue;
      if (options.matchSpecies !== false && system.particles.species[other] !== system.particles.species[index]) continue;
      const dx = (system.particles.x[index] ?? 0) - (system.particles.x[other] ?? 0);
      const dy = (system.particles.y[index] ?? 0) - (system.particles.y[other] ?? 0);
      const d = Math.hypot(dx, dy);
      if (d <= 1e-9) continue;
      if (d <= rules.separationRadius) {
        sepX += dx / d;
        sepY += dy / d;
      }
      aliX += system.particles.vx[other] ?? 0;
      aliY += system.particles.vy[other] ?? 0;
      cohX += system.particles.x[other] ?? 0;
      cohY += system.particles.y[other] ?? 0;
      count++;
    }
    neighborChecks += scratch.length;
    neighborTotal += count;
    if (count > 0) {
      aliX = aliX / count - (system.particles.vx[index] ?? 0);
      aliY = aliY / count - (system.particles.vy[index] ?? 0);
      cohX = cohX / count - (system.particles.x[index] ?? 0);
      cohY = cohY / count - (system.particles.y[index] ?? 0);
    }
    let ax = sepX * rules.separationWeight + aliX * rules.alignmentWeight + cohX * rules.cohesionWeight;
    let ay = sepY * rules.separationWeight + aliY * rules.alignmentWeight + cohY * rules.cohesionWeight;
    if (options.target && rules.targetWeight) {
      ax += (options.target.x - (system.particles.x[index] ?? 0)) * rules.targetWeight;
      ay += (options.target.y - (system.particles.y[index] ?? 0)) * rules.targetWeight;
    }
    const limited = limitPair(ax, ay, rules.maxForce);
    system.particles.ax[index] = limited.x;
    system.particles.ay[index] = limited.y;
  }
  integrateParticles(system.particles, { dt: options.dt, maxSpeed: rules.maxSpeed });
  if (options.boundary) applyBoundaryPolicy(system.particles, options.boundary);
  if (system.trails) recordParticleTrails(system.trails, system.particles);
  system.time += options.dt;
  system.stepCount++;
  const alive = activeCount(system.particles);
  return { alive, neighborChecks, averageNeighborCount: alive === 0 ? 0 : neighborTotal / alive };
}

export function boidCenterOfMass(system: BoidSystem): Vec2 {
  let x = 0; let y = 0; let count = 0;
  for (let index = 0; index < system.particles.count; index++) {
    if (system.particles.active[index] !== 1) continue;
    x += system.particles.x[index] ?? 0;
    y += system.particles.y[index] ?? 0;
    count++;
  }
  return count === 0 ? { x: 0, y: 0 } : { x: x / count, y: y / count };
}

export function boidAverageVelocity(system: BoidSystem): Vec2 {
  let x = 0; let y = 0; let count = 0;
  for (let index = 0; index < system.particles.count; index++) {
    if (system.particles.active[index] !== 1) continue;
    x += system.particles.vx[index] ?? 0;
    y += system.particles.vy[index] ?? 0;
    count++;
  }
  return count === 0 ? { x: 0, y: 0 } : { x: x / count, y: y / count };
}

export function boidTrails(system: BoidSystem): readonly ParticleTrailPolyline[] {
  return system.trails ? particleTrailPolylines(system.trails, system.particles, { minPoints: 2 }) : [];
}
