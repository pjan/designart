import type { Rgba01 } from '$lib/color';
import type { Vec2 } from '$lib/geometry';
import type { RngLike } from '$lib/random';
import type { ScalarField } from '$lib/scalarfield';

export interface RgbaBuffer {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

export type RasterEdgeMode = 'transparent' | 'clamp' | 'wrap' | 'mirror';
export type RasterInterpolation = 'nearest' | 'bilinear';

export interface RasterSampleOptions {
  readonly edge?: RasterEdgeMode;
  readonly interpolation?: RasterInterpolation;
}

export type RasterBlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'burn'
  | 'dodge'
  | 'add'
  | 'subtract'
  | 'difference'
  | 'darken'
  | 'lighten'
  | 'hardLight'
  | 'softLight';

export interface RasterVectorField {
  sample(x: number, y: number): Vec2;
}

export interface RasterRuntime {
  readonly rng?: RngLike;
}

export interface RasterPassStats {
  readonly width: number;
  readonly height: number;
  readonly nonEmptyPixels: number;
  readonly changedPixels: number;
  readonly meanLuminance: number;
  readonly minAlpha: number;
  readonly maxAlpha: number;
}

export interface RasterGradientBuffer {
  readonly width: number;
  readonly height: number;
  readonly dx: Float32Array;
  readonly dy: Float32Array;
  readonly magnitude: Float32Array;
}

export interface RasterChunk {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ApplyDisplacementOptions extends RasterSampleOptions {
  readonly field: RasterVectorField | ((x: number, y: number) => Vec2);
  readonly amount?: number;
}

export interface NoiseDisplacementOptions extends RasterSampleOptions {
  readonly noise: (x: number, y: number) => number;
  readonly amplitude: number;
  readonly frequency?: number;
  readonly angle?: number;
}

export interface CurlDisplacementOptions extends RasterSampleOptions {
  readonly noise: (x: number, y: number) => number;
  readonly amplitude: number;
  readonly epsilon?: number;
  readonly frequency?: number;
}

export interface RasterAttractor {
  readonly x: number;
  readonly y: number;
  readonly strength: number;
  readonly radius?: number;
  readonly falloff?: 'linear' | 'smoothstep' | 'inverse' | 'inverseSquare';
}

export interface AttractorDisplacementOptions extends RasterSampleOptions {
  readonly attractors: readonly RasterAttractor[];
  readonly maxDisplacement?: number;
}

export interface LensDisplacementOptions extends RasterSampleOptions {
  readonly center: Vec2;
  readonly radius: number;
  readonly strength: number;
  readonly kind?: 'pinch' | 'bulge' | 'barrel' | 'twirl';
}

export interface WaveDisplacementOptions extends RasterSampleOptions {
  readonly amplitude: number;
  readonly wavelength: number;
  readonly angle?: number;
  readonly phase?: number;
}

export interface ScanPassDisplacementOptions extends RasterSampleOptions {
  readonly direction: 'x' | 'y';
  readonly amount: number | ((lineIndex: number) => number);
  readonly every?: number;
}

export interface ChannelOffset {
  readonly x: number;
  readonly y: number;
}

export interface ApplyChannelOffsetOptions extends RasterSampleOptions {
  readonly red?: ChannelOffset;
  readonly green?: ChannelOffset;
  readonly blue?: ChannelOffset;
  readonly alpha?: ChannelOffset;
}

export interface ApplyRgbSplitOptions extends RasterSampleOptions {
  readonly amount: number;
  readonly angle?: number;
  readonly preserveAlpha?: boolean;
}

export interface CopyOffsetFeedbackPass {
  readonly offset: Vec2;
  readonly opacity?: number;
  readonly blendMode?: RasterBlendMode;
  readonly edge?: RasterEdgeMode;
}

export interface CopyOffsetFeedbackOptions {
  readonly passes: readonly CopyOffsetFeedbackPass[];
  readonly decay?: number;
}

export type PixelSortAxis = 'x' | 'y';
export type PixelSortKey = 'luminance' | 'red' | 'green' | 'blue' | 'alpha' | 'hue' | 'saturation';
export type PixelSortDirection = 'ascending' | 'descending';

export interface PixelSortMask {
  sample(x: number, y: number): number;
}

export interface ApplyPixelSortOptions {
  readonly axis: PixelSortAxis;
  readonly key?: PixelSortKey;
  readonly direction?: PixelSortDirection;
  readonly threshold?: readonly [min: number, max: number];
  readonly mask?: PixelSortMask;
  readonly minRunLength?: number;
  readonly maxRunLength?: number;
}

export interface PixelateOptions {
  readonly blockSize: number;
  readonly mode?: 'nearest' | 'average';
}

export interface PosterizeOptions {
  readonly levels: number;
  readonly channels?: readonly ('r' | 'g' | 'b' | 'a')[];
}

export interface BlurApproxOptions {
  readonly radius: number;
  readonly passes?: number;
  readonly edge?: RasterEdgeMode;
}

export type MorphologyOperation = 'erode' | 'dilate' | 'open' | 'close';
export type MorphologyChannel = 'alpha' | 'luminance';

export interface MorphologyOptions {
  readonly operation: MorphologyOperation;
  readonly channel?: MorphologyChannel;
  readonly radius: number;
  readonly edge?: RasterEdgeMode;
}

export interface ErosionWearOptions {
  readonly field: (x: number, y: number) => number;
  readonly threshold: number;
  readonly fade?: number;
  readonly affect?: 'alpha' | 'luminance' | 'both';
}

export interface VoronoiRasterSite {
  readonly x: number;
  readonly y: number;
  readonly color?: Rgba01;
}

export interface VoronoiRasterOptions {
  readonly sites: readonly VoronoiRasterSite[];
  readonly mode?: 'siteColor' | 'averageCellColor' | 'cellId';
  readonly edgeColor?: Rgba01;
  readonly edgeWidth?: number;
}

export type RasterScalarChannel = 'luminance' | 'red' | 'green' | 'blue' | 'alpha';

export interface RasterScalarAdapterOptions {
  readonly channel?: RasterScalarChannel;
  readonly normalize?: boolean;
}

export interface SobelOptions {
  readonly channel?: RasterScalarChannel;
  readonly edge?: RasterEdgeMode;
}

export interface ChunkedRasterPassOptions {
  readonly chunkWidth: number;
  readonly chunkHeight: number;
}

export type RasterChunkPassFn = (
  input: RgbaBuffer,
  output: RgbaBuffer,
  chunk: RasterChunk,
) => void;

export type RasterScalarField = ScalarField;
