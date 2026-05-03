import type { WeightedEntry } from '$lib/random';

export type HexColor = `#${string}`;

export type Rgb01 = readonly [r: number, g: number, b: number];
export type Rgb255 = readonly [r: number, g: number, b: number];
export type Rgba01 = readonly [r: number, g: number, b: number, a: number];

export type Hsl01 = readonly [h: number, s: number, l: number];
export type Hsv01 = readonly [h: number, s: number, v: number];

export interface Hsl360 {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

export interface Hsv360 {
  readonly h: number;
  readonly s: number;
  readonly v: number;
}

export interface LabColor {
  readonly L: number;
  readonly a: number;
  readonly b: number;
}

export interface LchColor {
  readonly L: number;
  readonly C: number;
  readonly H: number;
}

export type OklabColor = readonly [L: number, a: number, b: number];
export type OklchColor = readonly [L: number, C: number, H: number];

export type ColorSpace =
  | 'hex'
  | 'srgb'
  | 'srgb255'
  | 'hsl'
  | 'hsv'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch';

export type ColorValue =
  | { readonly space: 'hex'; readonly value: HexColor }
  | { readonly space: 'srgb'; readonly value: Rgb01 }
  | { readonly space: 'srgb255'; readonly value: Rgb255 }
  | { readonly space: 'hsl'; readonly value: Hsl01 }
  | { readonly space: 'hsv'; readonly value: Hsv01 }
  | { readonly space: 'lab'; readonly value: LabColor }
  | { readonly space: 'lch'; readonly value: LchColor }
  | { readonly space: 'oklab'; readonly value: OklabColor }
  | { readonly space: 'oklch'; readonly value: OklchColor };

export type PaletteRole =
  | 'paper'
  | 'ink'
  | 'background'
  | 'foreground'
  | 'fill'
  | 'line'
  | 'stroke'
  | 'base'
  | 'accent'
  | 'highlight'
  | 'shadow'
  | 'texture'
  | 'ui';

export type PaletteRoleMap<TColor = HexColor> = Partial<Record<PaletteRole, TColor | readonly TColor[]>>;

export interface PaletteDefinition<TColor = HexColor> {
  readonly key: string;
  readonly name: string;
  readonly colors: readonly WeightedEntry<TColor>[];
  readonly roles?: PaletteRoleMap<TColor>;
  readonly tags?: readonly string[];
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface ResolvedPalette<TColor = HexColor> {
  readonly key: string;
  readonly name: string;
  readonly roles: PaletteRoleMap<TColor>;
  readonly primary: readonly TColor[];
  readonly secondary: readonly TColor[];
  readonly accents: readonly TColor[];
}

export type ColorInterpolationSpace = 'srgb' | 'linear-srgb' | 'hsl' | 'lab' | 'lch' | 'oklab' | 'oklch';
export type HueInterpolation = 'shorter' | 'longer' | 'increasing' | 'decreasing' | 'raw';

export interface InterpolationOptions {
  readonly space?: ColorInterpolationSpace;
  readonly hue?: HueInterpolation;
  readonly clamp?: boolean;
}

export interface ColorScaleStop<TColor = HexColor> {
  readonly t: number;
  readonly color: TColor;
}

export interface ColorScale<TColor = HexColor> {
  readonly stops: readonly ColorScaleStop<TColor>[];
  readonly space: ColorInterpolationSpace;
  readonly hue?: HueInterpolation;
  readonly clamp?: boolean;
}

export type PaletteHarmony =
  | 'monochrome'
  | 'analogous'
  | 'complementary'
  | 'splitComplementary'
  | 'triadic'
  | 'tetradic'
  | 'achromatic';

export interface PaletteVariantConfig {
  readonly count: number;
  readonly harmony?: PaletteHarmony;
  readonly hueJitter?: number;
  readonly saturationJitter?: number;
  readonly lightnessJitter?: number;
  readonly minContrast?: number;
  readonly space?: 'hsl' | 'oklch' | 'lch';
}

export interface CosinePaletteConfig {
  readonly a: Rgb01;
  readonly b: Rgb01;
  readonly c: Rgb01;
  readonly d: Rgb01;
}

export interface HslDistanceWeights {
  readonly h?: number;
  readonly s?: number;
  readonly l?: number;
}

export interface NearestColorOptions {
  readonly space?: 'srgb' | 'hsl' | 'lab' | 'lch' | 'oklab' | 'oklch';
  readonly count?: number;
  readonly hslWeights?: HslDistanceWeights;
}

export interface OklchRampConfig {
  readonly hue: number;
  readonly chroma: number;
  readonly fromLightness: number;
  readonly toLightness: number;
  readonly count: number;
}

export interface NeutralRampConfig {
  readonly from: number;
  readonly to: number;
  readonly count: number;
}

