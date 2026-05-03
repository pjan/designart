import {
  applyAttractorDisplacement,
  applyBlurApprox,
  applyCopyOffsetFeedback,
  applyCurlDisplacement,
  applyLensDisplacement,
  applyMorphology,
  applyNoiseDisplacement,
  applyPixelSort,
  applyPixelate,
  applyPosterize,
  applyRgbSplit,
  applyScanPassDisplacement,
  applyVoronoiFilter,
  applyWaveDisplacement,
  createRgbaBuffer,
  pixelIndex,
  rasterStats,
  scalarFieldFromRgba,
  sobelGradient,
  type RasterGradientBuffer,
  type RgbaBuffer,
} from '$lib/rasterfx';
import type { ModuleLabParams, ModuleLabRasterfxMode } from '../params.ts';

export interface RasterfxSceneData {
  readonly mode: ModuleLabRasterfxMode;
  readonly source: RgbaBuffer;
  readonly output: RgbaBuffer;
  readonly stats: readonly string[];
  readonly gradient?: RasterGradientBuffer;
}

export function buildRasterfxScene(params: Readonly<ModuleLabParams>): RasterfxSceneData {
  const source = rasterfxSource(params);
  const { output, gradient } = applyRasterfxMode(source, params);
  const stats = rasterStats(output, source);
  return {
    mode: params.rasterfx.mode,
    source,
    output,
    gradient,
    stats: [
      `rasterfx: ${params.rasterfx.mode}`,
      `source: ${source.width} x ${source.height}`,
      `changed pixels: ${stats.changedPixels}`,
      `non-empty: ${stats.nonEmptyPixels}`,
      `mean luminance: ${stats.meanLuminance.toFixed(3)}`,
      `edge: ${params.rasterfx.edge}`,
      `interpolation: ${params.rasterfx.interpolation}`,
    ],
  };
}

function applyRasterfxMode(
  source: RgbaBuffer,
  params: Readonly<ModuleLabParams>,
): { output: RgbaBuffer; gradient?: RasterGradientBuffer } {
  const rasterfx = params.rasterfx;
  const common = { edge: rasterfx.edge, interpolation: rasterfx.interpolation };
  switch (rasterfx.mode) {
    case 'displacement':
      switch (rasterfx.displacementKind) {
        case 'curl':
          return {
            output: applyCurlDisplacement(source, {
              ...common,
              amplitude: rasterfx.amount,
              frequency: rasterfx.frequency,
              noise: labNoise(params.seed),
            }),
          };
        case 'attractor':
          return {
            output: applyAttractorDisplacement(source, {
              ...common,
              attractors: [{
                x: source.width * 0.5,
                y: source.height * 0.5,
                strength: rasterfx.amount,
                radius: rasterfx.radius * 3,
                falloff: 'smoothstep',
              }],
              maxDisplacement: rasterfx.amount,
            }),
          };
        case 'wave':
          return {
            output: applyWaveDisplacement(source, {
              ...common,
              amplitude: rasterfx.amount,
              wavelength: Math.max(2, rasterfx.radius * 2),
              angle: rasterfx.angle,
            }),
          };
        case 'lens':
          return {
            output: applyLensDisplacement(source, {
              ...common,
              center: { x: source.width * 0.5, y: source.height * 0.5 },
              radius: Math.max(1, rasterfx.radius * 4),
              strength: rasterfx.amount / 80,
              kind: 'twirl',
            }),
          };
        case 'scanline':
          return {
            output: applyScanPassDisplacement(source, {
              ...common,
              direction: 'x',
              amount: (line) => Math.sin(line * rasterfx.frequency * 20) * rasterfx.amount,
              every: 2,
            }),
          };
        case 'noise':
          return {
            output: applyNoiseDisplacement(source, {
              ...common,
              amplitude: rasterfx.amount,
              frequency: rasterfx.frequency,
              angle: rasterfx.angle,
              noise: labNoise(params.seed),
            }),
          };
        default:
          return { output: source };
      }
    case 'rgbSplit':
      return { output: applyRgbSplit(source, { ...common, amount: rasterfx.amount, angle: rasterfx.angle }) };
    case 'feedback':
      return {
        output: applyCopyOffsetFeedback(source, {
          passes: Array.from({ length: Math.max(1, Math.floor(rasterfx.feedbackPasses)) }, (_, index) => ({
            offset: {
              x: Math.cos(rasterfx.angle + index * 0.65) * rasterfx.amount * 0.35,
              y: Math.sin(rasterfx.angle + index * 0.65) * rasterfx.amount * 0.35,
            },
            opacity: 0.35,
            blendMode: rasterfx.blendMode,
            edge: rasterfx.edge,
          })),
          decay: 0.92,
        }),
      };
    case 'pixelSort':
      return {
        output: applyPixelSort(source, {
          axis: rasterfx.pixelSortAxis,
          key: rasterfx.pixelSortKey,
          threshold: [rasterfx.pixelSortThresholdMin, rasterfx.pixelSortThresholdMax],
          direction: 'ascending',
          minRunLength: 3,
        }),
      };
    case 'pixelate':
      return { output: applyPixelate(source, { blockSize: rasterfx.blockSize, mode: 'average' }) };
    case 'posterize':
      return { output: applyPosterize(source, { levels: rasterfx.levels }) };
    case 'blur':
      return { output: applyBlurApprox(source, { radius: rasterfx.radius, passes: 2, edge: rasterfx.edge }) };
    case 'morphology':
      return { output: applyMorphology(source, { operation: 'dilate', channel: 'luminance', radius: 2 }) };
    case 'voronoi':
      return {
        output: applyVoronoiFilter(source, {
          sites: voronoiSites(source),
          mode: 'averageCellColor',
          edgeWidth: 1,
          edgeColor: [0.96, 0.94, 0.86, 0.86],
        }),
      };
    case 'analysis': {
      const gradient = sobelGradient(source);
      return { output: gradientToBuffer(gradient), gradient };
    }
  }
}

function rasterfxSource(params: Readonly<ModuleLabParams>): RgbaBuffer {
  const width = params.canvasWidth;
  const height = params.canvasHeight;
  switch (params.rasterfx.source) {
    case 'checker':
      return checkerSource(width, height, params.rasterfx.blockSize);
    case 'rings':
      return ringsSource(width, height);
    case 'noise':
      return noiseSource(width, height, params.seed);
    case 'modulePreview':
      return modulePreviewSource(width, height);
    case 'gradient':
      return gradientSource(width, height);
  }
}

function gradientSource(width: number, height: number): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 1]);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = width <= 1 ? 0 : x / (width - 1);
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = Math.round(t * 255);
      buffer.data[i + 1] = Math.round((1 - Math.abs(t - 0.5) * 2) * 180);
      buffer.data[i + 2] = Math.round((1 - t) * 255);
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function checkerSource(width: number, height: number, blockSize: number): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 1]);
  const size = Math.max(2, Math.floor(blockSize));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const on = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = on ? 240 : 24;
      buffer.data[i + 1] = on ? 226 : 42;
      buffer.data[i + 2] = on ? 190 : 62;
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function ringsSource(width: number, height: number): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 1]);
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.hypot(cx, cy);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = Math.hypot(x - cx, y - cy) / maxR;
      const wave = 0.5 + 0.5 * Math.sin(t * 70);
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = Math.round(40 + wave * 210);
      buffer.data[i + 1] = Math.round(90 + (1 - t) * 120);
      buffer.data[i + 2] = Math.round(130 + t * 90);
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function noiseSource(width: number, height: number, seed: number): RgbaBuffer {
  const buffer = createRgbaBuffer(width, height, [0, 0, 0, 1]);
  const noise = labNoise(seed);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const value = Math.max(0, Math.min(1, 0.5 + noise(x * 0.025, y * 0.025) * 0.5));
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = Math.round(value * 255);
      buffer.data[i + 1] = Math.round(value * 230);
      buffer.data[i + 2] = Math.round(value * 180);
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function modulePreviewSource(width: number, height: number): RgbaBuffer {
  const buffer = gradientSource(width, height);
  const field = scalarFieldFromRgba(buffer);
  void field;
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.22;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (Math.hypot(x - cx, y - cy) > radius) continue;
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = 238;
      buffer.data[i + 1] = 155;
      buffer.data[i + 2] = 0;
    }
  }
  return buffer;
}

function gradientToBuffer(gradient: RasterGradientBuffer): RgbaBuffer {
  const buffer = createRgbaBuffer(gradient.width, gradient.height, [0, 0, 0, 1]);
  let max = 0;
  for (const value of gradient.magnitude) max = Math.max(max, value);
  for (let y = 0; y < gradient.height; y++) {
    for (let x = 0; x < gradient.width; x++) {
      const value = max <= 0 ? 0 : (gradient.magnitude[y * gradient.width + x] ?? 0) / max;
      const i = pixelIndex(buffer, x, y);
      buffer.data[i] = Math.round(value * 255);
      buffer.data[i + 1] = Math.round(value * 220);
      buffer.data[i + 2] = Math.round(value * 90);
      buffer.data[i + 3] = 255;
    }
  }
  return buffer;
}

function voronoiSites(buffer: RgbaBuffer) {
  return [
    { x: buffer.width * 0.2, y: buffer.height * 0.2 },
    { x: buffer.width * 0.8, y: buffer.height * 0.22 },
    { x: buffer.width * 0.48, y: buffer.height * 0.52 },
    { x: buffer.width * 0.24, y: buffer.height * 0.82 },
    { x: buffer.width * 0.78, y: buffer.height * 0.76 },
  ];
}

function labNoise(seed: number): (x: number, y: number) => number {
  return (x, y) => {
    const value =
      Math.sin(x * 12.9898 + y * 78.233 + seed * 0.123) *
      Math.cos(x * 4.1414 - y * 17.17 + seed * 0.071);
    return Math.sin(value * 43758.5453);
  };
}
