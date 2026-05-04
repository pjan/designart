import {
  octahedronPlanes3,
  orientedBoxPlanes3,
  orientPlanesTowardPoint3,
  plane3 as plane,
  plane3SignedDistance,
  pointInConvexPlanes3,
  regularPrismPlanes3,
  tetrahedronPlanes3,
  type Plane3,
  type Vec3,
  vec3 as vec,
  vec3Add as add,
  vec3Cross as cross,
  vec3Dist as dist,
  vec3Normalize as normalize,
  vec3RotateAroundAxis as rotateAroundAxis,
  vec3SetLength as setMag,
} from '$lib/geometry';
import { clamp } from '$lib/math';
import { createRandomRoot, power, type RandomStream } from '$lib/random';
import { createSimplexNoise3D } from '$lib/scalarfield';
import type { Essence, KeepsakesParams, Shape } from './params.ts';
import { getKeepsakesPalette, type KeepsakesPalette } from './palettes.ts';
import { KEEPSAKES_RANDOM_STREAMS } from './random-streams.ts';
import type { PixelMaskDescriptor } from './masks/index.ts';
import { USDC_MASK } from './masks/usdc.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Layer {
  plane: Plane3;
  size: number;
}

export interface Cell {
  x: number;
  y: number;
  z: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  colorIndex: number;
  strokeBlend: number;
  strokeWeight: number;
}

export interface ResidueMark {
  x: number;
  y: number;
  z: number;
  size: number;
  colorIndex: number;
}

export interface KeepsakesScene {
  width: number;
  height: number;
  border: number;
  cellScale: number;
  palette: KeepsakesPalette;
  cells: Cell[];
  residue: ResidueMark[];
  rotation: {
    x: number;
    y: number;
    z: number;
  };
}

interface GridContext {
  count: number;
  cellSize: number;
  enabled: Uint8Array;
  colorIndex: Int16Array;
}

type SurfaceAxis = 'x' | 'y' | 'z';

interface SurfaceFace {
  cell: Cell;
  center: Vec3;
  normal: Vec3;
  axis: SurfaceAxis;
  colorIndex: number;
}

// ─── Grid ─────────────────────────────────────────────────────────────────────

function unitNoise(
  noise: (x: number, y: number, z: number) => number,
  x: number,
  y: number,
  z: number,
): number {
  return clamp((noise(x, y, z) + 1) * 0.5, 0, 1);
}

function indexOf(count: number, xIndex: number, yIndex: number, zIndex: number): number {
  return zIndex * count * count + yIndex * count + xIndex;
}

function pointAt(grid: GridContext, xIndex: number, yIndex: number, zIndex: number): Vec3 {
  const full = grid.count * grid.cellSize;
  const half = full * 0.5;
  return vec(
    -half + grid.cellSize * xIndex + grid.cellSize * 0.5,
    -half + grid.cellSize * yIndex + grid.cellSize * 0.5,
    -half + grid.cellSize * zIndex + grid.cellSize * 0.5,
  );
}

function forEachVoxel(
  grid: GridContext,
  callback: (index: number, point: Vec3, x: number, y: number, z: number) => void,
): void {
  for (let z = 0; z < grid.count; z += 1) {
    for (let y = 0; y < grid.count; y += 1) {
      for (let x = 0; x < grid.count; x += 1) {
        callback(indexOf(grid.count, x, y, z), pointAt(grid, x, y, z), x, y, z);
      }
    }
  }
}

// ─── Shape ────────────────────────────────────────────────────────────────────

function pixelMaskValue(descriptor: PixelMaskDescriptor, grid: GridContext, x: number, y: number): string {
  const offset = Math.floor((grid.count - descriptor.size) * 0.5);
  const column = descriptor.size - 1 - (x - offset);
  const row = y - offset;
  if (row < 0 || row >= descriptor.size || column < 0 || column >= descriptor.size) {
    return '.';
  }
  return descriptor.mask[row]?.[column] ?? '.';
}

function pixelMaskTouchesEmpty(descriptor: PixelMaskDescriptor, grid: GridContext, x: number, y: number, radius: number): boolean {
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      if (pixelMaskValue(descriptor, grid, x + dx, y + dy) === '.') return true;
    }
  }
  return false;
}

function applyPixelMaskShape(grid: GridContext, descriptor: PixelMaskDescriptor): void {
  const zCenter = (grid.count - 1) * 0.5;
  const halfDepth = Math.max(1, Math.floor(grid.count * descriptor.depthRatio * 0.5));
  forEachVoxel(grid, (index, _point, x, y, z) => {
    const depthDistance = Math.abs(z - zCenter);
    let mask = depthDistance <= halfDepth ? pixelMaskValue(descriptor, grid, x, y) : '.';
    if (mask !== '.') {
      const faceInset = halfDepth - depthDistance;
      const chamferRadius = descriptor.chamferLayers - Math.floor(faceInset);
      if (chamferRadius > 0 && pixelMaskTouchesEmpty(descriptor, grid, x, y, chamferRadius)) {
        mask = '.';
      }
    }
    grid.enabled[index] = mask === '.' ? 0 : 1;
    grid.colorIndex[index] = mask === 'P' ? 0 : -1;
  });
}

function insidePlanes(point: Vec3, planes: readonly Plane3[]): boolean {
  return pointInConvexPlanes3(point, planes);
}

function insideNoisyPlanes(
  point: Vec3,
  planes: readonly Plane3[],
  noise: (x: number, y: number, z: number) => number,
  noiseScale: Vec3,
  noiseAmount: number,
): boolean {
  return planes.every((candidate) => {
    const planeDistance = plane3SignedDistance(candidate, point);
    const threshold =
      unitNoise(noise, point.x * noiseScale.x, point.y * noiseScale.y, point.z * noiseScale.z) *
      noiseAmount;
    return planeDistance >= threshold;
  });
}

function applyNoisySphere(
  grid: GridContext,
  center: Vec3,
  radius: number,
  noise: (x: number, y: number, z: number) => number,
  noiseScale: number,
  noiseAmount: number,
): void {
  let min = Infinity;
  let max = -Infinity;
  const values = new Float32Array(grid.enabled.length);

  forEachVoxel(grid, (index, point) => {
    const value = unitNoise(
      noise,
      point.x * noiseScale,
      point.y * noiseScale,
      point.z * noiseScale,
    );
    values[index] = value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  });

  const span = max - min || 1;
  forEachVoxel(grid, (index, point) => {
    const normalized = ((values[index] ?? 0) - min) / span;
    const radiusOffset = -radius * noiseAmount + normalized * (radius * noiseAmount * 1.3);
    grid.enabled[index] = dist(point, center) <= radius + radiusOffset ? 1 : 0;
  });
}

function applyNoisyTorus(
  grid: GridContext,
  axis: Vec3,
  majorRadius: number,
  minorRadius: number,
  noise: (x: number, y: number, z: number) => number,
  noiseScale: number,
  noiseAmount: number,
): void {
  let min = Infinity;
  let max = -Infinity;
  const values = new Float32Array(grid.enabled.length);

  forEachVoxel(grid, (index, point) => {
    const value = unitNoise(
      noise,
      point.x * noiseScale,
      point.y * noiseScale,
      point.z * noiseScale,
    );
    values[index] = value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  });

  const span = max - min || 1;
  forEachVoxel(grid, (index, point) => {
    const axisProjection = point.x * axis.x + point.y * axis.y + point.z * axis.z;
    const radialX = point.x - axis.x * axisProjection;
    const radialY = point.y - axis.y * axisProjection;
    const radialZ = point.z - axis.z * axisProjection;
    const radialDist = Math.sqrt(radialX * radialX + radialY * radialY + radialZ * radialZ);
    const torusDist = Math.sqrt((radialDist - majorRadius) ** 2 + axisProjection ** 2) - minorRadius;
    const normalized = ((values[index] ?? 0) - min) / span;
    const minorOffset = -minorRadius * noiseAmount + normalized * (minorRadius * noiseAmount * 1.3);
    grid.enabled[index] = torusDist <= minorOffset ? 1 : 0;
  });
}

function fixedNormal(rng: RandomStream): Vec3 {
  if (rng.bool(0.5)) {
    return normalize(
      vec(rng.bool(0.5) ? rng.float(-1, -0.5) : rng.float(0.5, 1), 1, rng.float(-1, 0)),
    );
  }
  const sign = rng.bool(0.5) ? 1 : -1;
  return normalize(vec(rng.float(0.2, 0.8) * sign, -1, rng.float(-1, -0.2) * sign));
}

type NoiseFn = (x: number, y: number, z: number) => number;

interface ShapeBuilder {
  minGridCount?: number;
  build(grid: GridContext, rng: RandomStream, noise: NoiseFn, extent: number): void;
}

const SHAPE_BUILDERS: Record<Shape, ShapeBuilder> = {
  Orb: {
    build(grid, rng, noise, extent) {
      applyNoisySphere(
        grid,
        vec(0, 0, 0),
        extent * rng.float(0.45, 0.5),
        noise,
        rng.float(0.003, 0.005),
        rng.float(0.3, 0.6),
      );
    },
  },
  Block: {
    build(grid, rng, noise, extent) {
      const center = vec(0, 0, 0);
      const scales = rng.shuffle([rng.float(0.7, 0.8), rng.float(0.8, 1), rng.float(0.2, 0.4)]);
      const normal = vec(
        rng.float(-1, 1),
        rng.bool(0.5) ? rng.float(0.5, 1) : rng.float(-1, -0.5),
        rng.float(-1, 1),
      );
      const scaleX = scales[0] ?? 0.75;
      const scaleY = scales[1] ?? 0.9;
      const scaleZ = scales[2] ?? 0.3;
      const planes = orientedBoxPlanes3({
        center,
        width: extent * scaleX,
        height: extent * scaleY,
        depth: extent * scaleZ,
        normal,
      });
      const scale = vec(rng.float(0.008, 0.01), rng.float(0.008, 0.01), rng.float(0.008, 0.01));
      const noiseAmount = rng.float(40, 60);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, noise, scale, noiseAmount) ? 1 : 0;
      });
    },
  },
  Pylon: {
    build(grid, rng, noise, extent) {
      const center = vec(0, 0, 0);
      const planes = regularPrismPlanes3({
        center,
        radius: extent * rng.float(0.15, 0.25),
        halfHeight: extent * rng.float(0.5, 0.6),
        sideCount: rng.int(5, 7),
        axis: vec(rng.float(-1, 1), rng.float(-1, 1), rng.float(-1, 1)),
      });
      const scale = vec(rng.float(0.005, 0.01), rng.float(0.005, 0.01), rng.float(0.005, 0.01));
      const noiseAmount = rng.float(60, 80);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, noise, scale, noiseAmount) ? 1 : 0;
      });
    },
  },
  Wedge: {
    build(grid, rng, noise, extent) {
      const radiusScale = rng.float(0.16, 0.2);
      const pointDistance = rng.float(20, 35);
      const normal = fixedNormal(rng);
      const wedgeCenter = setMag(normal, (pointDistance / 35) * -2 * radiusScale);
      const planes = orientPlanesTowardPoint3(
        tetrahedronPlanes3({ center: wedgeCenter, radius: extent * radiusScale, normal }),
        add(wedgeCenter, setMag(normal, pointDistance)),
      );
      const scale = vec(rng.float(0.005, 0.01), rng.float(0.005, 0.01), rng.float(0.005, 0.01));
      const noiseAmount = rng.float(20, 30);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, noise, scale, noiseAmount) ? 1 : 0;
      });
    },
  },
  Uncut: {
    build(grid, rng, noise, extent) {
      applyNoisySphere(
        grid,
        vec(0, 0, 0),
        extent * rng.float(0.35, 0.4),
        noise,
        rng.float(0.001, 0.005),
        rng.float(0, 0.1),
      );
    },
  },
  Cut: {
    build(grid, rng, _noise, extent) {
      const center = vec(0, 0, 0);
      const dimensions = vec(rng.float(0.2, 0.4), rng.float(0.8, 0.9), rng.float(0.3, 0.5));
      const normal = vec(
        rng.float(-1, 1),
        rng.bool(0.5) ? rng.float(0.5, 1) : rng.float(-1, -0.5),
        rng.float(-1, 1),
      );
      const planes = orientedBoxPlanes3({
        center,
        width: extent * dimensions.x,
        height: extent * dimensions.y,
        depth: extent * dimensions.z,
        normal,
      });
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insidePlanes(point, planes) ? 1 : 0;
      });
    },
  },
  Sculpted: {
    build(grid, rng, _noise, extent) {
      const center = vec(0, 0, 0);
      const objects: Plane3[][] = [];
      const objectCenter = vec(
        extent * rng.float(-0.05, 0.05),
        extent * rng.float(-0.05, 0.05),
        extent * rng.float(-0.05, 0.05),
      );
      objects.push(
        octahedronPlanes3({
          center: objectCenter,
          radius: extent * rng.float(0.16, 0.2),
          normal: vec(rng.float(-1, 1), rng.float(-1, 1), rng.float(-1, 1)),
        }),
      );
      const cylinderCount = rng.int(2, 4);
      for (let index = 0; index < cylinderCount; index += 1) {
        objects.push(
          regularPrismPlanes3({
            center,
            radius: extent * rng.float(0.05, 0.1),
            halfHeight: extent * rng.float(0.5, 0.6),
            sideCount: rng.int(3, 5),
            axis: vec(rng.float(-1, 1), rng.float(-1, 1), rng.float(-1, 1)),
          }),
        );
      }
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = objects.some((planes) => insidePlanes(point, planes)) ? 1 : 0;
      });
    },
  },
  Torus: {
    build(grid, rng, noise, extent) {
      const axis = normalize(vec(rng.float(-1, 1), rng.float(-1, 1), rng.float(-1, 1)));
      const majorRadius = extent * rng.float(0.28, 0.38);
      const minorRadius = majorRadius * rng.float(0.3, 0.45);
      applyNoisyTorus(
        grid,
        axis,
        majorRadius,
        minorRadius,
        noise,
        rng.float(0.003, 0.007),
        rng.float(0.1, 0.25),
      );
    },
  },
  'USDC Plate': {
    minGridCount: USDC_MASK.size + 2,
    build(grid) {
      applyPixelMaskShape(grid, USDC_MASK);
    },
  },
};

function applyShape(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const root = createRandomRoot(params.structure.seed, { algorithm: 'keepsakes.structure' });
  const shapeRng = root.stream(KEEPSAKES_RANDOM_STREAMS.structureShape);
  const maskNoise = createSimplexNoise3D(root.seedFor(KEEPSAKES_RANDOM_STREAMS.structureMask));
  const extent = grid.count * grid.cellSize;
  SHAPE_BUILDERS[params.structure.shape].build(grid, shapeRng, maskNoise, extent);
}

// ─── Condition ────────────────────────────────────────────────────────────────

function applyExcavation(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const extent = grid.count * grid.cellSize;
  const root = createRandomRoot(params.condition.seed, { algorithm: 'keepsakes.condition' });
  const rng = root.stream(KEEPSAKES_RANDOM_STREAMS.conditionExcavation);
  const noise = createSimplexNoise3D(
    root.seedFor(KEEPSAKES_RANDOM_STREAMS.conditionExcavationNoise),
  );

  for (let excavation = 0; excavation < params.condition.excavationCount; excavation += 1) {
    const radius = extent * rng.float(0.4, 0.7);
    let direction = rotateAroundAxis(vec(0, 1, 0), vec(1, 0, 0), Math.PI * rng.float(0, 0.5));
    direction = rotateAroundAxis(
      direction,
      vec(0, 1, 0),
      Math.PI * 0.25 + rng.float(-0.35 * Math.PI, 0.35 * Math.PI),
    );
    const center = vec(
      0.5 * extent * direction.x,
      0.5 * extent * direction.y,
      0.5 * extent * direction.z,
    );
    const noiseScale = rng.float(0.001, 0.005);
    const noiseAmount = rng.float(0.3, 0.6);
    forEachVoxel(grid, (index, point) => {
      if (!grid.enabled[index]) return;
      const radiusNoise =
        -radius * noiseAmount +
        unitNoise(noise, point.x * noiseScale, point.y * noiseScale, point.z * noiseScale) *
          radius *
          noiseAmount *
          1.5;
      if (dist(point, center) < radius + radiusNoise) grid.enabled[index] = 0;
    });
  }
}

function applyCondition(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  applyExcavation(grid, params);
  if (params.condition.mode === 'Solid') return;

  const root = createRandomRoot(params.condition.seed, { algorithm: 'keepsakes.condition' });
  const rng = root.stream(KEEPSAKES_RANDOM_STREAMS.conditionErosion);
  const erosionNoise = createSimplexNoise3D(
    root.seedFor(KEEPSAKES_RANDOM_STREAMS.conditionErosionNoise),
  );
  let scaleX: number;
  let scaleY: number;
  let scaleZ: number;
  if (params.condition.mode === 'Chipped') {
    scaleX = scaleY = scaleZ = rng.float(0.04, 0.1);
  } else {
    const scales = rng.shuffle([
      rng.float(0.09, 0.2),
      rng.float(0.02, 0.03),
      rng.float(0.02, 0.03),
    ]);
    scaleX = scales[0] ?? 0.1;
    scaleY = scales[1] ?? 0.025;
    scaleZ = scales[2] ?? 0.025;
  }

  let min = Infinity;
  let max = -Infinity;
  const values = new Float32Array(grid.enabled.length);
  forEachVoxel(grid, (index, _point, x, y, z) => {
    if (!grid.enabled[index]) return;
    const value = unitNoise(erosionNoise, x * scaleX, y * scaleY, z * scaleZ);
    values[index] = value;
    min = Math.min(min, value);
    max = Math.max(max, value);
  });
  const span = max - min || 1;
  for (let index = 0; index < grid.enabled.length; index += 1) {
    if (!grid.enabled[index]) continue;
    const normalized = ((values[index] ?? 0) - min) / span;
    if (normalized * normalized > params.condition.erosionThreshold) {
      grid.enabled[index] = 0;
    }
  }
}

// ─── Essence ──────────────────────────────────────────────────────────────────

const ESSENCE_NOISE_SCALES: Record<Essence, Vec3> = {
  Banded: vec(0.01, 0.01, 0.01),
  Compressed: vec(0.01, 0.01, 0.01),
  Warped: vec(0.1, 0.1, 0.1),
  Axial: vec(0.01, 0.01, 0.1),
  Coaxial: vec(0.01, 0.1, 0.1),
  Sheared: vec(0.1, 0.01, 0.01),
};

function insideNoisyBand(
  point: Vec3,
  layer: Layer,
  noise: (x: number, y: number, z: number) => number,
  scale: Vec3,
  amount: number,
): boolean {
  const planeDistance = plane3SignedDistance(layer.plane, point);
  const noisyStart =
    (unitNoise(noise, point.x * scale.x, point.y * scale.y, point.z * scale.z) * 2 - 1) * amount;
  const noisyEnd = noisyStart + layer.size;
  return planeDistance >= noisyStart && planeDistance <= noisyEnd;
}

function applyColor(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const extent = grid.count * grid.cellSize;
  const root = createRandomRoot(params.essence.seed, { algorithm: 'keepsakes.essence' });
  const layerRng = root.stream(KEEPSAKES_RANDOM_STREAMS.essenceLayers);
  const assignmentNoise = createSimplexNoise3D(
    root.seedFor(KEEPSAKES_RANDOM_STREAMS.essenceAssignment),
  );
  const logicalAccentCount = 8;
  const accents = Array.from({ length: logicalAccentCount }, (_, index) => index);
  if (params.essence.distribution === 'Encapsulated') {
    for (let index = accents.length - 1; index >= 0; index -= 1) {
      const accent = accents[index];
      if (accent !== undefined) accents.push(accent);
    }
  }

  const colorSlots = [accents[0] ?? 0, ...accents, accents[accents.length - 1] ?? 0];
  const layerSizeBase =
    ((0.1 * extent) / logicalAccentCount + logicalAccentCount) * params.essence.layerScale;
  const layers: Layer[] = [];
  let totalSize = 0;
  for (let index = 0; index < colorSlots.length; index += 1) {
    let size =
      (layerSizeBase + layerSizeBase * power(layerRng, { exponent: 2 })) *
      (params.essence.distribution === 'Encapsulated' ? 0.5 : 1);
    if (index === 0 || index === colorSlots.length - 1) size *= 5;
    totalSize += size;
    layers.push({ size, plane: plane(vec(0, 0, 0), vec(0, 1, 0)) });
  }

  let normal = normalize(vec(layerRng.float(-1, 1), layerRng.float(-1, 1), layerRng.float(-1, 1)));
  let cursor = setMag(normal, -0.5 * totalSize);
  for (const layer of layers) {
    layer.plane = plane(cursor, normal);
    cursor = add(cursor, setMag(normal, 0.999 * layer.size));
    normal = normalize(
      add(
        normal,
        vec(
          layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
          layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
          layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
        ),
      ),
    );
  }

  const scale = ESSENCE_NOISE_SCALES[params.essence.style];
  forEachVoxel(grid, (voxelIndex, point) => {
    if (!grid.enabled[voxelIndex]) return;
    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const layer = layers[layerIndex];
      if (
        layer &&
        insideNoisyBand(point, layer, assignmentNoise, scale, params.essence.noiseAmount)
      ) {
        const slotIndex = clamp(layerIndex - 1, 0, colorSlots.length - 1);
        grid.colorIndex[voxelIndex] = colorSlots[slotIndex] ?? 0;
      }
    }
  });
}

// ─── Voxel Merging ────────────────────────────────────────────────────────────

function mergeVoxelRun(run: Cell[]): Cell {
  const first = run[0];
  const last = run[run.length - 1];
  if (!first || !last) {
    throw new Error('Cannot merge an empty voxel run');
  }
  const deltaX = last.x - first.x;
  const deltaY = last.y - first.y;
  const deltaZ = last.z - first.z;
  return {
    x: first.x + 0.5 * deltaX,
    y: first.y + 0.5 * deltaY,
    z: first.z + 0.5 * deltaZ,
    sizeX: first.sizeX + deltaX,
    sizeY: first.sizeY + deltaY,
    sizeZ: first.sizeZ + deltaZ,
    colorIndex: first.colorIndex,
    strokeBlend: first.strokeBlend,
    strokeWeight: first.strokeWeight,
  };
}

function buildBaseCell(grid: GridContext, index: number, point: Vec3): Cell {
  return {
    x: point.x,
    y: point.y,
    z: point.z,
    sizeX: grid.cellSize,
    sizeY: grid.cellSize,
    sizeZ: grid.cellSize,
    colorIndex: grid.colorIndex[index] ?? -1,
    strokeBlend: 0,
    strokeWeight: 1,
  };
}

function mergeVoxelColumn(grid: GridContext, x: number, z: number, merged: Cell[]): void {
  let run: Cell[] = [];
  const flush = (r: Cell[]) => {
    if (r.length > 0) merged.push(mergeVoxelRun(r));
  };
  for (let y = 0; y < grid.count; y += 1) {
    const index = indexOf(grid.count, x, y, z);
    if (grid.enabled[index]) {
      const cell = buildBaseCell(grid, index, pointAt(grid, x, y, z));
      const previous = run[run.length - 1];
      if (previous && previous.colorIndex !== cell.colorIndex) {
        flush(run);
        run = [];
      }
      run.push(cell);
    } else {
      flush(run);
      run = [];
    }
  }
  flush(run);
}

function mergeVoxels(grid: GridContext, params: Readonly<KeepsakesParams>): Cell[] {
  const merged: Cell[] = [];

  if (params.structure.drawFromZPlane) {
    for (let x = 0; x < grid.count; x += 1) {
      for (let z = 0; z < grid.count; z += 1) {
        mergeVoxelColumn(grid, x, z, merged);
      }
    }
    return merged;
  }

  for (let z = 0; z < grid.count; z += 1) {
    for (let x = 0; x < grid.count; x += 1) {
      mergeVoxelColumn(grid, x, z, merged);
    }
  }
  return merged;
}

// ─── Surface Faces ────────────────────────────────────────────────────────────

function residueColumnKey(x: number, z: number): string {
  return `${Math.round(x * 1_000_000)},${Math.round(z * 1_000_000)}`;
}

function buildResidueColumnMap(cells: readonly Cell[]): Map<string, Cell[]> {
  const columns = new Map<string, Cell[]>();
  for (const cell of cells) {
    const key = residueColumnKey(cell.x, cell.z);
    const column = columns.get(key);
    if (column) column.push(cell);
    else columns.set(key, [cell]);
  }
  return columns;
}

function yRangesOverlap(a: Cell, b: Cell): boolean {
  return Math.abs(a.y - b.y) * 2 < a.sizeY + b.sizeY;
}

function cellTop(cell: Cell): number {
  return cell.y + cell.sizeY * 0.5;
}

function cellBottom(cell: Cell): number {
  return cell.y - cell.sizeY * 0.5;
}

function hasOverlappingResidueColumn(
  columns: ReadonlyMap<string, readonly Cell[]>,
  cell: Cell,
  x: number,
  z: number,
): boolean {
  const column = columns.get(residueColumnKey(x, z));
  return column?.some((candidate) => yRangesOverlap(cell, candidate)) ?? false;
}

function surfaceFaceFor(cell: Cell, normal: Vec3, axis: SurfaceAxis): SurfaceFace {
  return {
    cell,
    center: vec(
      cell.x + normal.x * cell.sizeX * 0.5,
      cell.y + normal.y * cell.sizeY * 0.5,
      cell.z + normal.z * cell.sizeZ * 0.5,
    ),
    normal,
    axis,
    colorIndex: cell.colorIndex,
  };
}

function verticalSurfaceExposure(cells: readonly Cell[]): Map<
  Cell,
  {
    bottom: boolean;
    top: boolean;
  }
> {
  const exposure = new Map<Cell, { bottom: boolean; top: boolean }>();
  const columns = buildResidueColumnMap(cells);

  for (const column of columns.values()) {
    const sorted = [...column].sort((a, b) => a.y - b.y);
    for (let index = 0; index < sorted.length; index += 1) {
      const cell = sorted[index];
      if (!cell) continue;
      const previous = sorted[index - 1];
      const next = sorted[index + 1];
      exposure.set(cell, {
        bottom: !previous || cellBottom(cell) > cellTop(previous),
        top: !next || cellTop(cell) < cellBottom(next),
      });
    }
  }

  return exposure;
}

function sideSurfaceFaces(
  columns: ReadonlyMap<string, readonly Cell[]>,
  cell: Cell,
): SurfaceFace[] {
  return [
    surfaceFaceFor(cell, vec(-1, 0, 0), 'x'),
    surfaceFaceFor(cell, vec(1, 0, 0), 'x'),
    surfaceFaceFor(cell, vec(0, 0, -1), 'z'),
    surfaceFaceFor(cell, vec(0, 0, 1), 'z'),
  ].filter(
    (face) =>
      !hasOverlappingResidueColumn(
        columns,
        cell,
        cell.x + face.normal.x * cell.sizeX,
        cell.z + face.normal.z * cell.sizeZ,
      ),
  );
}

function surfaceFaces(cells: readonly Cell[]): SurfaceFace[] {
  const faces: SurfaceFace[] = [];
  const columns = buildResidueColumnMap(cells);
  const verticalExposure = verticalSurfaceExposure(cells);

  for (const cell of cells) {
    const exposure = verticalExposure.get(cell);
    if (exposure?.top) faces.push(surfaceFaceFor(cell, vec(0, 1, 0), 'y'));
    if (exposure?.bottom) faces.push(surfaceFaceFor(cell, vec(0, -1, 0), 'y'));
    faces.push(...sideSurfaceFaces(columns, cell));
  }

  return faces;
}

// ─── Material ─────────────────────────────────────────────────────────────────

function applyMaterial(cells: Cell[], params: Readonly<KeepsakesParams>): void {
  const materialRoot = createRandomRoot(params.material.seed, { algorithm: 'keepsakes.material' });
  const surfaceNoise = createSimplexNoise3D(
    materialRoot.seedFor(KEEPSAKES_RANDOM_STREAMS.materialSurface),
  );

  for (const cell of cells) {
    const cellNoise = unitNoise(surfaceNoise, cell.x * 0.01, cell.y * 0.01, cell.z * 0.01);
    const grainNoise = unitNoise(
      surfaceNoise,
      17 + cell.x * 0.033,
      29 + cell.y * 0.033,
      43 + cell.z * 0.033,
    );
    const materialNoise = clamp(
      cellNoise * (1 - params.material.surfaceGrain) + grainNoise * params.material.surfaceGrain,
      0,
      1,
    );
    cell.strokeBlend = materialNoise * params.material.strokeBlend;
    cell.strokeWeight =
      params.material.strokeWeightMin +
      Math.pow(materialNoise, 2) *
        (params.material.strokeWeightMax - params.material.strokeWeightMin);
  }
}

// ─── Residue ──────────────────────────────────────────────────────────────────

const FLARE_DIRECTION = normalize(vec(0.82, -0.28, 0.5));

function residueSettings(params: Readonly<KeepsakesParams>): {
  gap: number;
  length: number;
  scatter: number;
} {
  const root = createRandomRoot(params.residue.seed, { algorithm: 'keepsakes.residue' });
  const rng = root.stream(KEEPSAKES_RANDOM_STREAMS.residueSettings);
  const gap = params.residue.density === 'High' ? 1 : params.residue.density === 'Medium' ? 2 : 3;
  const baseLength =
    params.residue.intensity === 'High' ? rng.float(650, 800) : rng.float(350, 450);
  const scatterFactor = residueModeDescriptor(params.residue.radiation).scatterFactor(rng);
  return {
    gap,
    length: baseLength / gap,
    scatter: baseLength * scatterFactor,
  };
}

interface ResidueEmission {
  face: SurfaceFace;
  residueIndex: number;
  directionalOffset: number;
  spread: number;
  rng: RandomStream;
}

interface ResidueModeDescriptor {
  scatterFactor(rng: RandomStream): number;
  acceptsFace(face: SurfaceFace): boolean;
  keepMultiplier?(face: SurfaceFace): number;
  position(emission: ResidueEmission): Vec3;
}

function unitFromCenter(source: Vec3, rng: RandomStream): Vec3 {
  const length = Math.hypot(source.x, source.y, source.z);
  if (length > 0) {
    return vec(source.x / length, source.y / length, source.z / length);
  }

  const angle = rng.float(0, Math.PI * 2);
  const y = rng.float(-1, 1);
  const fallbackLength = Math.hypot(Math.cos(angle), y, Math.sin(angle));
  return vec(
    Math.cos(angle) / fallbackLength,
    y / fallbackLength,
    Math.sin(angle) / fallbackLength,
  );
}

function horizontalRadialAxes(
  source: Vec3,
  rng: RandomStream,
): {
  normal: Vec3;
  tangent: Vec3;
} {
  const radialLength = Math.hypot(source.x, source.z);
  let normalX = radialLength === 0 ? 0 : source.x / radialLength;
  let normalZ = radialLength === 0 ? 0 : source.z / radialLength;
  if (radialLength === 0) {
    const angle = rng.float(0, Math.PI * 2);
    normalX = Math.cos(angle);
    normalZ = Math.sin(angle);
  }

  return {
    normal: vec(normalX, 0, normalZ),
    tangent: vec(-normalZ, 0, normalX),
  };
}

function faceTangents(face: SurfaceFace): { tangentA: Vec3; tangentB: Vec3 } {
  const guide = Math.abs(face.normal.y) < 0.9 ? vec(0, 1, 0) : vec(1, 0, 0);
  const tangentA = normalize(cross(face.normal, guide));
  return {
    tangentA,
    tangentB: normalize(cross(face.normal, tangentA)),
  };
}

function surfaceFaceInset(face: SurfaceFace): number {
  if (face.axis === 'x') return face.cell.sizeX * 0.5;
  if (face.axis === 'z') return face.cell.sizeZ * 0.5;
  return face.cell.sizeY * 0.5;
}

function offsetFromFace(emission: ResidueEmission): number {
  return emission.directionalOffset - surfaceFaceInset(emission.face);
}

function verticalResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const offset = offsetFromFace(emission);
  return {
    x: face.center.x + rng.float(-spread, spread),
    y: face.center.y + face.normal.y * offset,
    z: face.center.z + rng.float(-spread, spread),
  };
}

function orbitResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const { normal, tangent } = horizontalRadialAxes(face.center, rng);
  const direction = face.normal.y < 0 ? -1 : 1;
  const radialScatter = rng.float(-spread, spread) * 0.35;
  const offset = offsetFromFace(emission);
  return {
    x: face.center.x + tangent.x * offset * direction + normal.x * radialScatter,
    y: face.center.y + rng.float(-spread, spread) * 0.15,
    z: face.center.z + tangent.z * offset * direction + normal.z * radialScatter,
  };
}

function coronaResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const radial = unitFromCenter(face.center, rng);
  const { tangent } = horizontalRadialAxes(face.center, rng);
  const rayOffset = offsetFromFace(emission) * rng.float(0.78, 0.95);
  const tangentScatter = rng.float(-spread, spread) * 0.12;
  return {
    x: face.center.x + radial.x * rayOffset + tangent.x * tangentScatter,
    y: face.center.y + radial.y * rayOffset + rng.float(-spread, spread) * 0.08,
    z: face.center.z + radial.z * rayOffset + tangent.z * tangentScatter,
  };
}

function flareResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const { tangentA, tangentB } = faceTangents(face);
  const crossScatterA = rng.float(-spread, spread) * 0.35;
  const crossScatterB = rng.float(-spread, spread) * 0.12;
  const offset = offsetFromFace(emission);
  return {
    x:
      face.center.x +
      FLARE_DIRECTION.x * offset +
      tangentA.x * crossScatterA +
      tangentB.x * crossScatterB,
    y:
      face.center.y +
      FLARE_DIRECTION.y * offset +
      tangentA.y * crossScatterA +
      tangentB.y * crossScatterB,
    z:
      face.center.z +
      FLARE_DIRECTION.z * offset +
      tangentA.z * crossScatterA +
      tangentB.z * crossScatterB,
  };
}

function haloResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const offset = Math.sqrt(offsetFromFace(emission)) * 2;
  const { tangentA, tangentB } = faceTangents(face);
  const tangentScatterA = rng.float(-spread, spread) * 0.5;
  const tangentScatterB = rng.float(-spread, spread) * 0.5;
  return {
    x:
      face.center.x +
      face.normal.x * offset +
      tangentA.x * tangentScatterA +
      tangentB.x * tangentScatterB,
    y:
      face.center.y +
      face.normal.y * offset +
      tangentA.y * tangentScatterA +
      tangentB.y * tangentScatterB,
    z:
      face.center.z +
      face.normal.z * offset +
      tangentA.z * tangentScatterA +
      tangentB.z * tangentScatterB,
  };
}

function falloutResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const radial = unitFromCenter(face.center, rng);
  const outwardScatter = rng.float(-spread, spread) * 0.3;
  const offset = offsetFromFace(emission);
  return {
    x: face.center.x + radial.x * outwardScatter + rng.float(-spread, spread) * 0.15,
    y: face.center.y + offset * 0.95 + rng.float(0, spread) * 0.2,
    z: face.center.z + radial.z * outwardScatter + rng.float(-spread, spread) * 0.15,
  };
}

function radialResiduePosition(emission: ResidueEmission): Vec3 {
  const { face, rng, spread } = emission;
  const radial = unitFromCenter(face.center, rng);
  const offset = offsetFromFace(emission);
  return {
    x: face.center.x + radial.x * offset + rng.float(-spread, spread),
    y: face.center.y + radial.y * offset + rng.float(-spread, spread),
    z: face.center.z + radial.z * offset + rng.float(-spread, spread),
  };
}

function allFaces(): boolean {
  return true;
}

function yFaces(face: SurfaceFace): boolean {
  return face.axis === 'y';
}

function falloutFaces(face: SurfaceFace): boolean {
  return face.normal.y >= 0;
}

function sideFaceMultiplier(face: SurfaceFace): number {
  return face.axis === 'y' ? 1 : 0.45;
}

function haloMultiplier(face: SurfaceFace): number {
  return face.axis === 'y' ? 0.55 : 1;
}

function flareMultiplier(face: SurfaceFace): number {
  return face.axis === 'y' ? 0.75 : 0.35;
}

function fixedScatterFactor(value: number): () => number {
  return () => value;
}

function rangedScatterFactor(min: number, max: number): (rng: RandomStream) => number {
  return (rng) => rng.float(min, max);
}

const RESIDUE_MODE_DESCRIPTORS: Record<
  KeepsakesParams['residue']['radiation'],
  ResidueModeDescriptor
> = {
  Directed: {
    scatterFactor: rangedScatterFactor(0.025, 0.05),
    acceptsFace: yFaces,
    position: verticalResiduePosition,
  },
  Scattered: {
    scatterFactor: rangedScatterFactor(0.125, 0.15),
    acceptsFace: yFaces,
    position: verticalResiduePosition,
  },
  Polarized: {
    scatterFactor: fixedScatterFactor(0.005),
    acceptsFace: yFaces,
    position: verticalResiduePosition,
  },
  Erratic: {
    scatterFactor: fixedScatterFactor(0.5),
    acceptsFace: yFaces,
    position: verticalResiduePosition,
  },
  Flare: {
    scatterFactor: rangedScatterFactor(0.04, 0.07),
    acceptsFace: allFaces,
    keepMultiplier: flareMultiplier,
    position: flareResiduePosition,
  },
  Orbit: {
    scatterFactor: rangedScatterFactor(0.025, 0.04),
    acceptsFace: allFaces,
    keepMultiplier: sideFaceMultiplier,
    position: orbitResiduePosition,
  },
  Corona: {
    scatterFactor: rangedScatterFactor(0.01, 0.022),
    acceptsFace: allFaces,
    keepMultiplier: sideFaceMultiplier,
    position: coronaResiduePosition,
  },
  Halo: {
    scatterFactor: rangedScatterFactor(0.008, 0.014),
    acceptsFace: allFaces,
    keepMultiplier: haloMultiplier,
    position: haloResiduePosition,
  },
  Fallout: {
    scatterFactor: rangedScatterFactor(0.035, 0.06),
    acceptsFace: falloutFaces,
    keepMultiplier: (face) => (face.axis === 'y' ? 1 : 0.35),
    position: falloutResiduePosition,
  },
  Radial: {
    scatterFactor: rangedScatterFactor(0.125, 0.15),
    acceptsFace: allFaces,
    keepMultiplier: sideFaceMultiplier,
    position: radialResiduePosition,
  },
};

function residueModeDescriptor(
  radiation: KeepsakesParams['residue']['radiation'],
): ResidueModeDescriptor {
  return RESIDUE_MODE_DESCRIPTORS[radiation];
}

type ResidueEmitFn = (x: number, y: number, z: number, size: number, colorIndex: number) => void;

// Core residue loop — allocation-free inner path.
// Reuses a single emission object; position functions destructure it synchronously
// without storing a reference, so mutation is safe.
function emitResidueMarks(
  faces: readonly SurfaceFace[],
  params: Readonly<KeepsakesParams>,
  emit: ResidueEmitFn,
): void {
  if (!params.residue.enabled) return;

  const residueRoot = createRandomRoot(params.residue.seed, { algorithm: 'keepsakes.residue' });
  const emitRng = residueRoot.stream(KEEPSAKES_RANDOM_STREAMS.residueEmit);
  const scatterRng = residueRoot.stream(KEEPSAKES_RANDOM_STREAMS.residueScatter);
  const residue = residueSettings(params);
  const descriptor = residueModeDescriptor(params.residue.radiation);

  // Reused emission object — avoids one allocation per kept mark.
  const emission: ResidueEmission = {
    face: faces[0] ?? ({ colorIndex: -1 } as SurfaceFace),
    residueIndex: 0,
    directionalOffset: 0,
    spread: 0,
    rng: scatterRng,
  };

  // Min probability below which iterations are skipped (~0.1% threshold).
  // Marks at this probability contribute <0.1% of total visually — imperceptible.
  const PROBABILITY_CUTOFF = 0.001;

  for (const face of faces) {
    if (face.colorIndex < 0) continue;
    if (!descriptor.acceptsFace(face)) continue;

    emission.face = face;

    // Hoist per-face constants out of the inner loop.
    const faceInset = surfaceFaceInset(face);
    const faceColorIndex = face.colorIndex;
    const faceMultiplier = descriptor.keepMultiplier?.(face) ?? 1;

    // Pre-compute the residueIndex at which effective probability drops below cutoff.
    // Math.pow(1 - i/n, 10) * faceMultiplier < CUTOFF
    // → i > n * (1 - (CUTOFF/faceMultiplier)^(1/10))
    const limit = faceMultiplier > 0
      ? Math.min(residue.length, Math.ceil(residue.length * (1 - Math.pow(PROBABILITY_CUTOFF / faceMultiplier, 0.1))))
      : 0;

    for (let residueIndex = 0; residueIndex < limit; residueIndex += 1) {
      const keepProbability = Math.pow(1 - residueIndex / residue.length, 10) * faceMultiplier;
      if (!emitRng.bool(keepProbability)) continue;

      emission.residueIndex = residueIndex;
      emission.directionalOffset = faceInset + 2 + residueIndex * residue.gap;
      emission.spread =
        (1 - Math.pow((residue.length - residueIndex) / residue.length, 2)) * residue.scatter;

      const position = descriptor.position(emission);
      emit(position.x, position.y, position.z, 1, faceColorIndex);
    }
  }
}

function generateResidue(
  faces: readonly SurfaceFace[],
  params: Readonly<KeepsakesParams>,
): ResidueMark[] {
  const marks: ResidueMark[] = [];
  emitResidueMarks(faces, params, (x, y, z, size, colorIndex) => {
    marks.push({ x, y, z, size, colorIndex });
  });
  return marks;
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

export { emitResidueMarks };
export type { ResidueEmitFn };

export function generateScene(
  params: Readonly<KeepsakesParams>,
  onProgress?: (phase: string) => void,
  residueEmitter?: ResidueEmitFn,
): KeepsakesScene {
  const minCount = SHAPE_BUILDERS[params.structure.shape].minGridCount ?? 8;
  const count = Math.max(minCount, Math.min(128, Math.floor(params.structure.gridSize)));
  const cellSize = params.structure.cellSize;
  const grid: GridContext = {
    count,
    cellSize,
    enabled: new Uint8Array(count * count * count).fill(1),
    colorIndex: new Int16Array(count * count * count).fill(-1),
  };
  const sourcePalette = getKeepsakesPalette(params.palette.activePaletteName);
  const palette = params.palette.reverseAccents
    ? { ...sourcePalette, accents: [...sourcePalette.accents].reverse() }
    : sourcePalette;

  onProgress?.('Shaping');
  applyShape(grid, params);
  onProgress?.('Conditioning');
  applyCondition(grid, params);
  onProgress?.('Coloring');
  applyColor(grid, params);
  onProgress?.('Merging');
  const cells = mergeVoxels(grid, params);
  const faces = surfaceFaces(cells);
  onProgress?.('Applying material');
  applyMaterial(cells, params);
  onProgress?.('Generating residue');
  const residue = residueEmitter
    ? (emitResidueMarks(faces, params, residueEmitter), [])
    : generateResidue(faces, params);

  return {
    width: params.canvas.width,
    height: params.canvas.height,
    border: params.canvas.border,
    cellScale: params.canvas.width / 1000,
    palette,
    cells,
    residue,
    rotation: {
      x: (params.structure.cameraRotateX * Math.PI) / 180,
      y: (params.structure.cameraRotateY * Math.PI) / 180,
      z: (params.structure.cameraRotateZ * Math.PI) / 180,
    },
  };
}

export function geometrySignature(scene: Pick<KeepsakesScene, 'cells'>): string {
  return scene.cells
    .map(
      (cell) =>
        `${cell.x.toFixed(2)},${cell.y.toFixed(2)},${cell.z.toFixed(2)},${cell.sizeY.toFixed(2)}`,
    )
    .join('|');
}
