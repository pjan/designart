import { createRandomRoot, type RandomStream } from '$lib/random';
import { createSimplexNoise3D } from '$lib/scalarfield';
import type { KeepsakesParams } from './params.ts';
import { getKeepsakesPalette, type KeepsakesPalette } from './palettes.ts';
import { KEEPSAKES_RANDOM_STREAMS } from './random-streams.ts';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Plane {
  point: Vec3;
  normal: Vec3;
}

interface Layer {
  plane: Plane;
  size: number;
}

export interface KeepsakesCell {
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

export interface KeepsakesResidueMark {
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
  cells: KeepsakesCell[];
  residue: KeepsakesResidueMark[];
  rotation: {
    x: number;
    y: number;
    z: number;
  };
}

interface GridContext {
  count: number;
  cellSize: number;
  dimensions: Vec3;
  enabled: Uint8Array;
  colorIndex: Int16Array;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function unitNoise(noise: (x: number, y: number, z: number) => number, x: number, y: number, z: number): number {
  return clamp((noise(x, y, z) + 1) * 0.5, 0, 1);
}

function vec(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return vec(a.x + b.x, a.y + b.y, a.z + b.z);
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return vec(a.x - b.x, a.y - b.y, a.z - b.z);
}

function mul(a: Vec3, scalar: number): Vec3 {
  return vec(a.x * scalar, a.y * scalar, a.z * scalar);
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return vec(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x,
  );
}

function mag(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

function normalize(a: Vec3): Vec3 {
  const length = mag(a);
  return length === 0 ? vec(0, 1, 0) : mul(a, 1 / length);
}

function setMag(a: Vec3, length: number): Vec3 {
  return mul(normalize(a), length);
}

function dist(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function rotateAroundAxis(vector: Vec3, axisInput: Vec3, angle: number): Vec3 {
  const axis = normalize(axisInput);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return add(
    mul(vector, cos),
    add(mul(cross(axis, vector), sin), mul(axis, dot(axis, vector) * (1 - cos))),
  );
}

function plane(point: Vec3, normal: Vec3): Plane {
  return { point, normal: normalize(normal) };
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

function forEachVoxel(grid: GridContext, callback: (index: number, point: Vec3, x: number, y: number, z: number) => void): void {
  for (let z = 0; z < grid.count; z += 1) {
    for (let y = 0; y < grid.count; y += 1) {
      for (let x = 0; x < grid.count; x += 1) {
        callback(indexOf(grid.count, x, y, z), pointAt(grid, x, y, z), x, y, z);
      }
    }
  }
}

function getCubePlanes(center: Vec3, width: number, height: number, depth: number, normalInput: Vec3): Plane[] {
  const normal = normalize(normalInput);
  const right = normalize(cross(normal, vec(0, 0, 1)));
  const forward = normalize(cross(normal, right));
  return [
    plane(add(center, setMag(right, -0.5 * width)), right),
    plane(add(center, setMag(right, 0.5 * width)), setMag(right, -1)),
    plane(add(center, setMag(normal, -0.5 * height)), normal),
    plane(add(center, setMag(normal, 0.5 * height)), setMag(normal, -1)),
    plane(add(center, setMag(forward, -0.5 * depth)), forward),
    plane(add(center, setMag(forward, 0.5 * depth)), setMag(forward, -1)),
  ];
}

function getCylinderPlanes(center: Vec3, radius: number, halfHeight: number, sideCount: number, normalInput: Vec3): Plane[] {
  const normal = normalize(normalInput);
  const firstSide = normalize(cross(normal, vec(0, 0, 1)));
  const planes = [
    plane(add(center, setMag(normal, halfHeight)), setMag(normal, -1)),
    plane(add(center, setMag(normal, -halfHeight)), normal),
  ];
  for (let side = 0; side < sideCount; side += 1) {
    const sideNormal = rotateAroundAxis(firstSide, normal, (Math.PI * 2 * side) / sideCount);
    planes.push(plane(add(center, setMag(sideNormal, radius)), setMag(sideNormal, -1)));
  }
  return planes;
}

function getTetrahedronPlanes(center: Vec3, radius: number, normalInput: Vec3): Plane[] {
  const normal = normalize(normalInput);
  const rotationAxis = cross(normal, vec(0, 0, 1));
  const sideA = rotateAroundAxis(setMag(normal, -1), rotationAxis, (Math.PI * 2) / 3);
  const sideB = rotateAroundAxis(sideA, normal, (Math.PI * 2) / 3);
  const sideC = rotateAroundAxis(sideA, normal, (Math.PI * 4) / 3);
  return [
    plane(add(center, setMag(normal, -1.5 * radius)), normal),
    plane(add(center, setMag(sideA, radius)), setMag(sideA, -1)),
    plane(add(center, setMag(sideB, radius)), setMag(sideB, -1)),
    plane(add(center, setMag(sideC, radius)), setMag(sideC, -1)),
  ];
}

function getDiamondPlanes(center: Vec3, radius: number, normalInput: Vec3): Plane[] {
  const normal = normalize(normalInput);
  const rotationAxis = cross(normal, vec(0, 0, 1));
  const upperA = rotateAroundAxis(setMag(normal, -1), rotationAxis, (Math.PI * 2) / 3);
  const upperB = rotateAroundAxis(upperA, normal, (Math.PI * 2) / 3);
  const upperC = rotateAroundAxis(upperA, normal, (Math.PI * 4) / 3);
  const lowerA = rotateAroundAxis(setMag(normal, -1), rotationAxis, Math.PI / 3);
  const lowerB = rotateAroundAxis(lowerA, normal, (Math.PI * 2) / 3);
  const lowerC = rotateAroundAxis(lowerA, normal, (Math.PI * 4) / 3);
  return [upperA, upperB, upperC, lowerA, lowerB, lowerC].map((normalVector) =>
    plane(add(center, setMag(normalVector, radius)), setMag(normalVector, -1)),
  );
}

function pointPlanesTo(target: Vec3, planes: Plane[]): void {
  for (const candidate of planes) {
    candidate.normal = normalize(sub(target, candidate.point));
  }
}

function insidePlanes(point: Vec3, planes: readonly Plane[]): boolean {
  return planes.every((candidate) => dot(candidate.normal, sub(point, candidate.point)) >= 0);
}

function insideNoisyPlanes(
  point: Vec3,
  planes: readonly Plane[],
  noise: (x: number, y: number, z: number) => number,
  noiseScale: Vec3,
  noiseAmount: number,
): boolean {
  return planes.every((candidate) => {
    const planeDistance = dot(candidate.normal, sub(point, candidate.point));
    const threshold = unitNoise(noise, point.x * noiseScale.x, point.y * noiseScale.y, point.z * noiseScale.z) * noiseAmount;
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
    const value = unitNoise(noise, point.x * noiseScale, point.y * noiseScale, point.z * noiseScale);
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

function fixedNormal(rng: RandomStream): Vec3 {
  if (rng.bool(0.5)) {
    return normalize(vec(
      rng.bool(0.5) ? rng.float(-1, -0.5) : rng.float(0.5, 1),
      1,
      rng.float(-1, 0),
    ));
  }
  const sign = rng.bool(0.5) ? 1 : -1;
  return normalize(vec(rng.float(0.2, 0.8) * sign, -1, rng.float(-1, -0.2) * sign));
}

function applyShape(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const root = createRandomRoot(params.structure.seed, { algorithm: 'keepsakes.structure' });
  const shapeRng = root.stream(KEEPSAKES_RANDOM_STREAMS.structureShape);
  const maskNoise = createSimplexNoise3D(root.seedFor(KEEPSAKES_RANDOM_STREAMS.structureMask));
  const center = vec(0, 0, 0);

  switch (params.structure.shape) {
    case 'Orb': {
      applyNoisySphere(grid, center, grid.dimensions.x * shapeRng.float(0.45, 0.5), maskNoise, shapeRng.float(0.003, 0.005), shapeRng.float(0.3, 0.6));
      break;
    }
    case 'Block': {
      const scales = shapeRng.shuffle([shapeRng.float(0.7, 0.8), shapeRng.float(0.8, 1), shapeRng.float(0.2, 0.4)]);
      const normal = vec(shapeRng.float(-1, 1), shapeRng.bool(0.5) ? shapeRng.float(0.5, 1) : shapeRng.float(-1, -0.5), shapeRng.float(-1, 1));
      const scaleX = scales[0] ?? 0.75;
      const scaleY = scales[1] ?? 0.9;
      const scaleZ = scales[2] ?? 0.3;
      const planes = getCubePlanes(center, grid.dimensions.x * scaleX, grid.dimensions.y * scaleY, grid.dimensions.z * scaleZ, normal);
      const scale = vec(shapeRng.float(0.008, 0.01), shapeRng.float(0.008, 0.01), shapeRng.float(0.008, 0.01));
      const noiseAmount = shapeRng.float(40, 60);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, maskNoise, scale, noiseAmount) ? 1 : 0;
      });
      break;
    }
    case 'Pylon': {
      const planes = getCylinderPlanes(
        center,
        grid.dimensions.y * shapeRng.float(0.15, 0.25),
        grid.dimensions.y * shapeRng.float(0.5, 0.6),
        shapeRng.int(5, 7),
        vec(shapeRng.float(-1, 1), shapeRng.float(-1, 1), shapeRng.float(-1, 1)),
      );
      const scale = vec(shapeRng.float(0.005, 0.01), shapeRng.float(0.005, 0.01), shapeRng.float(0.005, 0.01));
      const noiseAmount = shapeRng.float(60, 80);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, maskNoise, scale, noiseAmount) ? 1 : 0;
      });
      break;
    }
    case 'Wedge': {
      const radiusScale = shapeRng.float(0.16, 0.2);
      const pointDistance = shapeRng.float(20, 35);
      const normal = fixedNormal(shapeRng);
      const wedgeCenter = setMag(normal, ((pointDistance / 35) * -2) * radiusScale);
      const planes = getTetrahedronPlanes(wedgeCenter, grid.dimensions.x * radiusScale, normal);
      pointPlanesTo(add(wedgeCenter, setMag(normal, pointDistance)), planes);
      const scale = vec(shapeRng.float(0.005, 0.01), shapeRng.float(0.005, 0.01), shapeRng.float(0.005, 0.01));
      const noiseAmount = shapeRng.float(20, 30);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insideNoisyPlanes(point, planes, maskNoise, scale, noiseAmount) ? 1 : 0;
      });
      break;
    }
    case 'Uncut': {
      applyNoisySphere(grid, center, grid.dimensions.x * shapeRng.float(0.35, 0.4), maskNoise, shapeRng.float(0.001, 0.005), shapeRng.float(0, 0.1));
      break;
    }
    case 'Cut': {
      const dimensions = vec(shapeRng.float(0.2, 0.4), shapeRng.float(0.8, 0.9), shapeRng.float(0.3, 0.5));
      const normal = vec(shapeRng.float(-1, 1), shapeRng.bool(0.5) ? shapeRng.float(0.5, 1) : shapeRng.float(-1, -0.5), shapeRng.float(-1, 1));
      const planes = getCubePlanes(center, grid.dimensions.x * dimensions.x, grid.dimensions.y * dimensions.y, grid.dimensions.z * dimensions.z, normal);
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = insidePlanes(point, planes) ? 1 : 0;
      });
      break;
    }
    case 'Sculpted': {
      const objects: Plane[][] = [];
      const objectCenter = vec(
        grid.dimensions.x * shapeRng.float(-0.05, 0.05),
        grid.dimensions.y * shapeRng.float(-0.05, 0.05),
        grid.dimensions.z * shapeRng.float(-0.05, 0.05),
      );
      objects.push(getDiamondPlanes(objectCenter, grid.dimensions.x * shapeRng.float(0.16, 0.2), vec(shapeRng.float(-1, 1), shapeRng.float(-1, 1), shapeRng.float(-1, 1))));
      const cylinderCount = shapeRng.int(2, 4);
      for (let index = 0; index < cylinderCount; index += 1) {
        objects.push(getCylinderPlanes(
          center,
          grid.dimensions.y * shapeRng.float(0.05, 0.1),
          grid.dimensions.y * shapeRng.float(0.5, 0.6),
          shapeRng.int(3, 5),
          vec(shapeRng.float(-1, 1), shapeRng.float(-1, 1), shapeRng.float(-1, 1)),
        ));
      }
      forEachVoxel(grid, (index, point) => {
        grid.enabled[index] = objects.some((planes) => insidePlanes(point, planes)) ? 1 : 0;
      });
      break;
    }
  }
}

function applyExcavation(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const root = createRandomRoot(params.condition.seed, { algorithm: 'keepsakes.condition' });
  const rng = root.stream(KEEPSAKES_RANDOM_STREAMS.conditionExcavation);
  const noise = createSimplexNoise3D(root.seedFor('condition.excavation.noise'));

  for (let excavation = 0; excavation < params.condition.excavationCount; excavation += 1) {
    const radius = grid.dimensions.x * rng.float(0.4, 0.7);
    let direction = rotateAroundAxis(vec(0, 1, 0), vec(1, 0, 0), Math.PI * rng.float(0, 0.5));
    direction = rotateAroundAxis(direction, vec(0, 1, 0), Math.PI * 0.25 + rng.float(-0.35 * Math.PI, 0.35 * Math.PI));
    const center = vec(
      0.5 * grid.dimensions.x * direction.x,
      0.5 * grid.dimensions.y * direction.y,
      0.5 * grid.dimensions.z * direction.z,
    );
    const noiseScale = rng.float(0.001, 0.005);
    const noiseAmount = rng.float(0.3, 0.6);
    forEachVoxel(grid, (index, point) => {
      if (!grid.enabled[index]) return;
      const radiusNoise = -radius * noiseAmount + unitNoise(noise, point.x * noiseScale, point.y * noiseScale, point.z * noiseScale) * radius * noiseAmount * 1.5;
      if (dist(point, center) < radius + radiusNoise) grid.enabled[index] = 0;
    });
  }
}

function applyCondition(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  applyExcavation(grid, params);
  if (params.condition.mode === 'Solid') return;

  const root = createRandomRoot(params.condition.seed, { algorithm: 'keepsakes.condition' });
  const rng = root.stream(KEEPSAKES_RANDOM_STREAMS.conditionErosion);
  const erosionNoise = createSimplexNoise3D(root.seedFor('condition.erosion.noise'));
  let scaleX: number;
  let scaleY: number;
  let scaleZ: number;
  if (params.condition.mode === 'Chipped') {
    scaleX = scaleY = scaleZ = rng.float(0.04, 0.1);
  } else {
    const scales = rng.shuffle([rng.float(0.09, 0.2), rng.float(0.02, 0.03), rng.float(0.02, 0.03)]);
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

function essenceNoiseScale(style: KeepsakesParams['essence']['style']): Vec3 {
  switch (style) {
    case 'Compressed':
      return vec(0.01, 0.01, 0.01);
    case 'Warped':
      return vec(0.1, 0.1, 0.1);
    case 'Axial':
      return vec(0.01, 0.01, 0.1);
    case 'Coaxial':
      return vec(0.01, 0.1, 0.1);
    case 'Sheared':
      return vec(0.1, 0.01, 0.01);
    default:
      return vec(0.01, 0.01, 0.01);
  }
}

function insideNoisyBand(
  point: Vec3,
  layer: Layer,
  noise: (x: number, y: number, z: number) => number,
  scale: Vec3,
  amount: number,
): boolean {
  const planeDistance = dot(layer.plane.normal, sub(point, layer.plane.point));
  const noisyStart = (unitNoise(noise, point.x * scale.x, point.y * scale.y, point.z * scale.z) * 2 - 1) * amount;
  const noisyEnd = noisyStart + layer.size;
  return planeDistance >= noisyStart && planeDistance <= noisyEnd;
}

function applyColor(grid: GridContext, params: Readonly<KeepsakesParams>): void {
  const root = createRandomRoot(params.essence.seed, { algorithm: 'keepsakes.essence' });
  const layerRng = root.stream(KEEPSAKES_RANDOM_STREAMS.essenceLayers);
  const assignmentNoise = createSimplexNoise3D(root.seedFor(KEEPSAKES_RANDOM_STREAMS.essenceAssignment));
  const logicalAccentCount = 8;
  const accents = Array.from({ length: logicalAccentCount }, (_, index) => index);
  if (params.essence.distribution === 'Encapsulated') {
    for (let index = accents.length - 1; index >= 0; index -= 1) {
      const accent = accents[index];
      if (accent !== undefined) accents.push(accent);
    }
  }

  const colorSlots = [accents[0] ?? 0, ...accents, accents[accents.length - 1] ?? 0];
  const layerSizeBase = ((0.1 * grid.dimensions.x) / logicalAccentCount + logicalAccentCount) * params.essence.layerScale;
  const layers: Layer[] = [];
  let totalSize = 0;
  for (let index = 0; index < colorSlots.length; index += 1) {
    let size = (layerSizeBase + layerSizeBase * Math.pow(layerRng.next(), 2)) * (params.essence.distribution === 'Encapsulated' ? 0.5 : 1);
    if (index === 0 || index === colorSlots.length - 1) size *= 5;
    totalSize += size;
    layers.push({ size, plane: plane(vec(0, 0, 0), vec(0, 1, 0)) });
  }

  let normal = normalize(vec(layerRng.float(-1, 1), layerRng.float(-1, 1), layerRng.float(-1, 1)));
  let cursor = setMag(normal, -0.5 * totalSize);
  for (const layer of layers) {
    layer.plane = plane(cursor, normal);
    cursor = add(cursor, setMag(normal, 0.999 * layer.size));
    normal = normalize(add(normal, vec(
      layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
      layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
      layerRng.float(-params.essence.normalJitter, params.essence.normalJitter),
    )));
  }

  const scale = essenceNoiseScale(params.essence.style);
  forEachVoxel(grid, (voxelIndex, point) => {
    if (!grid.enabled[voxelIndex]) return;
    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const layer = layers[layerIndex];
      if (layer && insideNoisyBand(point, layer, assignmentNoise, scale, params.essence.noiseAmount)) {
        const slotIndex = clamp(layerIndex - 1, 0, colorSlots.length - 1);
        grid.colorIndex[voxelIndex] = colorSlots[slotIndex] ?? 0;
      }
    }
  });
}

function mergeVoxelRun(run: KeepsakesCell[]): KeepsakesCell {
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

function buildBaseCell(grid: GridContext, index: number, point: Vec3): KeepsakesCell {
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

function mergeVoxels(grid: GridContext, params: Readonly<KeepsakesParams>): KeepsakesCell[] {
  const merged: KeepsakesCell[] = [];
  const flush = (run: KeepsakesCell[]) => {
    if (run.length > 0) merged.push(mergeVoxelRun(run));
  };

  if (params.structure.drawFromZPlane) {
    for (let x = 0; x < grid.count; x += 1) {
      for (let z = 0; z < grid.count; z += 1) {
        let run: KeepsakesCell[] = [];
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
    }
    return merged;
  }

  for (let z = 0; z < grid.count; z += 1) {
    for (let x = 0; x < grid.count; x += 1) {
      let run: KeepsakesCell[] = [];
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
  }
  return merged;
}

function residueSettings(params: Readonly<KeepsakesParams>): { gap: number; length: number; scatter: number } {
  const root = createRandomRoot(params.residue.seed, { algorithm: 'keepsakes.residue' });
  const rng = root.stream('residue.settings');
  const gap = params.residue.density === 'High' ? 1 : params.residue.density === 'Medium' ? 2 : 3;
  const baseLength = params.residue.intensity === 'High' ? rng.float(650, 800) : rng.float(350, 450);
  let scatterFactor = 0.005;
  if (params.residue.radiation === 'Directed') scatterFactor = rng.float(0.025, 0.05);
  else if (params.residue.radiation === 'Scattered') scatterFactor = rng.float(0.125, 0.15);
  else if (params.residue.radiation === 'Erratic') scatterFactor = 0.5;
  return {
    gap,
    length: baseLength / gap,
    scatter: baseLength * scatterFactor,
  };
}

function applyMaterialAndResidue(
  cells: KeepsakesCell[],
  params: Readonly<KeepsakesParams>,
): KeepsakesResidueMark[] {
  const materialRoot = createRandomRoot(params.material.seed, { algorithm: 'keepsakes.material' });
  const surfaceNoise = createSimplexNoise3D(materialRoot.seedFor(KEEPSAKES_RANDOM_STREAMS.materialSurface));
  const residueRoot = createRandomRoot(params.residue.seed, { algorithm: 'keepsakes.residue' });
  const emitRng = residueRoot.stream(KEEPSAKES_RANDOM_STREAMS.residueEmit);
  const scatterRng = residueRoot.stream(KEEPSAKES_RANDOM_STREAMS.residueScatter);
  const residue = residueSettings(params);
  const marks: KeepsakesResidueMark[] = [];

  for (let index = 0; index < cells.length; index += 1) {
    const cell = cells[index];
    if (!cell) continue;
    const cellNoise = unitNoise(surfaceNoise, cell.x * 0.01, cell.y * 0.01, cell.z * 0.01);
    const grainNoise = unitNoise(surfaceNoise, 17 + cell.x * 0.033, 29 + cell.y * 0.033, 43 + cell.z * 0.033);
    const materialNoise = clamp(
      cellNoise * (1 - params.material.surfaceGrain) + grainNoise * params.material.surfaceGrain,
      0,
      1,
    );
    cell.strokeBlend = materialNoise * params.material.strokeBlend;
    cell.strokeWeight = params.material.strokeWeightMin + Math.pow(materialNoise, 2) * (params.material.strokeWeightMax - params.material.strokeWeightMin);
    if (!params.residue.enabled || cell.colorIndex < 0) continue;

    const next = cells[index + 1];
    const prev = cells[index - 1];
    const emitsTop = !next || cell.y > next.y;
    const emitsBottom = !prev || cell.y < prev.y;
    if (!emitsTop && !emitsBottom) continue;

    for (const reverse of [false, true]) {
      if ((reverse && !emitsBottom) || (!reverse && !emitsTop)) continue;
      for (let residueIndex = 0; residueIndex < residue.length; residueIndex += 1) {
        const keepProbability = Math.pow(1 - residueIndex / residue.length, 10);
        if (!emitRng.bool(keepProbability)) continue;
        const directionalOffset = 0.5 * cell.sizeY + 2 + residueIndex * residue.gap;
        const spread = (1 - Math.pow((residue.length - residueIndex) / residue.length, 2)) * residue.scatter;
        marks.push({
          x: cell.x + scatterRng.float(-spread, spread),
          y: cell.y + (reverse ? -directionalOffset : directionalOffset),
          z: cell.z + scatterRng.float(-spread, spread),
          size: 1,
          colorIndex: cell.colorIndex,
        });
      }
    }
  }

  return marks;
}

export function generateKeepsakesScene(params: Readonly<KeepsakesParams>): KeepsakesScene {
  const count = Math.max(8, Math.min(120, Math.floor(params.structure.gridSize)));
  const cellSize = params.structure.cellSize;
  const grid: GridContext = {
    count,
    cellSize,
    dimensions: vec(count * cellSize, count * cellSize, count * cellSize),
    enabled: new Uint8Array(count * count * count).fill(1),
    colorIndex: new Int16Array(count * count * count).fill(-1),
  };
  const sourcePalette = getKeepsakesPalette(params.palette.activePaletteName);
  const palette = params.palette.reverseAccents
    ? { ...sourcePalette, accents: [...sourcePalette.accents].reverse() }
    : sourcePalette;

  applyShape(grid, params);
  applyCondition(grid, params);
  applyColor(grid, params);
  const cells = mergeVoxels(grid, params);
  const residue = applyMaterialAndResidue(cells, params);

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
    .map((cell) => `${cell.x.toFixed(2)},${cell.y.toFixed(2)},${cell.z.toFixed(2)},${cell.sizeY.toFixed(2)}`)
    .join('|');
}
