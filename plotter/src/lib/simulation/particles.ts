import { applyBoundaryPolicy } from './boundaries.ts';
import { recordParticleTrails, createParticleTrailBuffer } from './trails.ts';
import { activeCount, assertPositiveInteger, limitPair } from './utils.ts';
import type {
  ParticleBuffer,
  ParticleIntegrationOptions,
  ParticleStepOptions,
  ParticleStepResult,
  ParticleSystem,
  ParticleSystemOptions,
  SimulationRuntime,
} from './types.ts';

export { addParticle } from './particle-buffer.ts';

export function createParticleBuffer(capacity: number): ParticleBuffer {
  assertPositiveInteger(capacity, 'capacity');
  const buffer: ParticleBuffer = {
    capacity,
    count: 0,
    x: new Float32Array(capacity),
    y: new Float32Array(capacity),
    previousX: new Float32Array(capacity),
    previousY: new Float32Array(capacity),
    vx: new Float32Array(capacity),
    vy: new Float32Array(capacity),
    ax: new Float32Array(capacity),
    ay: new Float32Array(capacity),
    mass: new Float32Array(capacity),
    age: new Float32Array(capacity),
    life: new Float32Array(capacity),
    radius: new Float32Array(capacity),
    species: new Uint16Array(capacity),
    colorIndex: new Uint8Array(capacity),
    alpha: new Float32Array(capacity),
    angle: new Float32Array(capacity),
    active: new Uint8Array(capacity),
    flags: new Uint32Array(capacity),
  };
  buffer.mass.fill(1);
  buffer.radius.fill(1);
  buffer.alpha.fill(1);
  return buffer;
}

export function cloneParticleBuffer(buffer: ParticleBuffer): ParticleBuffer {
  return {
    capacity: buffer.capacity,
    count: buffer.count,
    x: new Float32Array(buffer.x),
    y: new Float32Array(buffer.y),
    previousX: new Float32Array(buffer.previousX),
    previousY: new Float32Array(buffer.previousY),
    vx: new Float32Array(buffer.vx),
    vy: new Float32Array(buffer.vy),
    ax: new Float32Array(buffer.ax),
    ay: new Float32Array(buffer.ay),
    mass: new Float32Array(buffer.mass),
    age: new Float32Array(buffer.age),
    life: new Float32Array(buffer.life),
    radius: new Float32Array(buffer.radius),
    species: new Uint16Array(buffer.species),
    colorIndex: new Uint8Array(buffer.colorIndex),
    alpha: new Float32Array(buffer.alpha),
    angle: new Float32Array(buffer.angle),
    active: new Uint8Array(buffer.active),
    flags: new Uint32Array(buffer.flags),
  };
}

export function clearParticleBuffer(buffer: ParticleBuffer): void {
  buffer.count = 0;
  buffer.active.fill(0);
}

export function removeInactiveParticles(buffer: ParticleBuffer): number {
  let write = 0;
  let removed = 0;
  for (let read = 0; read < buffer.count; read++) {
    if (buffer.active[read] !== 1) {
      removed++;
      continue;
    }
    if (write !== read) copyParticle(buffer, read, write);
    write++;
  }
  for (let index = write; index < buffer.count; index++) buffer.active[index] = 0;
  buffer.count = write;
  return removed;
}

function copyParticle(buffer: ParticleBuffer, from: number, to: number): void {
  buffer.x[to] = buffer.x[from] ?? 0;
  buffer.y[to] = buffer.y[from] ?? 0;
  buffer.previousX[to] = buffer.previousX[from] ?? 0;
  buffer.previousY[to] = buffer.previousY[from] ?? 0;
  buffer.vx[to] = buffer.vx[from] ?? 0;
  buffer.vy[to] = buffer.vy[from] ?? 0;
  buffer.ax[to] = buffer.ax[from] ?? 0;
  buffer.ay[to] = buffer.ay[from] ?? 0;
  buffer.mass[to] = buffer.mass[from] ?? 1;
  buffer.age[to] = buffer.age[from] ?? 0;
  buffer.life[to] = buffer.life[from] ?? 0;
  buffer.radius[to] = buffer.radius[from] ?? 1;
  buffer.species[to] = buffer.species[from] ?? 0;
  buffer.colorIndex[to] = buffer.colorIndex[from] ?? 0;
  buffer.alpha[to] = buffer.alpha[from] ?? 1;
  buffer.angle[to] = buffer.angle[from] ?? 0;
  buffer.active[to] = buffer.active[from] ?? 0;
  buffer.flags[to] = buffer.flags[from] ?? 0;
}

export function clearParticleAccelerations(buffer: ParticleBuffer): void {
  buffer.ax.fill(0, 0, buffer.count);
  buffer.ay.fill(0, 0, buffer.count);
}

export function ageParticles(buffer: ParticleBuffer, dt: number): void {
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    buffer.age[index] = (buffer.age[index] ?? 0) + dt;
    const life = buffer.life[index] ?? 0;
    if (life > 0 && (buffer.age[index] ?? 0) >= life) buffer.active[index] = 0;
  }
}

export function integrateParticles(buffer: ParticleBuffer, options: ParticleIntegrationOptions): void {
  const dt = options.dt;
  const damping = options.damping ?? 1;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    const ax = buffer.ax[index] ?? 0;
    const ay = buffer.ay[index] ?? 0;
    const force = options.maxForce === undefined ? { x: ax, y: ay } : limitPair(ax, ay, options.maxForce);
    const x = buffer.x[index] ?? 0;
    const y = buffer.y[index] ?? 0;
    const vx = buffer.vx[index] ?? 0;
    const vy = buffer.vy[index] ?? 0;
    if (options.method === 'explicitEuler') {
      buffer.x[index] = x + vx * dt;
      buffer.y[index] = y + vy * dt;
      buffer.vx[index] = vx + force.x * dt;
      buffer.vy[index] = vy + force.y * dt;
      buffer.previousX[index] = x;
      buffer.previousY[index] = y;
    } else if (options.method === 'verlet') {
      const previousX = buffer.previousX[index] ?? x;
      const previousY = buffer.previousY[index] ?? y;
      const nextX = x + (x - previousX) * damping + force.x * dt * dt;
      const nextY = y + (y - previousY) * damping + force.y * dt * dt;
      buffer.x[index] = nextX;
      buffer.y[index] = nextY;
      buffer.previousX[index] = x;
      buffer.previousY[index] = y;
      buffer.vx[index] = (nextX - x) / dt;
      buffer.vy[index] = (nextY - y) / dt;
    } else {
      let nextVx = vx + force.x * dt;
      let nextVy = vy + force.y * dt;
      if (options.maxSpeed !== undefined) {
        const limited = limitPair(nextVx, nextVy, options.maxSpeed);
        nextVx = limited.x;
        nextVy = limited.y;
      }
      buffer.vx[index] = nextVx;
      buffer.vy[index] = nextVy;
      buffer.x[index] = x + nextVx * dt;
      buffer.y[index] = y + nextVy * dt;
      buffer.previousX[index] = x;
      buffer.previousY[index] = y;
    }
    if ((buffer.vx[index] ?? 0) !== 0 || (buffer.vy[index] ?? 0) !== 0) {
      buffer.angle[index] = Math.atan2(buffer.vy[index] ?? 0, buffer.vx[index] ?? 0);
    }
  }
}

export function createParticleSystem(options: ParticleSystemOptions): ParticleSystem {
  const particles = createParticleBuffer(options.capacity);
  return {
    particles,
    bounds: options.bounds,
    trails: options.trails ? createParticleTrailBuffer(options.capacity, options.trails.historyLength) : undefined,
    time: 0,
    stepCount: 0,
  };
}

export function stepParticleSystem(
  system: ParticleSystem,
  options: ParticleStepOptions,
  runtime?: SimulationRuntime,
): ParticleStepResult {
  let emitted = 0;
  for (const entry of options.emitters ?? []) {
    if (!runtime) throw new Error('emitters require runtime');
    emitted += entry.emitter.emit(system.particles, entry.count, runtime);
  }
  if (options.clearAcceleration !== false) clearParticleAccelerations(system.particles);
  for (const force of options.forces ?? []) force.apply(system, options.dt, runtime);
  integrateParticles(system.particles, options);
  const beforeAge = activeCount(system.particles);
  ageParticles(system.particles, options.dt);
  const boundary = options.boundary ? applyBoundaryPolicy(system.particles, options.boundary, runtime) : undefined;
  if (system.trails) recordParticleTrails(system.trails, system.particles);
  if (options.compactInactive && !system.trails) removeInactiveParticles(system.particles);
  system.time += options.dt;
  system.stepCount++;
  const alive = activeCount(system.particles);
  return {
    alive,
    emitted,
    killed: (beforeAge - alive) + (boundary?.killed ?? 0),
    reflected: boundary?.reflected ?? 0,
    wrapped: boundary?.wrapped ?? 0,
    softened: boundary?.softened ?? 0,
  };
}
