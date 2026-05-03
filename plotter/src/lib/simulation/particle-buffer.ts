import type { ParticleBuffer, ParticleInit } from './types.ts';

function firstFreeSlot(buffer: ParticleBuffer): number {
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] === 0) return index;
  }
  if (buffer.count < buffer.capacity) return buffer.count++;
  return -1;
}

export function addParticle(buffer: ParticleBuffer, init: ParticleInit): number {
  const index = firstFreeSlot(buffer);
  if (index < 0) return -1;
  buffer.x[index] = init.x;
  buffer.y[index] = init.y;
  buffer.previousX[index] = init.x;
  buffer.previousY[index] = init.y;
  buffer.vx[index] = init.vx ?? 0;
  buffer.vy[index] = init.vy ?? 0;
  buffer.ax[index] = init.ax ?? 0;
  buffer.ay[index] = init.ay ?? 0;
  buffer.mass[index] = init.mass ?? 1;
  buffer.age[index] = 0;
  buffer.life[index] = init.life ?? 0;
  buffer.radius[index] = init.radius ?? 1;
  buffer.species[index] = init.species ?? 0;
  buffer.colorIndex[index] = init.colorIndex ?? 0;
  buffer.alpha[index] = init.alpha ?? 1;
  buffer.angle[index] = init.angle ?? Math.atan2(buffer.vy[index] ?? 0, buffer.vx[index] ?? 1);
  buffer.flags[index] = init.flags ?? 0;
  buffer.active[index] = 1;
  return index;
}
