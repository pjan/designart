import type { HexColor, Hsl01, Rgb01, Rgba01 } from '$lib/color';
import type { AABB, Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';
import type { RasterBlendMode, RgbaBuffer } from '$lib/rasterfx';
import type { ScalarField } from '$lib/scalarfield';

export type { RgbaBuffer } from '$lib/rasterfx';

export interface MaterialRuntime {
  readonly rng: RandomStream;
  readonly scalar?: ScalarField;
}

export type MaterialColor = HexColor | string | Rgb01 | Rgba01 | Hsl01;

export interface MaterialColorJitter {
  readonly hue?: number;
  readonly saturation?: number;
  readonly lightness?: number;
  readonly alpha?: number;
}

export type MaterialMaskKind =
  | 'constant'
  | 'radial'
  | 'linear'
  | 'noise'
  | 'raster';

export interface MaterialMask {
  readonly kind: MaterialMaskKind;
  sample(x: number, y: number): number;
}

export interface RasterMaterialMask {
  readonly kind: 'raster';
  readonly width: number;
  readonly height: number;
  readonly bounds: AABB;
  readonly values: Float32Array;
  sample(x: number, y: number): number;
}

export interface MaskRasterOptions {
  readonly width: number;
  readonly height: number;
  readonly bounds: AABB;
}

export type MaterialMarkKind =
  | 'dot'
  | 'ellipse'
  | 'ring'
  | 'line'
  | 'scratch'
  | 'streak'
  | 'washBlob'
  | 'particleTrail';

export type MaterialBlendMode = RasterBlendMode;

export interface BaseMaterialMark {
  readonly kind: MaterialMarkKind;
  readonly opacity: number;
  readonly color?: MaterialColor;
  readonly blendMode?: MaterialBlendMode;
}

export interface DotMaterialMark extends BaseMaterialMark {
  readonly kind: 'dot';
  readonly center: Vec2;
  readonly radius: number;
}

export interface EllipseMaterialMark extends BaseMaterialMark {
  readonly kind: 'ellipse';
  readonly center: Vec2;
  readonly rx: number;
  readonly ry: number;
  readonly rotation?: number;
}

export interface RingMaterialMark extends BaseMaterialMark {
  readonly kind: 'ring';
  readonly center: Vec2;
  readonly rx: number;
  readonly ry: number;
  readonly strokeWidth: number;
  readonly rotation?: number;
}

export interface LineMaterialMark extends BaseMaterialMark {
  readonly kind: 'line' | 'scratch' | 'streak';
  readonly a: Vec2;
  readonly b: Vec2;
  readonly width: number;
}

export interface WashBlobMaterialMark extends BaseMaterialMark {
  readonly kind: 'washBlob';
  readonly center: Vec2;
  readonly radius: number;
  readonly softness: number;
}

export interface ParticleTrailMaterialMark extends BaseMaterialMark {
  readonly kind: 'particleTrail';
  readonly points: readonly Vec2[];
  readonly radius: number;
  readonly fade?: readonly [startOpacity: number, endOpacity: number];
}

export type MaterialMark =
  | DotMaterialMark
  | EllipseMaterialMark
  | RingMaterialMark
  | LineMaterialMark
  | WashBlobMaterialMark
  | ParticleTrailMaterialMark;

export type MaterialTransformKind =
  | 'grain'
  | 'filmGrain'
  | 'luminanceSpeckle'
  | 'mezzotint'
  | 'textureOverlay'
  | 'colorRamp'
  | 'canvasWeave'
  | 'vignette'
  | 'emboss'
  | 'bokashiGradient'
  | 'scanlines'
  | 'registrationOffset'
  | 'halftone'
  | 'dither'
  | 'glaze'
  | 'neighborWash';

export interface MaterialTransformConfig<TOptions = unknown> {
  readonly kind: MaterialTransformKind;
  readonly options: TOptions;
}

export interface MaterialTextureOverlayConfig {
  readonly texture: RgbaBuffer;
  readonly opacity: number;
  readonly blendMode?: MaterialBlendMode;
  readonly scale?: number;
  readonly offset?: Vec2;
  readonly wrap?: 'clamp' | 'repeat' | 'mirror';
}

export interface MaterialLayerRecipe {
  readonly id: string;
  readonly opacity: number;
  readonly blendMode: MaterialBlendMode;
  readonly mask?: MaterialMask;
  readonly transforms?: readonly MaterialTransformConfig[];
  readonly marks?: readonly MaterialMark[];
}

export interface MaterialNoiseStats {
  readonly min: number;
  readonly max: number;
  readonly mean: number;
}

export interface MaterialNoiseCache {
  readonly byTension: Map<number, MaterialNoiseStats>;
  readonly byScale: Map<number, MaterialNoiseStats>;
  readonly byKey: Map<string, MaterialNoiseStats>;
}

export interface DirectionalLightnessOffsets<TLabel extends string = string> {
  readonly labels: Readonly<Record<TLabel, number>>;
  readonly fallback?: number;
}

export interface MaterialItemContext<TLabel extends string = string> {
  readonly id: string | number;
  readonly centroid: Vec2;
  readonly bounds: AABB;
  readonly label?: TLabel;
  readonly tangent?: Vec2;
}

export interface ResolvedSurfaceMaterial {
  readonly primaryHsl: Hsl01;
  readonly alternateHsl?: Hsl01;
  readonly lineHsl?: Hsl01;
  readonly backgroundHsl?: Hsl01;
  readonly localSeed: number;
  readonly detailMode?: 'normal' | 'skipFill' | 'highTexture';
}

export interface GrainOptions {
  readonly amount: number;
  readonly monochrome?: boolean;
  readonly luminanceBias?: number;
}

export interface FilmGrainOptions extends GrainOptions {
  readonly blockSize?: number;
  readonly clusterAmount?: number;
}

export type MaterialDitherKind =
  | 'threshold'
  | 'bayer2'
  | 'bayer4'
  | 'bayer8'
  | 'blueNoise'
  | 'floydSteinberg';

export type MaterialPrintChannel = 'r' | 'g' | 'b' | 'c' | 'm' | 'y' | 'k';

export interface RisoLayerRecipe {
  readonly channel: MaterialPrintChannel;
  readonly color: MaterialColor;
  readonly opacity: number;
  readonly registrationOffset?: Vec2;
  readonly halftone?: {
    readonly cellSize: number;
    readonly angle?: number;
    readonly blend?: number;
  };
  readonly dither?: MaterialDitherKind;
}

export interface MaterialDrybrushOptions {
  readonly paperHeightField?: ScalarField;
  readonly drybrushThreshold?: number;
  readonly drybrushSoftness?: number;
}

export type MaterialPresetKind =
  | 'paperGrain'
  | 'canvasWeave'
  | 'filmGrain'
  | 'wornPrint'
  | 'concrete'
  | 'risograph'
  | 'watercolorWash'
  | 'mezzotint'
  | 'cyanotype'
  | 'scanlines';

export interface MaterialPreset {
  readonly kind: MaterialPresetKind;
  readonly transforms: readonly MaterialTransformConfig[];
  readonly marks?: readonly MaterialMark[];
}

export type MaterialCatalogStatus =
  | 'IMPLEMENTED'
  | 'LIGHT_EXTENSION'
  | 'HEAVY_EXTENSION'
  | 'OWNER_EXTERNAL';

export interface MaterialCatalogEntry {
  readonly id: string;
  readonly status: MaterialCatalogStatus;
  readonly owner?: string;
  readonly note: string;
}

export interface PencilLineOptions {
  readonly density?: number;
  readonly radius?: number;
  readonly jitter?: number;
  readonly opacity?: number;
  readonly pressureVariation?: number;
}

export interface CrayonLineOptions extends PencilLineOptions {
  readonly waxGapProbability?: number;
  readonly edgeRoughness?: number;
}

export interface CrosshatchGrainOptions {
  readonly angle?: number;
  readonly spacing?: number;
  readonly amount?: number;
  readonly noiseAmount?: number;
  readonly secondAngle?: number;
  readonly mask?: MaterialMask;
}

export interface SandDotBatch {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly radius: Float32Array;
  readonly alpha: Float32Array;
  readonly count: number;
}

/**
 * Float-precision accumulation buffer for sand-dot deposition.
 *
 * Critical: RgbaBuffer (Uint8ClampedArray) CANNOT work for sand-dot accumulation.
 * At alpha ~0.001, the value 0.001*255 ≈ 0.255 clamps to 0 in 8-bit, making dots
 * invisible. This buffer uses Float32Array for accumulation with premultiplied alpha
 * compositing. Convert to RgbaBuffer only at final export via sandBufferToRgba().
 *
 * Memory: 2000×2000 × 4 channels × 4 bytes = 64MB. For larger canvases, consider
 * tiled rendering or reduced resolution.
 */
export interface SandAccumulationBuffer {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array; // RGBA premultiplied, length = width * height * 4
}

export interface SandDotOptions {
  readonly count: number;
  readonly radius?: number;
  readonly radiusJitter?: number;
  readonly spread?: number;
  readonly alpha?: number;
  readonly ordered?: boolean;
  readonly gamma?: number;
}

export interface PaintSandOptions {
  readonly color: MaterialColor;
  readonly alpha?: number;
  readonly radius?: number;
}
