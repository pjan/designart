import { applyBoundaryPolicy } from './boundaries.ts';
import { addParticle, createParticleBuffer, integrateParticles } from './particles.ts';
import { createParticleTrailBuffer, recordParticleTrails } from './trails.ts';
import { createParticleSpatialIndex, queryParticleNeighbors, rebuildParticleSpatialIndex } from './spatial-index.ts';
import { activeCount, limitPair, rangeValue } from './utils.ts';
import type {
  ParticleLifeRules,
  ParticleLifeStepOptions,
  ParticleLifeStepResult,
  ParticleLifeSystem,
  ParticleLifeSystemOptions,
  RandomParticleLifeRulesOptions,
  SimulationRuntime,
} from './types.ts';

export function createParticleLifeSystem(options: ParticleLifeSystemOptions, runtime: SimulationRuntime): ParticleLifeSystem {
  const particles = createParticleBuffer(options.count);
  for (let index = 0; index < options.count; index++) {
    const angle = runtime.rng.float(0, Math.PI * 2);
    const speed = rangeValue(options.initialSpeed, 0, runtime);
    addParticle(particles, {
      x: runtime.rng.float(options.bounds.x, options.bounds.x + options.bounds.width),
      y: runtime.rng.float(options.bounds.y, options.bounds.y + options.bounds.height),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      species: index % options.speciesCount,
    });
  }
  return {
    particles,
    spatialIndex: createParticleSpatialIndex(options.bounds, Math.max(4, Math.min(options.bounds.width, options.bounds.height) / 16), options.count),
    trails: options.trailLength ? createParticleTrailBuffer(options.count, options.trailLength) : undefined,
    time: 0,
    stepCount: 0,
  };
}

export function randomParticleLifeRules(options: RandomParticleLifeRulesOptions, runtime: SimulationRuntime): ParticleLifeRules {
  const total = options.speciesCount * options.speciesCount;
  const force = new Float32Array(total);
  const radius = new Float32Array(total);
  for (let index = 0; index < total; index++) {
    force[index] = runtime.rng.float(options.forceRange[0], options.forceRange[1]);
    radius[index] = runtime.rng.float(options.radiusRange[0], options.radiusRange[1]);
  }
  return { speciesCount: options.speciesCount, force, radius, friction: options.friction ?? 0.02 };
}

export function stepParticleLife(system: ParticleLifeSystem, rules: ParticleLifeRules, options: ParticleLifeStepOptions): ParticleLifeStepResult {
  rebuildParticleSpatialIndex(system.spatialIndex, system.particles);
  system.particles.ax.fill(0, 0, system.particles.count);
  system.particles.ay.fill(0, 0, system.particles.count);
  const maxRadius = Math.max(...rules.radius);
  const scratch: number[] = [];
  let pairChecks = 0;
  for (let index = 0; index < system.particles.count; index++) {
    if (system.particles.active[index] !== 1) continue;
    queryParticleNeighbors(system.spatialIndex, system.particles, system.particles.x[index] ?? 0, system.particles.y[index] ?? 0, maxRadius, scratch);
    const sourceSpecies = system.particles.species[index] ?? 0;
    for (const other of scratch) {
      if (other === index || system.particles.active[other] !== 1) continue;
      const targetSpecies = system.particles.species[other] ?? 0;
      const ruleIndex = sourceSpecies * rules.speciesCount + targetSpecies;
      const radius = rules.radius[ruleIndex] ?? 0;
      const dx = (system.particles.x[other] ?? 0) - (system.particles.x[index] ?? 0);
      const dy = (system.particles.y[other] ?? 0) - (system.particles.y[index] ?? 0);
      const distance = Math.hypot(dx, dy);
      if (distance <= 1e-9 || distance > radius) continue;
      const strength = (rules.force[ruleIndex] ?? 0) * (1 - distance / radius);
      system.particles.ax[index] = (system.particles.ax[index] ?? 0) + dx / distance * strength;
      system.particles.ay[index] = (system.particles.ay[index] ?? 0) + dy / distance * strength;
      pairChecks++;
    }
  }
  for (let index = 0; index < system.particles.count; index++) {
    system.particles.vx[index] = (system.particles.vx[index] ?? 0) * (1 - rules.friction);
    system.particles.vy[index] = (system.particles.vy[index] ?? 0) * (1 - rules.friction);
    if (rules.maxSpeed !== undefined) {
      const limited = limitPair(system.particles.vx[index] ?? 0, system.particles.vy[index] ?? 0, rules.maxSpeed);
      system.particles.vx[index] = limited.x;
      system.particles.vy[index] = limited.y;
    }
  }
  integrateParticles(system.particles, { dt: options.dt, maxSpeed: rules.maxSpeed });
  if (options.boundary) applyBoundaryPolicy(system.particles, options.boundary);
  if (system.trails) recordParticleTrails(system.trails, system.particles);
  system.time += options.dt;
  system.stepCount++;
  return { alive: activeCount(system.particles), pairChecks };
}
