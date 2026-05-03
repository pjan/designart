import { assertPositiveInteger, clamp } from './utils.ts';
import type { ParticleBuffer, ParticleSpatialIndex, SimulationBounds } from './types.ts';

export function createParticleSpatialIndex(bounds: SimulationBounds, cellSize: number, capacity: number): ParticleSpatialIndex {
  assertPositiveInteger(Math.ceil(cellSize), 'cellSize');
  const columns = Math.max(1, Math.ceil(bounds.width / cellSize));
  const rows = Math.max(1, Math.ceil(bounds.height / cellSize));
  const head = new Int32Array(columns * rows);
  head.fill(-1);
  const next = new Int32Array(capacity);
  next.fill(-1);
  return { bounds, cellSize, head, next, columns, rows };
}

export function clearParticleSpatialIndex(index: ParticleSpatialIndex): void {
  index.head.fill(-1);
  index.next.fill(-1);
}

function cellCoord(value: number, origin: number, cellSize: number, max: number): number {
  return clamp(Math.floor((value - origin) / cellSize), 0, max - 1);
}

export function rebuildParticleSpatialIndex(index: ParticleSpatialIndex, particles: ParticleBuffer): void {
  clearParticleSpatialIndex(index);
  for (let particle = 0; particle < particles.count; particle++) {
    if (particles.active[particle] !== 1) continue;
    const cx = cellCoord(particles.x[particle] ?? 0, index.bounds.x, index.cellSize, index.columns);
    const cy = cellCoord(particles.y[particle] ?? 0, index.bounds.y, index.cellSize, index.rows);
    const cell = cy * index.columns + cx;
    index.next[particle] = index.head[cell] ?? -1;
    index.head[cell] = particle;
  }
}

export function queryParticleNeighbors(
  index: ParticleSpatialIndex,
  particles: ParticleBuffer,
  x: number,
  y: number,
  radius: number,
  out: number[],
): void {
  out.length = 0;
  const radiusSq = radius * radius;
  const minX = cellCoord(x - radius, index.bounds.x, index.cellSize, index.columns);
  const maxX = cellCoord(x + radius, index.bounds.x, index.cellSize, index.columns);
  const minY = cellCoord(y - radius, index.bounds.y, index.cellSize, index.rows);
  const maxY = cellCoord(y + radius, index.bounds.y, index.cellSize, index.rows);
  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      let particle = index.head[cy * index.columns + cx] ?? -1;
      while (particle >= 0) {
        const dx = (particles.x[particle] ?? 0) - x;
        const dy = (particles.y[particle] ?? 0) - y;
        if (dx * dx + dy * dy <= radiusSq) out.push(particle);
        particle = index.next[particle] ?? -1;
      }
    }
  }
}
