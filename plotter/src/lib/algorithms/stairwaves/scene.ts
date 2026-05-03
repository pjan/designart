import { createPerlinNoise } from '$lib/scalarfield';
import { createRandomRoot } from '$lib/random';
import type { StairwavesParams } from './params.ts';
import { cloneStairwavesPalette } from './palettes.ts';
import { STAIRWAVES_RANDOM_STREAMS } from './random-streams.ts';

export interface Point {
  x: number;
  y: number;
}

interface BoundaryPoint extends Point {
  adjust: number;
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

function normalizeHex(hex: string): string {
  return hex.startsWith('#') ? hex : `#${hex}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHex(hex).replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((part) => `${part}${part}`)
          .join('')
      : clean.slice(0, 6).padEnd(6, '0');
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 255) / 255})`;
}

export function mixHex(start: string, end: string, t: number): string {
  const a = hexToRgb(start);
  const b = hexToRgb(end);
  const toHex = (value: number) =>
    Math.round(clamp(value, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(lerp(a.r, b.r, t))}${toHex(lerp(a.g, b.g, t))}${toHex(lerp(a.b, b.b, t))}`;
}

function yAtBoundary(boundary: readonly Point[], x: number): number | null {
  if (boundary.length === 0) return null;
  const exact = boundary.find((point) => Math.abs(point.x - x) < 0.001);
  if (exact) return exact.y;
  const sorted = [...boundary].sort((a, b) => a.x - b.x);
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const a = sorted[index];
    const b = sorted[index + 1];
    if (!a || !b) continue;
    if (x >= a.x && x <= b.x) {
      const span = b.x - a.x || 1;
      return lerp(a.y, b.y, (x - a.x) / span);
    }
  }
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return null;
  return x < first.x ? first.y : last.y;
}

function boundaryPointAt(boundary: readonly BoundaryPoint[], x: number): BoundaryPoint | null {
  return boundary.find((point) => Math.abs(point.x - x) < 0.001) ?? null;
}

function sampleBandY(band: StairwavesBand, x: number, location: 'top' | 'bottom'): number {
  return yAtBoundary(location === 'top' ? band.upper : band.lower, x) ?? 0;
}

function xSamples(width: number, controlPointCount: number): number[] {
  const step = width / Math.max(1, controlPointCount);
  const samples: number[] = [];
  const maxX = width * 1.05;
  for (let x = 0; x <= maxX + 1e-9; x += step) samples.push(x);
  return samples;
}

function bandFillColor(colors: readonly string[], index: number, offset: number): string {
  return normalizeHex(colors[modulo(index + offset, colors.length)] ?? '#ffffff');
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
  const bandHeight = Math.max(1, params.maxY - params.minY);
  const scale = params.width / 1000;
  let lastGeneratedY = 0;
  const repairInfluence = clamp(params.repairStrength, 0, 1);
  const repairReach = clamp(params.repairStrength, 0, 2);
  const repairTo = (current: number, target: number): number =>
    lerp(current, target, repairInfluence);

  for (const x of xs) {
    const sampleX = (x / Math.max(1, scale)) * 0.025 * params.noiseScale;
    const rawSample =
      (noise.sample(sampleX, params.bandIndex * 0.37) +
        noise.sample(sampleX * 2.13 + 19.7, params.bandIndex * 0.71 + 4.3) * 0.55) /
      1.55;
    const sample = clamp(0.5 + (rawSample - 0.5) * 1.9, 0, 1);
    const matchedPrevious = boundaryPointAt(params.lowerBoundary, x);
    const scheduledY = lerp(params.minY, params.maxY, sample);
    let y = scheduledY;
    let adjust = 0;

    if (matchedPrevious) {
      const maxOffset = (2.5 * params.height) / params.waveCount;
      y = matchedPrevious.y - sample * maxOffset * params.noiseAmplitude;

      if (matchedPrevious.adjust === 0 && repairReach > 0) {
        const repairThresholdMultiplier = (params.waveCount < 11 ? 2 : 1.5) * repairReach;
        if (y >= lastGeneratedY) {
          if (
            y > (params.height / 30) * 0.2 &&
            y < (params.height / 30) * 2.5 * repairReach &&
            (x === 0 || x > params.width - (params.width / params.controlPointCount) * 1.05)
          ) {
            y = repairTo(y, params.waveCount < 8 ? (params.height / 30) * -1 : 0);
            adjust += 1;
          }
          if (
            y > (params.height / 30) * 0.2 &&
            y < repairThresholdMultiplier * (params.height / 30)
          ) {
            y = repairTo(
              y,
              params.waveCount > 7 ? (params.height / 30) * -0.1 : (params.height / 30) * -1,
            );
            adjust += 1;
          }
        } else if (params.waveCount < 8) {
          if (y > 0 && y < (params.height / 30) * 1.5 * repairReach) {
            y = repairTo(y, (params.height / 30) * 2);
            adjust += 1;
          }
        } else if (params.waveCount < 17 && y > 0 && y < (params.height / 30) * 1.1 * repairReach) {
          y = repairTo(y, (params.height / 30) * 1.2);
          adjust += 1;
        }

        if (params.bandIndex === params.waveCount && y > 0) {
          y = repairTo(y, -0.2 * params.height);
          adjust += 1;
        }
      }
    } else {
      y = clamp(y, params.minY - bandHeight * 0.2, params.maxY);
    }

    lastGeneratedY = y;
    points.push({ x, y, adjust });

    if (x === 0 || x > 0.95 * params.width) {
      points.push({ x, y, adjust });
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
        ? [...lowerBoundary].sort((a, b) => a.x - b.x)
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
    const sourceDensity = rng.float(
      Math.max(0, params.surface.hatchDensity - 80),
      Math.max(0, params.surface.hatchDensity + 120),
    );
    const count = Math.max(0, Math.ceil(sourceDensity / Math.max(1, waveCount)));
    for (let pass = 0; pass < count; pass += 1) {
      const topContour: Point[] = [];
      const bottomContour: Point[] = [];
      const xs = xSamples(params.canvas.width, controlPointCount);
      for (const x of xs) {
        const top = sampleBandY(band, x, 'top');
        const bottom = sampleBandY(band, x, 'bottom');
        const minY = Math.min(top, bottom);
        const maxY = Math.max(top, bottom);
        const span = Math.abs(bottom - top);
        const y1 = rng.float(minY + 0.1 * span, maxY - 0.1 * span);
        const y2 = rng.float(minY + 0.1 * span, maxY - 0.1 * span);
        const hatchTop = Math.min(y1, y2);
        const hatchBottom = Math.max(y1, y2);
        topContour.push({ x, y: hatchTop });
        bottomContour.push({ x, y: hatchBottom });
        if (x === 0) {
          topContour.push({ x, y: hatchTop });
          bottomContour.push({ x, y: hatchBottom });
        }
      }
      hatches.push({
        bandIndex: band.index,
        points: [...topContour, ...bottomContour.reverse()],
        stroke: mixHex(band.outline ?? '#ffffff', band.fill, 0.8),
        alpha: params.surface.hatchAlpha,
        strokeWeight: 0.12 * (params.canvas.width / 1000),
      });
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
    const count = Math.max(0, Math.ceil(params.surface.shadowDensity / Math.max(1, waveCount)));
    for (let pass = 0; pass < count; pass += 1) {
      rng.float(alphaMin, alphaMax + 5);
      rng.float(alphaMin, alphaMax + 10);
      const alpha = rng.float(alphaMin, alphaMax);
      const topContour: Point[] = [];
      const bottomContour: Point[] = [];
      const xs = xSamples(params.canvas.width, controlPointCount);
      for (const x of xs) {
        const anchor = sampleBandY(band, x, 'bottom');
        const upper = sampleBandY(band, x, 'top');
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

function resolveWaveCount(params: Readonly<StairwavesParams>, paletteName: string): number {
  void paletteName;
  const exact = Math.max(1, Math.round(params.structure.exactWaveCount));
  return clamp(exact, 2, 21);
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
    resolveWaveCount(params, palette.name) <= 7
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
  const waveCount = resolveWaveCount(params, String(params.palette.activePaletteName));
  const controlPointCount = resolveControlPointCount(params);
  const bands = generateBands(params, waveCount, controlPointCount, palette.colors);
  const unevenSurface = resolveUnevenSurface(params, waveCount);
  return {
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
}
