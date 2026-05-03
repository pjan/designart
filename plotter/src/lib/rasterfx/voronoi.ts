import { assertRgbaBuffer, clampByte, cloneRgbaBuffer, pixelIndex, writeRgba01 } from './buffer.ts';
import type { RgbaBuffer, VoronoiRasterOptions } from './types.ts';

export function applyVoronoiFilter(buffer: RgbaBuffer, options: VoronoiRasterOptions): RgbaBuffer {
  assertRgbaBuffer(buffer);
  if (options.sites.length === 0) throw new Error('applyVoronoiFilter requires at least one site');
  const assignments = new Int32Array(buffer.width * buffer.height);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      assignments[y * buffer.width + x] = nearestSite(options, x, y);
    }
  }
  const out = renderCells(buffer, assignments, options);
  if ((options.edgeWidth ?? 0) > 0) drawEdges(out, assignments, options);
  return out;
}

function renderCells(buffer: RgbaBuffer, assignments: Int32Array, options: VoronoiRasterOptions): RgbaBuffer {
  const mode = options.mode ?? 'averageCellColor';
  if (mode === 'averageCellColor') return averageCells(buffer, assignments, options.sites.length);
  const out = cloneRgbaBuffer(buffer);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const siteIndex = assignments[y * buffer.width + x] ?? 0;
      const i = pixelIndex(out, x, y);
      if (mode === 'cellId') {
        out.data[i] = (siteIndex * 73) % 256;
        out.data[i + 1] = (siteIndex * 151) % 256;
        out.data[i + 2] = (siteIndex * 211) % 256;
        out.data[i + 3] = 255;
      } else {
        const color = options.sites[siteIndex]?.color;
        if (color) writeRgba01(out.data, i, color);
      }
    }
  }
  return out;
}

function averageCells(buffer: RgbaBuffer, assignments: Int32Array, siteCount: number): RgbaBuffer {
  const sums = new Float64Array(siteCount * 4);
  const counts = new Uint32Array(siteCount);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const site = assignments[y * buffer.width + x] ?? 0;
      const i = pixelIndex(buffer, x, y);
      const si = site * 4;
      sums[si] = (sums[si] ?? 0) + (buffer.data[i] ?? 0);
      sums[si + 1] = (sums[si + 1] ?? 0) + (buffer.data[i + 1] ?? 0);
      sums[si + 2] = (sums[si + 2] ?? 0) + (buffer.data[i + 2] ?? 0);
      sums[si + 3] = (sums[si + 3] ?? 0) + (buffer.data[i + 3] ?? 0);
      counts[site] = (counts[site] ?? 0) + 1;
    }
  }
  const out = cloneRgbaBuffer(buffer);
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      const site = assignments[y * buffer.width + x] ?? 0;
      const count = Math.max(1, counts[site] ?? 0);
      const si = site * 4;
      const i = pixelIndex(out, x, y);
      out.data[i] = clampByte((sums[si] ?? 0) / count);
      out.data[i + 1] = clampByte((sums[si + 1] ?? 0) / count);
      out.data[i + 2] = clampByte((sums[si + 2] ?? 0) / count);
      out.data[i + 3] = clampByte((sums[si + 3] ?? 0) / count);
    }
  }
  return out;
}

function drawEdges(out: RgbaBuffer, assignments: Int32Array, options: VoronoiRasterOptions): void {
  const edgeColor = options.edgeColor ?? [0, 0, 0, 1];
  const edgeWidth = Math.max(1, Math.floor(options.edgeWidth ?? 1));
  const copy = new Uint8ClampedArray(out.data);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const current = assignments[y * out.width + x];
      let edge = false;
      for (let oy = -edgeWidth; oy <= edgeWidth && !edge; oy++) {
        for (let ox = -edgeWidth; ox <= edgeWidth; ox++) {
          const sx = x + ox;
          const sy = y + oy;
          if (sx < 0 || sx >= out.width || sy < 0 || sy >= out.height) continue;
          if (assignments[sy * out.width + sx] !== current) {
            edge = true;
            break;
          }
        }
      }
      if (edge) writeRgba01(copy, pixelIndex(out, x, y), edgeColor);
    }
  }
  out.data.set(copy);
}

function nearestSite(options: VoronoiRasterOptions, x: number, y: number): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let index = 0; index < options.sites.length; index++) {
    const site = options.sites[index];
    if (!site) continue;
    const dx = site.x - x;
    const dy = site.y - y;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  return best;
}
