import { createPerlinNoise, createScalarField, warpPolyline } from '$lib/scalarfield';
import { createRandomRoot } from '$lib/random';
import { hexToRgb255, interpolateHex, normalizeHex as normalizeColorHex } from '$lib/color';
import type { HexColor } from '$lib/color';
import { clipPolylineToFillRegion } from '$lib/fills';
import type { FillRegion } from '$lib/fills';
import { smoothPolyline } from '$lib/paths';
import type { StairwavesParams } from './params.ts';
import { cloneStairwavesPalette } from './palettes.ts';
import { STAIRWAVES_RANDOM_STREAMS } from './random-streams.ts';

export interface Point {
  x: number;
  y: number;
}

interface BoundaryPoint extends Point {
  repairCount: number;
}

interface BoundarySampler<TPoint extends Point> {
  readonly points: TPoint[];
  exactPointAt(x: number): TPoint | null;
  yAt(x: number): number | null;
}

interface ContourRepairInput {
  y: number;
  x: number;
  lastGeneratedY: number;
  previousRepairCount: number;
  bandIndex: number;
  waveCount: number;
  width: number;
  height: number;
  controlPointCount: number;
  repairStrength: number;
}

export interface StairwavesBand {
  index: number;
  fill: string;
  outline: string | null;
  outlineWeight: number;
  upper: Point[];
  lower: Point[];
  polygon: Point[];
}

export interface StairwavesSurfacePolygon {
  bandIndex: number;
  points: Point[];
  fill?: string;
  stroke?: string;
  alpha: number;
  strokeWeight?: number;
  closed?: boolean;
}

export interface StairwavesScene {
  width: number;
  height: number;
  background: string;
  frameColor: string;
  frameThickness: number;
  grainAmount: number;
  grainBias: number;
  pixelDensity: number;
  bands: StairwavesBand[];
  hatches: StairwavesSurfacePolygon[];
  shadows: StairwavesSurfacePolygon[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function modulo(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function normalizeHex(hex: string): HexColor {
  return normalizeColorHex(hex) ?? '#ffffff';
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb255(hex) ?? [255, 255, 255];
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 255) / 255})`;
}

export function mixHex(start: string, end: string, t: number): string {
  return interpolateHex(normalizeHex(start), normalizeHex(end), t, { space: 'srgb' });
}

function createBoundarySampler<TPoint extends Point>(
  boundary: readonly TPoint[],
): BoundarySampler<TPoint> {
  const points = [...boundary].sort((a, b) => a.x - b.x);
  return {
    points,
    exactPointAt(x: number): TPoint | null {
      return points.find((point) => Math.abs(point.x - x) < 0.001) ?? null;
    },
    yAt(x: number): number | null {
      if (points.length === 0) return null;
      const exact = this.exactPointAt(x);
      if (exact) return exact.y;
      for (let index = 0; index < points.length - 1; index += 1) {
        const a = points[index];
        const b = points[index + 1];
        if (!a || !b) continue;
        if (x >= a.x && x <= b.x) {
          const span = b.x - a.x || 1;
          return lerp(a.y, b.y, (x - a.x) / span);
        }
      }
      const first = points[0];
      const last = points[points.length - 1];
      if (!first || !last) return null;
      return x < first.x ? first.y : last.y;
    },
  };
}

function sortedBoundary<TPoint extends Point>(boundary: readonly TPoint[]): TPoint[] {
  return createBoundarySampler(boundary).points;
}

function sampleBandY(
  samplers: { top: BoundarySampler<Point>; bottom: BoundarySampler<Point> },
  x: number,
  location: 'top' | 'bottom',
): number {
  return samplers[location].yAt(x) ?? 0;
}

function pointBounds(points: readonly Point[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX, minY, maxX, maxY };
}

function bandClipRegion(band: StairwavesBand): FillRegion {
  const bounds = pointBounds(band.polygon);
  return {
    kind: 'aabb',
    bounds: {
      minX: bounds.minX,
      minY: bounds.minY,
      maxX: bounds.maxX,
      maxY: bounds.maxY,
    },
  };
}

function isInsideBandSpan(
  samplers: { top: BoundarySampler<Point>; bottom: BoundarySampler<Point> },
  point: Point,
  tolerance: number,
): boolean {
  const top = sampleBandY(samplers, point.x, 'top');
  const bottom = sampleBandY(samplers, point.x, 'bottom');
  return (
    point.y >= Math.min(top, bottom) - tolerance &&
    point.y <= Math.max(top, bottom) + tolerance
  );
}

function mergeClippedLines(
  lines: readonly { readonly points: readonly Point[]; readonly width?: number }[],
  tolerance: number,
): Array<{ points: Point[]; width?: number }> {
  const merged: Array<{ points: Point[]; width?: number }> = [];
  for (const line of lines) {
    if (line.points.length === 0) continue;
    const first = line.points[0];
    if (!first) continue;
    const current = merged[merged.length - 1];
    const last = current?.points[current.points.length - 1];
    if (current && last && Math.hypot(last.x - first.x, last.y - first.y) <= tolerance) {
      current.points.push(...line.points.slice(1).map((point) => ({ x: point.x, y: point.y })));
    } else {
      merged.push({
        points: line.points.map((point) => ({ x: point.x, y: point.y })),
        width: line.width,
      });
    }
  }
  return merged;
}

function clampPointsToBandSpan(
  samplers: { top: BoundarySampler<Point>; bottom: BoundarySampler<Point> },
  points: readonly Point[],
): Point[] {
  return points.map((point) => {
    const top = sampleBandY(samplers, point.x, 'top');
    const bottom = sampleBandY(samplers, point.x, 'bottom');
    return {
      x: point.x,
      y: clamp(point.y, Math.min(top, bottom), Math.max(top, bottom)),
    };
  });
}

function handDrawnHatchContour(
  contour: readonly Point[],
  seed: number,
  amount: number,
  scale: number,
): Point[] {
  const zeroField = createScalarField({ type: 'constant', value: 0 });
  const yNoise = createScalarField({
    type: 'noise',
    noiseType: 'perlin',
    seed,
    outputRange: 'signedUnit',
  });
  return warpPolyline(contour, zeroField, {
    axis: 'xy',
    ySampler: yNoise,
    amount,
    scale,
    preserveEndpoints: true,
  }).map((point) => ({ x: point.x, y: point.y }));
}

function createBandBoundarySamplers(band: StairwavesBand): {
  top: BoundarySampler<Point>;
  bottom: BoundarySampler<Point>;
} {
  return {
    top: createBoundarySampler(band.upper),
    bottom: createBoundarySampler(band.lower),
  };
}

export function sampleStairwavesBoundaryY(boundary: readonly Point[], x: number): number | null {
  return createBoundarySampler(boundary).yAt(x);
}

function assertFiniteBoundary(boundary: readonly Point[], label: string): void {
  for (const [index, point] of boundary.entries()) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new Error(`${label} contains a non-finite point at index ${index}`);
    }
  }
}

function assertFiniteSurface(surface: readonly Point[], label: string): void {
  for (const [index, point] of surface.entries()) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new Error(`${label} contains a non-finite point at index ${index}`);
    }
  }
}

function assertFiniteSceneGeometry(scene: Pick<StairwavesScene, 'bands' | 'hatches' | 'shadows'>): void {
  for (const band of scene.bands) {
    assertFiniteBoundary(band.upper, `band ${band.index} upper boundary`);
    assertFiniteBoundary(band.lower, `band ${band.index} lower boundary`);
    assertFiniteBoundary(band.polygon, `band ${band.index} polygon`);
  }
  for (const [index, hatch] of scene.hatches.entries()) {
    assertFiniteSurface(hatch.points, `hatch ${index}`);
  }
  for (const [index, shadow] of scene.shadows.entries()) {
    assertFiniteSurface(shadow.points, `shadow ${index}`);
  }
}

function xSamples(width: number, controlPointCount: number): number[] {
  const step = width / Math.max(1, controlPointCount);
  const samples: number[] = [];
  const maxX = width * 1.05;
  for (let x = 0; x <= maxX + 1e-9; x += step) samples.push(x);
  return samples;
}

function hatchXSamples(width: number, controlPointCount: number): number[] {
  const count = Math.max(48, controlPointCount * 16);
  const maxX = width * 1.05;
  return Array.from({ length: count }, (_, index) => (maxX * index) / Math.max(1, count - 1));
}

function bandFillColor(colors: readonly string[], index: number, offset: number): string {
  return normalizeHex(colors[modulo(index + offset, colors.length)] ?? '#ffffff');
}

function applyContourRepair(input: ContourRepairInput): { y: number; repairCount: number } {
  const repairInfluence = clamp(input.repairStrength, 0, 1);
  const repairReach = clamp(input.repairStrength, 0, 2);
  if (input.previousRepairCount !== 0 || repairReach <= 0) {
    return { y: input.y, repairCount: 0 };
  }

  const unit = input.height / 30;
  const sideRepairX = input.x === 0 || input.x > input.width - (input.width / input.controlPointCount) * 1.05;
  let y = input.y;
  let repairCount = 0;
  const repairTo = (target: number): void => {
    y = lerp(y, target, repairInfluence);
    repairCount += 1;
  };

  if (y >= input.lastGeneratedY) {
    if (y > unit * 0.2 && y < unit * 2.5 * repairReach && sideRepairX) {
      repairTo(input.waveCount < 8 ? unit * -1 : 0);
    }

    const repairThresholdMultiplier = (input.waveCount < 11 ? 2 : 1.5) * repairReach;
    if (y > unit * 0.2 && y < repairThresholdMultiplier * unit) {
      repairTo(input.waveCount > 7 ? unit * -0.1 : unit * -1);
    }
  } else if (input.waveCount < 8) {
    if (y > 0 && y < unit * 1.5 * repairReach) {
      repairTo(unit * 2);
    }
  } else if (input.waveCount < 17 && y > 0 && y < unit * 1.1 * repairReach) {
    repairTo(unit * 1.2);
  }

  if (input.bandIndex === input.waveCount && y > 0) {
    repairTo(-0.2 * input.height);
  }

  return { y, repairCount };
}

function generateUpperBoundary(params: {
  bandIndex: number;
  minY: number;
  maxY: number;
  lowerBoundary: readonly BoundaryPoint[];
  waveCount: number;
  width: number;
  height: number;
  controlPointCount: number;
  noiseSeed: number;
  noiseScale: number;
  noiseAmplitude: number;
  repairStrength: number;
}): BoundaryPoint[] {
  const noise = createPerlinNoise(params.noiseSeed);
  const points: BoundaryPoint[] = [];
  const xs = xSamples(params.width, params.controlPointCount);
  const lowerSampler = createBoundarySampler(params.lowerBoundary);
  const bandHeight = Math.max(1, params.maxY - params.minY);
  const scale = params.width / 1000;
  let lastGeneratedY = 0;

  for (const x of xs) {
    const sampleX = (x / Math.max(1, scale)) * 0.025 * params.noiseScale;
    const rawSample =
      (noise.sample(sampleX, params.bandIndex * 0.37) +
        noise.sample(sampleX * 2.13 + 19.7, params.bandIndex * 0.71 + 4.3) * 0.55) /
      1.55;
    const sample = clamp(0.5 + (rawSample - 0.5) * 1.9, 0, 1);
    const matchedPrevious = lowerSampler.exactPointAt(x);
    const scheduledY = lerp(params.minY, params.maxY, sample);
    let y = scheduledY;
    let repairCount = 0;

    if (matchedPrevious) {
      const maxOffset = (2.5 * params.height) / params.waveCount;
      y = matchedPrevious.y - sample * maxOffset * params.noiseAmplitude;

      const repaired = applyContourRepair({
        y,
        x,
        lastGeneratedY,
        previousRepairCount: matchedPrevious.repairCount,
        bandIndex: params.bandIndex,
        waveCount: params.waveCount,
        width: params.width,
        height: params.height,
        controlPointCount: params.controlPointCount,
        repairStrength: params.repairStrength,
      });
      y = repaired.y;
      repairCount = repaired.repairCount;
    } else {
      y = clamp(y, params.minY - bandHeight * 0.2, params.maxY);
    }

    lastGeneratedY = y;
    points.push({ x, y, repairCount });

    if (x === 0 || x > 0.95 * params.width) {
      points.push({ x, y, repairCount });
    }
  }

  return points;
}

function generateBands(
  params: Readonly<StairwavesParams>,
  waveCount: number,
  controlPointCount: number,
  colors: readonly string[],
): StairwavesBand[] {
  const structureRoot = createRandomRoot(params.structure.seed, {
    algorithm: 'stairwaves.structure',
  });
  const contourRoot = createRandomRoot(params.contour.seed, { algorithm: 'stairwaves.contour' });
  const paletteRoot = createRandomRoot(params.palette.seed, { algorithm: 'stairwaves.palette' });
  const outlineRoot = createRandomRoot(params.outline.seed, { algorithm: 'stairwaves.outline' });
  const outlineStream = outlineRoot.stream(STAIRWAVES_RANDOM_STREAMS.outlineStyle);
  const paletteStream = paletteRoot.stream(STAIRWAVES_RANDOM_STREAMS.paletteSequence);
  const width = params.canvas.width;
  const height = params.canvas.height;
  const bottomY = height * params.structure.bottomMarginRatio;
  const topMargin = height * params.structure.topMarginRatio;
  const firstStepY = (bottomY - topMargin) / Math.max(1, waveCount);
  const remainingBands = Math.max(1, waveCount - 1);
  const remainingStepY = (bottomY - topMargin) / remainingBands;
  const outlineColor = params.outline.enabled
    ? normalizeHex(
        outlineStream.choice(cloneStairwavesPalette(params.palette.activePaletteName).outline),
      )
    : null;
  const sequenceOffset = params.palette.sequenceOffset + paletteStream.int(0, 0);
  const bands: StairwavesBand[] = [];
  let lowerBoundary: BoundaryPoint[] = [];

  function addBand(index: number, minY: number, maxY: number): void {
    const upper = generateUpperBoundary({
      bandIndex: index + 1,
      minY,
      maxY,
      lowerBoundary,
      waveCount,
      width,
      height,
      controlPointCount,
      noiseSeed:
        contourRoot.seedFor(`${STAIRWAVES_RANDOM_STREAMS.contourNoise}.${index + 1}`) +
        structureRoot.seedFor(`${STAIRWAVES_RANDOM_STREAMS.structureSpacing}.${index + 1}`),
      noiseScale: params.contour.noiseScale,
      noiseAmplitude: params.contour.noiseAmplitude,
      repairStrength: params.contour.repairStrength,
    });
    const lower =
      lowerBoundary.length > 0
        ? sortedBoundary(lowerBoundary)
        : [
            { x: 0, y: height },
            { x: width, y: height },
          ];
    const polygon = [...lower.slice().reverse(), ...upper];
    bands.push({
      index: index + 1,
      fill: bandFillColor(colors, index, sequenceOffset),
      outline: outlineColor,
      outlineWeight: params.outline.enabled ? params.outline.weight : 0,
      upper,
      lower,
      polygon,
    });
    lowerBoundary = upper;
  }

  addBand(0, bottomY - firstStepY, bottomY);
  for (
    let index = 1, y = bottomY - remainingStepY;
    y >= -0.05 * bottomY;
    index += 1, y -= remainingStepY
  ) {
    lowerBoundary = [...lowerBoundary].reverse();
    addBand(index, y - remainingStepY, y);
  }

  return bands;
}

function generateHatches(
  params: Readonly<StairwavesParams>,
  bands: readonly StairwavesBand[],
  waveCount: number,
  controlPointCount: number,
): StairwavesSurfacePolygon[] {
  const rng = createRandomRoot(params.surface.seed, { algorithm: 'stairwaves.surface' }).stream(
    STAIRWAVES_RANDOM_STREAMS.surfaceHatch,
  );
  const hatches: StairwavesSurfacePolygon[] = [];
  for (const band of bands.slice(1)) {
    const samplers = createBandBoundarySamplers(band);
    const sourceDensity = rng.float(
      Math.max(0, params.surface.hatchDensity - 80),
      Math.max(0, params.surface.hatchDensity + 120),
    );
    const count = Math.max(0, Math.ceil(sourceDensity / Math.max(1, waveCount)));
    if (count === 0) continue;
    const stroke = mixHex(band.outline ?? '#ffffff', band.fill, 0.8);
    const region = bandClipRegion(band);
    const xs = hatchXSamples(params.canvas.width, controlPointCount);

    for (let pass = 0; pass < count; pass += 1) {
      const contour: Point[] = [];
      const t = (pass + rng.float(0.15, 0.85)) / Math.max(1, count);
      const localJitter = rng.float(-0.035, 0.035);
      const baseInsetT = clamp(0.08 + (t + localJitter) * 0.84, 0.08, 0.92);
      const driftSlope = rng.float(-0.14, 0.14);
      const driftNoise = createScalarField({
        type: 'noise',
        noiseType: 'perlin',
        seed: rng.int(0, 0x7fffffff),
        frequency: rng.float(0.004, 0.01),
        outputRange: 'signedUnit',
      });
      const driftNoiseAmount = rng.float(0.012, 0.045);
      for (const x of xs) {
        const top = sampleBandY(samplers, x, 'top');
        const bottom = sampleBandY(samplers, x, 'bottom');
        const minY = Math.min(top, bottom);
        const maxY = Math.max(top, bottom);
        const centeredX = x / Math.max(1, params.canvas.width) - 0.5;
        const insetT = clamp(
          baseInsetT + driftSlope * centeredX + driftNoise.sample(x, pass * 31.7) * driftNoiseAmount,
          0.06,
          0.94,
        );
        contour.push({ x, y: lerp(minY, maxY, insetT) });
      }
      const smoothedContour = smoothPolyline(contour, {
        kernel: 'gaussian',
        gaussianSigma: 1.25,
        iterations: 2,
      });
      const handDrawnContour = handDrawnHatchContour(
        smoothedContour,
        rng.int(0, 0x7fffffff),
        rng.float(0.85, 2.4) * (params.canvas.width / 1000),
        rng.float(0.012, 0.026),
      );

      const clipped = clipPolylineToFillRegion(handDrawnContour, region, {
        step: Math.max(1, params.canvas.width / 220),
        minSegmentLength: params.canvas.width * 0.01,
        shortenBy: params.canvas.width * 0.001,
        accept: (point) => isInsideBandSpan(samplers, point, params.canvas.width * 0.01),
        role: 'stairwaves-hatch',
        width: 0.12 * (params.canvas.width / 1000),
      });
      const merged = mergeClippedLines(clipped, params.canvas.width / 180);
      for (const line of merged) {
        hatches.push({
          bandIndex: band.index,
          points: clampPointsToBandSpan(samplers, line.points),
          stroke,
          alpha: params.surface.hatchAlpha,
          strokeWeight: line.width ?? 0.12 * (params.canvas.width / 1000),
          closed: false,
        });
      }
    }
  }
  return hatches;
}

function generateShadows(
  params: Readonly<StairwavesParams>,
  bands: readonly StairwavesBand[],
  unevenSurface: boolean,
  waveCount: number,
  controlPointCount: number,
): StairwavesSurfacePolygon[] {
  const rng = createRandomRoot(params.surface.seed, { algorithm: 'stairwaves.surface' }).stream(
    STAIRWAVES_RANDOM_STREAMS.surfaceShadow,
  );
  const shadows: StairwavesSurfacePolygon[] = [];
  const scale = params.canvas.width / 1000;
  const alphaMin = Math.min(params.surface.shadowAlphaMin, params.surface.shadowAlphaMax);
  const alphaMax = Math.max(params.surface.shadowAlphaMin, params.surface.shadowAlphaMax);
  for (const band of bands.slice(1)) {
    const samplers = createBandBoundarySamplers(band);
    const count = Math.max(0, Math.ceil(params.surface.shadowDensity / Math.max(1, waveCount)));
    for (let pass = 0; pass < count; pass += 1) {
      rng.float(alphaMin, alphaMax + 5);
      rng.float(alphaMin, alphaMax + 10);
      const alpha = rng.float(alphaMin, alphaMax);
      const topContour: Point[] = [];
      const bottomContour: Point[] = [];
      const xs = xSamples(params.canvas.width, controlPointCount);
      for (const x of xs) {
        const anchor = sampleBandY(samplers, x, 'bottom');
        const upper = sampleBandY(samplers, x, 'top');
        const span = Math.abs(anchor - upper);
        const shadowBottom = unevenSurface
          ? rng.float(anchor, anchor + 0.15 * span)
          : rng.float(
              anchor,
              anchor + (scale * params.surface.shadowDepth) / Math.max(1, waveCount),
            );
        const shadowTop = Math.min(anchor, shadowBottom);
        const shadowLow = Math.max(anchor, shadowBottom);
        topContour.push({ x, y: shadowTop });
        bottomContour.push({ x, y: shadowLow });
        if (x === 0) {
          topContour.push({ x, y: shadowTop });
          bottomContour.push({ x, y: shadowLow });
        }
      }
      shadows.push({
        bandIndex: band.index,
        points: [...topContour, ...bottomContour.reverse()],
        fill: '#1A1E1E',
        alpha,
      });
    }
  }
  return shadows;
}

function resolveTargetWaveCount(params: Readonly<StairwavesParams>): number {
  const target = Math.max(1, Math.round(params.structure.targetWaveCount));
  return clamp(target, 2, 21);
}

function resolveControlPointCount(params: Readonly<StairwavesParams>): number {
  const exact = Math.max(1, Math.round(params.contour.controlPointCount));
  return clamp(exact, 1, 6);
}

function resolveUnevenSurface(params: Readonly<StairwavesParams>, waveCount: number): boolean {
  void waveCount;
  if (params.surface.unevenSurface !== 'TRUE') return false;
  return true;
}

function resolvePaletteColors(params: Readonly<StairwavesParams>): {
  colors: string[];
  frame: string;
} {
  const palette = cloneStairwavesPalette(params.palette.activePaletteName);
  if (
    palette.name === 'Sand & Sea' &&
    params.palette.preserveSandSeaSpecialCase &&
    resolveTargetWaveCount(params) <= 7
  ) {
    palette.colors = palette.colors.map(
      (_, index) => palette.colors[index + 1] ?? palette.colors[0] ?? '#ffffff',
    );
  }
  const borderRng = createRandomRoot(params.palette.seed, {
    algorithm: 'stairwaves.palette',
  }).stream(STAIRWAVES_RANDOM_STREAMS.paletteBorder);
  return {
    colors: palette.colors.map(normalizeHex),
    frame: normalizeHex(borderRng.choice(palette.border)),
  };
}

export function generateStairwavesScene(params: Readonly<StairwavesParams>): StairwavesScene {
  const palette = resolvePaletteColors(params);
  const waveCount = resolveTargetWaveCount(params);
  const controlPointCount = resolveControlPointCount(params);
  const bands = generateBands(params, waveCount, controlPointCount, palette.colors);
  const unevenSurface = resolveUnevenSurface(params, waveCount);
  const scene = {
    width: params.canvas.width,
    height: params.canvas.height,
    background: params.material.background,
    frameColor: palette.frame,
    frameThickness: params.material.frameThickness,
    grainAmount: params.material.grainAmount,
    grainBias: params.material.grainBias,
    pixelDensity: params.material.pixelDensity,
    bands,
    hatches: generateHatches(params, bands, waveCount, controlPointCount),
    shadows: generateShadows(params, bands, unevenSurface, waveCount, controlPointCount),
  };
  assertFiniteSceneGeometry(scene);
  return scene;
}
