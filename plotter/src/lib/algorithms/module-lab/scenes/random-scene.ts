import {
  categorical,
  createRandomRoot,
  exponential,
  logNormal,
  normal,
  power,
  sampleWithoutReplacement,
  triangular,
  weightedIndex,
  type RandomStream,
  type WeightedEntry,
} from '$lib/random';
import type { ModuleLabParams, ModuleLabRandomDistribution } from '../params.ts';

export interface RandomLabPoint {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly color: string;
  readonly category: number;
}

export interface RandomLabStreamData {
  readonly label: string;
  readonly seed: number;
  readonly firstValues: readonly number[];
  readonly histogram: readonly number[];
  readonly points: readonly RandomLabPoint[];
}

export interface RandomLabSceneData {
  readonly masterSeed: number;
  readonly distribution: ModuleLabRandomDistribution;
  readonly streams: readonly RandomLabStreamData[];
}

const STREAM_LABELS = [
  'field',
  'placement',
  'width',
  'color',
  'texture',
  'ornament',
  'debug',
  'export',
] as const;

const WEIGHTED_CATEGORIES: readonly WeightedEntry<{ category: number; color: string }>[] = [
  { value: { category: 0, color: '#e9d8a6' }, weight: 7 },
  { value: { category: 1, color: '#ee9b00' }, weight: 3 },
  { value: { category: 2, color: '#94d2bd' }, weight: 2 },
  { value: { category: 3, color: '#ca6702' }, weight: 1 },
];

const WEIGHTED_CATEGORY_WEIGHTS = WEIGHTED_CATEGORIES.map((entry) => entry.weight);
const WITHOUT_REPLACEMENT_BUCKETS = Array.from({ length: 12 }, (_, index) => index);

const STREAM_COLORS = [
  '#e9d8a6',
  '#94d2bd',
  '#ee9b00',
  '#ca6702',
  '#0a9396',
  '#bb3e03',
  '#d9ed92',
  '#f7a072',
] as const;

export function buildRandomScene(params: Readonly<ModuleLabParams>): RandomLabSceneData {
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.random' });
  const streamCount = Math.max(1, Math.min(STREAM_LABELS.length, Math.floor(params.random.streamCount)));
  const sampleCount = Math.max(1, Math.min(5000, Math.floor(params.random.sampleCount)));
  const distribution = params.random.distribution;

  const streams = STREAM_LABELS.slice(0, streamCount).map((label, streamIndex) => {
    const seed = root.seedFor(label);
    const stream = root.stream(label);
    const valueStream = root.stream(`${label}.preview-values`);
    const firstValues = Array.from({ length: 5 }, () => valueStream.next());
    const histogram = Array.from({ length: 12 }, () => 0);
    const points: RandomLabPoint[] = [];
    let replacementBag: number[] = [];

    for (let i = 0; i < sampleCount; i++) {
      if (replacementBag.length === 0 && distribution === 'withoutReplacement') {
        replacementBag = sampleWithoutReplacement(stream, WITHOUT_REPLACEMENT_BUCKETS, WITHOUT_REPLACEMENT_BUCKETS.length);
      }
      const sample = sampleValue(params, stream, i, replacementBag);
      const bucket = Math.max(0, Math.min(histogram.length - 1, Math.floor(sample.value * histogram.length)));
      histogram[bucket] = (histogram[bucket] ?? 0) + 1;
      points.push({
        x: stream.next(),
        y: sample.value,
        radius: params.random.pointRadius * sample.radiusScale,
        color: sample.color ?? STREAM_COLORS[streamIndex % STREAM_COLORS.length] ?? '#e9d8a6',
        category: sample.category,
      });
    }

    return { label, seed, firstValues, histogram, points };
  });

  return { masterSeed: root.masterSeed, distribution, streams };
}

function sampleValue(
  params: Readonly<ModuleLabParams>,
  stream: RandomStream,
  index: number,
  replacementBag: number[],
): { value: number; radiusScale: number; color?: string; category: number } {
  const { distribution } = params.random;
  switch (distribution) {
    case 'uniform':
      return { value: stream.next(), radiusScale: 1, category: 0 };
    case 'gaussian':
      return {
        value: clamp01(0.5 + normal(stream, { stdDev: Math.max(0.01, params.random.gaussianStdDev) })),
        radiusScale: 1,
        category: 0,
      };
    case 'triangular':
      return {
        value: triangular(stream, { min: 0, max: 1, mode: clamp01(params.random.triangularMode) }),
        radiusScale: 1,
        category: 0,
      };
    case 'power':
      return {
        value: power(stream, { exponent: Math.max(0.05, params.random.powerExponent) }),
        radiusScale: 0.85,
        category: 0,
      };
    case 'exponential':
      return {
        value: clamp01(exponential(stream, { lambda: Math.max(0.05, params.random.exponentialLambda) }) / 2.2),
        radiusScale: 0.8,
        category: 0,
      };
    case 'logNormal':
      return {
        value: clamp01(logNormal(stream, {
          mean: params.random.logNormalMean,
          stdDev: Math.max(0.01, params.random.logNormalStdDev),
        }) / 2.6),
        radiusScale: 0.9,
        category: 0,
      };
    case 'weighted': {
      const category = weightedIndex(stream, WEIGHTED_CATEGORY_WEIGHTS);
      const selected = WEIGHTED_CATEGORIES[category]?.value ?? WEIGHTED_CATEGORIES[0]?.value;
      if (!selected) return { value: stream.next(), radiusScale: 1, category: 0 };
      return {
        value: clamp01((selected.category + 0.5 + stream.float(-0.18, 0.18)) / WEIGHTED_CATEGORIES.length),
        radiusScale: 0.85 + selected.category * 0.18,
        color: selected.color,
        category: selected.category,
      };
    }
    case 'categorical': {
      const selected = categorical(stream, WEIGHTED_CATEGORIES);
      return {
        value: clamp01((selected.category + 0.5 + stream.float(-0.12, 0.12)) / WEIGHTED_CATEGORIES.length),
        radiusScale: 0.85 + selected.category * 0.18,
        color: selected.color,
        category: selected.category,
      };
    }
    case 'withoutReplacement': {
      const bucket = replacementBag.shift() ?? 0;
      return {
        value: clamp01((bucket + 0.5) / WITHOUT_REPLACEMENT_BUCKETS.length),
        radiusScale: 0.75 + (bucket % 4) * 0.12,
        color: STREAM_COLORS[bucket % STREAM_COLORS.length],
        category: bucket,
      };
    }
    case 'forked': {
      const local = stream.fork(`sample-${index}`);
      return {
        value: local.next(),
        radiusScale: 0.7 + local.next() * 1.1,
        color: STREAM_COLORS[local.int(0, STREAM_COLORS.length - 1)],
        category: local.int(0, 3),
      };
    }
  }
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}
