import { sdfForShape } from '$lib/geometry';
import {
  compileFormulaExpression,
  finiteFormulaNumber,
  FORMULA_MATH_ARG_NAMES,
  FORMULA_MATH_ARG_VALUES,
  type CompiledFormulaExpression,
} from '$lib/math';
import { createRandomStream, deriveSeed, normalizeSeed, type RandomStream } from '$lib/random';
import { PerlinNoise, ValueNoise3D } from './noise.ts';
import type {
  AngularGradientFieldConfig,
  CompositeFieldConfig,
  CoordinateFrame,
  DistanceFieldConfig,
  FalloffCurve,
  FormulaFieldConfig,
  LinearGradientFieldConfig,
  NoiseFieldConfig,
  RadialGradientFieldConfig,
  RasterScalarFieldData,
  RasterFieldConfig,
  SampleOptions,
  ScalarField,
  ScalarFieldConfig,
  ScalarFieldConfigRef,
  ScalarFieldRuntime,
  ScalarSampler,
  ScalarValueTransform,
  SdfFieldConfig,
  TransformFieldConfig,
} from './types.ts';

const FORMULA_EVALUATOR_VERSION = 1;

const SCALAR_FORMULA_ARG_NAMES = [
  'x',
  'y',
  'z',
  'noise',
  'dist',
  'field',
  'sampler',
  ...FORMULA_MATH_ARG_NAMES,
] as const;

const formulaCache = new Map<string, CompiledFormulaExpression | null>();

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smootherstep(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

function applyFalloff(value: number, falloff: FalloffCurve | undefined): number {
  const t = clamp01(value);
  switch (falloff) {
    case 'smoothstep':
      return smoothstep(t);
    case 'smootherstep':
      return smootherstep(t);
    case 'exponential':
      return t * t;
    case 'inverse':
      return 1 - t;
    case 'linear':
    case undefined:
      return t;
  }
}

function withFrame(sample: ScalarSampler, frame?: CoordinateFrame): ScalarSampler {
  if (!frame) return sample;
  const scaleX = frame.scaleX ?? frame.scale ?? 1;
  const scaleY = frame.scaleY ?? frame.scale ?? 1;
  const offsetX = frame.offsetX ?? 0;
  const offsetY = frame.offsetY ?? 0;
  const offsetZ = frame.offsetZ ?? 0;
  const rotation = frame.rotation ?? 0;
  const cos = Math.cos(-rotation);
  const sin = Math.sin(-rotation);
  return (x, y, z = 0) => {
    const ox = x + offsetX;
    const oy = y + offsetY;
    const rx = ox * cos - oy * sin;
    const ry = ox * sin + oy * cos;
    return sample(rx * scaleX, ry * scaleY, z + offsetZ);
  };
}

function makeField(
  sample: ScalarSampler,
  metadata: ScalarField['metadata'],
  frame?: CoordinateFrame,
  domain?: ScalarField['domain'],
): ScalarField {
  return {
    sample: withFrame(sample, frame),
    metadata,
    domain,
  };
}

function resolveRuntimeRandom(config: NoiseFieldConfig, runtime?: ScalarFieldRuntime): RandomStream {
  if (runtime?.random) {
    return runtime.random.fork(config.id ?? `${config.noiseType}.noise`);
  }
  return createRandomStream(config.seed ?? 0, config.id ?? `${config.noiseType}.noise`);
}

function createWhiteNoiseSampler(seed: number): ScalarSampler {
  return (x, y, z = 0) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    return (deriveSeed(seed, `${xi}:${yi}:${zi}`) >>> 0) / 0x1_0000_0000;
  };
}

function createNoiseField(config: NoiseFieldConfig, runtime?: ScalarFieldRuntime): ScalarField {
  const amplitude = config.amplitude ?? 1;
  const frequency = config.frequency ?? 1;
  const zOffset = config.z ?? 0;
  const seed = normalizeSeed(config.seed ?? runtime?.random?.seed ?? 0);

  if (config.noiseType === 'white') {
    const sampler = createWhiteNoiseSampler(seed);
    return makeField(
      (x, y, z = 0) => sampler(x * frequency, y * frequency, z + zOffset) * amplitude,
      {
        kind: 'noise',
        rangeKind: 'unit',
        range: { min: 0, max: amplitude },
        seed,
        label: config.id ?? 'whiteNoise',
      },
      config.frame,
    );
  }

  if (config.noiseType === 'value') {
    const noise = new ValueNoise3D(resolveRuntimeRandom(config, runtime));
    const unitSampler = (x: number, y: number, z = 0) =>
      noise.sample(x * frequency, y * frequency, z + zOffset);
    const sampler = config.outputRange === 'signedUnit'
      ? (x: number, y: number, z = 0) => (unitSampler(x, y, z) * 2 - 1) * amplitude
      : (x: number, y: number, z = 0) => unitSampler(x, y, z) * amplitude;
    return makeField(
      sampler,
      {
        kind: 'noise',
        rangeKind: config.outputRange === 'signedUnit' ? 'signedUnit' : 'unit',
        range: config.outputRange === 'signedUnit'
          ? { min: -amplitude, max: amplitude }
          : { min: 0, max: amplitude },
        seed,
        label: config.id ?? 'valueNoise',
      },
      config.frame,
    );
  }

  if (config.noiseType === 'perlin' || config.noiseType === 'improvedPerlin') {
    const noise = new PerlinNoise(resolveRuntimeRandom(config, runtime));
    const unitSampler = (x: number, y: number) => noise.noise(x * frequency, y * frequency);
    const sampler = config.outputRange === 'signedUnit'
      ? (x: number, y: number) => (unitSampler(x, y) * 2 - 1) * amplitude
      : (x: number, y: number) => unitSampler(x, y) * amplitude;
    return makeField(
      sampler,
      {
        kind: 'noise',
        rangeKind: config.outputRange === 'signedUnit' ? 'signedUnit' : 'unit',
        range: config.outputRange === 'signedUnit'
          ? { min: -amplitude, max: amplitude }
          : { min: 0, max: amplitude },
        seed,
        label: config.id ?? config.noiseType,
      },
      config.frame,
    );
  }

  throw new Error(`Noise type "${config.noiseType}" is not implemented yet`);
}

function createLinearGradient(config: LinearGradientFieldConfig): ScalarField {
  const dx = config.to.x - config.from.x;
  const dy = config.to.y - config.from.y;
  const denom = dx * dx + dy * dy;
  const fromValue = config.fromValue ?? 0;
  const toValue = config.toValue ?? 1;
  return makeField(
    (x, y) => {
      const t = denom === 0 ? 0 : ((x - config.from.x) * dx + (y - config.from.y) * dy) / denom;
      return fromValue + (toValue - fromValue) * clamp01(t);
    },
    {
      kind: 'gradient',
      rangeKind: 'unknown',
      range: { min: Math.min(fromValue, toValue), max: Math.max(fromValue, toValue) },
      label: config.id ?? 'linearGradient',
    },
    config.frame,
  );
}

function createRadialGradient(config: RadialGradientFieldConfig): ScalarField {
  const innerValue = config.innerValue ?? 0;
  const outerValue = config.outerValue ?? 1;
  const radius = Math.max(Number.EPSILON, config.radius);
  return makeField(
    (x, y) => {
      const dx = x - config.center.x;
      const dy = y - config.center.y;
      const t = applyFalloff(Math.sqrt(dx * dx + dy * dy) / radius, config.falloff);
      return innerValue + (outerValue - innerValue) * t;
    },
    {
      kind: 'gradient',
      rangeKind: 'unknown',
      range: { min: Math.min(innerValue, outerValue), max: Math.max(innerValue, outerValue) },
      label: config.id ?? 'radialGradient',
    },
    config.frame,
  );
}

function createAngularGradient(config: AngularGradientFieldConfig): ScalarField {
  const startAngle = config.startAngle ?? 0;
  const turns = config.turns ?? 1;
  return makeField(
    (x, y) => {
      const angle = Math.atan2(y - config.center.y, x - config.center.x) - startAngle;
      return (((angle / (Math.PI * 2)) * turns) % 1 + 1) % 1;
    },
    {
      kind: 'gradient',
      rangeKind: 'unit',
      range: { min: 0, max: 1 },
      label: config.id ?? 'angularGradient',
    },
    config.frame,
  );
}

function createDistanceField(config: DistanceFieldConfig): ScalarField {
  return makeField(
    (x, y) => {
      const dx = x - config.point.x;
      const dy = y - config.point.y;
      const raw = Math.sqrt(dx * dx + dy * dy);
      const normalized = config.normalizeBy ? raw / config.normalizeBy : raw;
      return config.invert ? 1 - normalized : normalized;
    },
    {
      kind: 'distance',
      rangeKind: config.normalizeBy ? 'unit' : 'unbounded',
      range: config.normalizeBy ? { min: 0, max: 1 } : undefined,
      label: config.id ?? 'distance',
    },
    config.frame,
  );
}

function resolveSource(
  source: ScalarFieldConfig | ScalarFieldConfigRef,
  runtime?: ScalarFieldRuntime,
): ScalarField {
  if (source.type === 'ref') {
    const field = runtime?.fields?.get(source.id);
    if (!field) {
      throw new Error(`Scalar field reference "${source.id}" could not be resolved`);
    }
    return field;
  }
  return createScalarField(source, runtime);
}

function applyTransform(value: number, transform: ScalarValueTransform): number {
  switch (transform.type) {
    case 'remap': {
      const span = transform.from.max - transform.from.min;
      const t = span === 0 ? 0 : (value - transform.from.min) / span;
      const mapped = transform.to.min + (transform.to.max - transform.to.min) * t;
      if (!transform.clamp) return mapped;
      return Math.max(Math.min(transform.to.min, transform.to.max), Math.min(Math.max(transform.to.min, transform.to.max), mapped));
    }
    case 'clamp':
      return Math.max(transform.min, Math.min(transform.max, value));
    case 'saturate':
      return clamp01(value);
    case 'invert':
      return (transform.around ?? 1) - value;
    case 'abs':
      return Math.abs(value);
    case 'pow':
      return Math.pow(value, transform.exponent);
    case 'gamma':
      return Math.pow(value, 1 / transform.gamma);
    case 'bias':
      return value + transform.amount;
    case 'gain':
      return value * transform.amount;
    case 'contrast': {
      const pivot = transform.pivot ?? 0.5;
      return pivot + (value - pivot) * transform.amount;
    }
    case 'posterize': {
      const steps = Math.max(1, Math.floor(transform.steps));
      return Math.round(value * steps) / steps;
    }
    case 'threshold':
      return value < transform.threshold ? (transform.low ?? 0) : (transform.high ?? 1);
    case 'smoothstep':
      return smoothstep((value - transform.edge0) / (transform.edge1 - transform.edge0));
    case 'smootherstep':
      return smootherstep((value - transform.edge0) / (transform.edge1 - transform.edge0));
  }
}

function createTransformField(config: TransformFieldConfig, runtime?: ScalarFieldRuntime): ScalarField {
  const source = resolveSource(config.source, runtime);
  return makeField(
    (x, y, z) => config.transforms.reduce(
      (value, transform) => applyTransform(value, transform),
      source.sample(x, y, z),
    ),
    {
      kind: 'transform',
      rangeKind: 'unknown',
      label: config.id ?? 'transform',
    },
    config.frame,
    source.domain,
  );
}

function createCompositeField(config: CompositeFieldConfig, runtime?: ScalarFieldRuntime): ScalarField {
  const sources = config.sources.map((source) => resolveSource(source, runtime));
  if (sources.length === 0) {
    throw new Error('Composite scalar field requires at least one source');
  }
  return makeField(
    (x, y, z) => {
      const values = sources.map((source) => source.sample(x, y, z));
      const first = values[0] ?? 0;
      switch (config.op) {
        case 'add':
          return values.reduce((sum, value, index) => sum + value * (config.weights?.[index] ?? 1), 0);
        case 'subtract':
          return values.slice(1).reduce((result, value) => result - value, first);
        case 'multiply':
          return values.reduce((result, value) => result * value, 1);
        case 'divide':
          return values.slice(1).reduce((result, value) => value === 0 ? result : result / value, first);
        case 'min':
          return Math.min(...values);
        case 'max':
          return Math.max(...values);
        case 'mix': {
          const second = values[1] ?? first;
          const mix = typeof config.mix === 'number' ? config.mix : 0.5;
          return first + (second - first) * clamp01(mix);
        }
        case 'screen': {
          const second = values[1] ?? first;
          return 1 - (1 - first) * (1 - second);
        }
        case 'overlay': {
          const second = values[1] ?? first;
          return first < 0.5 ? 2 * first * second : 1 - 2 * (1 - first) * (1 - second);
        }
        case 'difference': {
          const second = values[1] ?? first;
          return Math.abs(first - second);
        }
        case 'smoothMin': {
          const second = values[1] ?? first;
          const k = Math.max(Number.EPSILON, config.smoothness ?? 0.1);
          const h = clamp01(0.5 + 0.5 * (second - first) / k);
          return second * h + first * (1 - h) - k * h * (1 - h);
        }
        case 'smoothMax': {
          const second = values[1] ?? first;
          const k = Math.max(Number.EPSILON, config.smoothness ?? 0.1);
          const h = clamp01(0.5 - 0.5 * (second - first) / k);
          return second * h + first * (1 - h) + k * h * (1 - h);
        }
      }
    },
    {
      kind: 'composite',
      rangeKind: 'unknown',
      label: config.id ?? 'composite',
    },
    config.frame,
  );
}

function createRasterFieldFromConfig(config: RasterFieldConfig): ScalarField {
  const values = config.values instanceof Float32Array
    ? config.values
    : Float32Array.from(config.values);
  return createRasterField(
    {
      width: config.width,
      height: config.height,
      values,
      domain: config.domain,
    },
    {
      interpolation: config.interpolation,
      boundaryMode: config.boundaryMode,
    },
  );
}

function createSdfField(config: SdfFieldConfig): ScalarField {
  const sdf = sdfForShape(config.shape);
  const output = config.output ?? 'signedDistance';
  const feather = Math.max(Number.EPSILON, config.feather ?? 1);
  const bandWidth = Math.max(Number.EPSILON, config.bandWidth ?? 1);
  return makeField(
    (x, y) => {
      const value = sdf(x, y);
      switch (output) {
        case 'insideMask':
          return clamp01(0.5 - value / feather);
        case 'outsideMask':
          return clamp01(0.5 + value / feather);
        case 'edgeBand':
          return clamp01(1 - Math.abs(value) / bandWidth);
        case 'signedDistance':
          return config.normalizeBy ? value / config.normalizeBy : value;
      }
    },
    {
      kind: 'sdf',
      rangeKind: output === 'signedDistance' ? 'signedDistance' : 'unit',
      range: output === 'signedDistance' ? undefined : { min: 0, max: 1 },
      label: config.id ?? 'sdf',
    },
    config.frame,
  );
}

function compileFormula(expression: string): CompiledFormulaExpression | null {
  return compileFormulaExpression(expression, SCALAR_FORMULA_ARG_NAMES, formulaCache);
}

function createFormulaField(config: FormulaFieldConfig, runtime?: ScalarFieldRuntime): ScalarField {
  if (config.evaluatorVersion !== undefined && config.evaluatorVersion !== FORMULA_EVALUATOR_VERSION) {
    throw new Error(`Unsupported scalar formula evaluator version ${config.evaluatorVersion}`);
  }
  const fn = compileFormula(config.expression);
  const noise = (x: number, y = 0, z = 0) => runtime?.customSamplers?.get('noise')?.(x, y, z) ?? 0;
  const dist = (x1: number, y1: number, x2: number, y2: number) =>
    Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  const field = (id: string, x: number, y: number, z = 0) => runtime?.fields?.get(id)?.sample(x, y, z) ?? 0;
  const sampler = (id: string, x: number, y: number, z = 0) =>
    runtime?.customSamplers?.get(id)?.(x, y, z) ?? 0;

  return makeField(
    (x, y, z = 0) => {
      if (!fn) return 0;
      try {
        const result = fn(
          x, y, z,
          noise, dist, field, sampler,
          ...FORMULA_MATH_ARG_VALUES,
        );
        return finiteFormulaNumber(result);
      } catch {
        return 0;
      }
    },
    {
      kind: 'formula',
      rangeKind: config.outputRange ?? 'unknown',
      label: config.id ?? 'formula',
    },
    config.frame,
  );
}

export function createScalarField(
  config: ScalarFieldConfig,
  runtime?: ScalarFieldRuntime,
): ScalarField {
  switch (config.type) {
    case 'constant':
      return makeField(
        () => config.value,
        {
          kind: 'constant',
          rangeKind: 'unknown',
          range: { min: config.value, max: config.value },
          label: config.id ?? 'constant',
        },
        config.frame,
      );
    case 'linearGradient':
      return createLinearGradient(config);
    case 'radialGradient':
      return createRadialGradient(config);
    case 'angularGradient':
      return createAngularGradient(config);
    case 'distance':
      return createDistanceField(config);
    case 'noise':
      return createNoiseField(config, runtime);
    case 'transform':
      return createTransformField(config, runtime);
    case 'composite':
      return createCompositeField(config, runtime);
    case 'raster':
      return createRasterFieldFromConfig(config);
    case 'sdf':
      return createSdfField(config);
    case 'formula':
      return createFormulaField(config, runtime);
  }
}

export function sampleField(field: ScalarField, x: number, y: number, z?: number): number {
  return field.sample(x, y, z);
}

export function samplerFromConfig(
  config: ScalarFieldConfig,
  runtime?: ScalarFieldRuntime,
): ScalarSampler {
  return createScalarField(config, runtime).sample;
}

export function sampleConfig(config: ScalarFieldConfig, x: number, y: number, z?: number): number {
  return createScalarField(config).sample(x, y, z);
}

export function mapSampler(
  field: ScalarField,
  transform: (value: number) => number,
): ScalarField {
  return {
    sample: (x, y, z) => transform(field.sample(x, y, z)),
    metadata: {
      ...field.metadata,
      rangeKind: 'unknown',
      range: undefined,
    },
    domain: field.domain,
  };
}

export function rasterizeScalarField(
  field: ScalarField,
  domain: RasterScalarFieldData['domain'],
  width: number,
  height: number,
): RasterScalarFieldData {
  const safeWidth = Math.max(1, Math.floor(width));
  const safeHeight = Math.max(1, Math.floor(height));
  const values = new Float32Array(safeWidth * safeHeight);
  let min = Infinity;
  let max = -Infinity;
  for (let row = 0; row < safeHeight; row += 1) {
    const y = safeHeight === 1
      ? domain.y + domain.height * 0.5
      : domain.y + (row / (safeHeight - 1)) * domain.height;
    for (let col = 0; col < safeWidth; col += 1) {
      const x = safeWidth === 1
        ? domain.x + domain.width * 0.5
        : domain.x + (col / (safeWidth - 1)) * domain.width;
      const value = field.sample(x, y, 0);
      values[col + row * safeWidth] = value;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return {
    width: safeWidth,
    height: safeHeight,
    values,
    domain,
    range: { min, max },
  };
}

export function sampleRaster(
  data: RasterScalarFieldData,
  x: number,
  y: number,
  options: SampleOptions = {},
): number {
  const u = (x - data.domain.x) / data.domain.width;
  const v = (y - data.domain.y) / data.domain.height;
  const boundary = options.boundaryMode ?? 'clamp';
  const wrap = (value: number): number | null => {
    switch (boundary) {
      case 'repeat':
        return ((value % 1) + 1) % 1;
      case 'mirror': {
        const repeated = ((value % 2) + 2) % 2;
        return repeated > 1 ? 2 - repeated : repeated;
      }
      case 'zero':
        return value < 0 || value > 1 ? null : value;
      case 'clamp':
        return clamp01(value);
    }
  };
  const wu = wrap(u);
  const wv = wrap(v);
  if (wu === null || wv === null) return 0;
  const px = wu * (data.width - 1);
  const py = wv * (data.height - 1);
  if ((options.interpolation ?? 'linear') === 'nearest') {
    return data.values[Math.round(px) + Math.round(py) * data.width] ?? 0;
  }
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(data.width - 1, x0 + 1);
  const y1 = Math.min(data.height - 1, y0 + 1);
  const tx = px - x0;
  const ty = py - y0;
  const a = data.values[x0 + y0 * data.width] ?? 0;
  const b = data.values[x1 + y0 * data.width] ?? a;
  const c = data.values[x0 + y1 * data.width] ?? a;
  const d = data.values[x1 + y1 * data.width] ?? c;
  const top = a + (b - a) * tx;
  const bottom = c + (d - c) * tx;
  return top + (bottom - top) * ty;
}

export function createRasterField(data: RasterScalarFieldData, options?: SampleOptions): ScalarField {
  return {
    sample: (x, y) => sampleRaster(data, x, y, options),
    metadata: {
      kind: 'raster',
      rangeKind: data.range ? 'unknown' : 'unknown',
      range: data.range,
      label: 'raster',
    },
    domain: data.domain,
  };
}
