import { addParticle } from './particle-buffer.ts';
import { activeCount, clamp, isInsideBounds, wrapValue } from './utils.ts';
import type { BoundaryPolicy, BoundaryStepResult, ParticleBuffer, ParticleEmitter, SimulationBounds, SimulationRuntime } from './types.ts';

export function wrapParticleBounds(buffer: ParticleBuffer, bounds: SimulationBounds, padding = 0): number {
  let wrapped = 0;
  const minX = bounds.x - padding;
  const maxX = bounds.x + bounds.width + padding;
  const minY = bounds.y - padding;
  const maxY = bounds.y + bounds.height + padding;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    const x = buffer.x[index] ?? 0;
    const y = buffer.y[index] ?? 0;
    if (x < minX || x > maxX || y < minY || y > maxY) wrapped++;
    buffer.x[index] = wrapValue(x, minX, maxX);
    buffer.y[index] = wrapValue(y, minY, maxY);
  }
  return wrapped;
}

export function reflectParticleBounds(buffer: ParticleBuffer, bounds: SimulationBounds, restitution = 1): number {
  let reflected = 0;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    let hit = false;
    const x = buffer.x[index] ?? 0;
    const y = buffer.y[index] ?? 0;
    if (x < bounds.x || x > bounds.x + bounds.width) {
      buffer.x[index] = clamp(x, bounds.x, bounds.x + bounds.width);
      buffer.vx[index] = -(buffer.vx[index] ?? 0) * restitution;
      hit = true;
    }
    if (y < bounds.y || y > bounds.y + bounds.height) {
      buffer.y[index] = clamp(y, bounds.y, bounds.y + bounds.height);
      buffer.vy[index] = -(buffer.vy[index] ?? 0) * restitution;
      hit = true;
    }
    if (hit) reflected++;
  }
  return reflected;
}

export function clampParticleBounds(buffer: ParticleBuffer, bounds: SimulationBounds): number {
  let clamped = 0;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    const x = buffer.x[index] ?? 0;
    const y = buffer.y[index] ?? 0;
    const nx = clamp(x, bounds.x, bounds.x + bounds.width);
    const ny = clamp(y, bounds.y, bounds.y + bounds.height);
    if (nx !== x || ny !== y) clamped++;
    buffer.x[index] = nx;
    buffer.y[index] = ny;
  }
  return clamped;
}

export function killOutsideBounds(buffer: ParticleBuffer, bounds: SimulationBounds, padding = 0): number {
  let killed = 0;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    if (!isInsideBounds(buffer.x[index] ?? 0, buffer.y[index] ?? 0, bounds, padding)) {
      buffer.active[index] = 0;
      killed++;
    }
  }
  return killed;
}

export function softBoundsForce(buffer: ParticleBuffer, bounds: SimulationBounds, strength: number): number {
  let softened = 0;
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    const x = buffer.x[index] ?? 0;
    const y = buffer.y[index] ?? 0;
    if (isInsideBounds(x, y, bounds)) continue;
    const ox = Math.max(0, bounds.x - x, x - (bounds.x + bounds.width));
    const oy = Math.max(0, bounds.y - y, y - (bounds.y + bounds.height));
    buffer.ax[index] = (buffer.ax[index] ?? 0) + Math.sign(cx - x) * ox * strength;
    buffer.ay[index] = (buffer.ay[index] ?? 0) + Math.sign(cy - y) * oy * strength;
    softened++;
  }
  return softened;
}

export function applyBoundaryPolicy(
  buffer: ParticleBuffer,
  policy: BoundaryPolicy,
  runtime?: SimulationRuntime,
  respawn?: ParticleEmitter,
): BoundaryStepResult {
  const result: BoundaryStepResult = { clamped: 0, wrapped: 0, reflected: 0, killed: 0, respawned: 0, softened: 0 };
  if (policy.mode === 'wrap') result.wrapped = wrapParticleBounds(buffer, policy.bounds, policy.padding);
  else if (policy.mode === 'reflect') result.reflected = reflectParticleBounds(buffer, policy.bounds, policy.restitution);
  else if (policy.mode === 'clamp') result.clamped = clampParticleBounds(buffer, policy.bounds);
  else if (policy.mode === 'kill') result.killed = killOutsideBounds(buffer, policy.bounds, policy.padding);
  else if (policy.mode === 'soft') result.softened = softBoundsForce(buffer, policy.bounds, policy.softStrength ?? 0.01);
  else if (policy.mode === 'respawn') {
    result.killed = killOutsideBounds(buffer, policy.bounds, policy.padding);
    if (respawn && runtime) {
      const before = activeCount(buffer);
      for (let count = 0; count < result.killed; count++) {
        const emitted = respawn.emit(buffer, 1, runtime);
        if (emitted === 0) addParticle(buffer, { x: policy.bounds.x, y: policy.bounds.y });
      }
      result.respawned = Math.max(0, activeCount(buffer) - before);
    }
  }
  return result;
}
