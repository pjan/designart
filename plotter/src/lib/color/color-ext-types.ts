import type { HexColor, PaletteRole } from './types.ts';

export type ColorComparisonSpace = 'hsl' | 'hsv' | 'lab' | 'oklch';
export type PigmentMixSpace = 'lab' | 'oklab';

export interface PigmentDefinition {
  readonly id: string;
  readonly name: string;
  readonly hex: HexColor;
  readonly source?: string;
  readonly role?: PaletteRole;
}

export interface PigmentMapOptions {
  readonly table?: readonly PigmentDefinition[];
  readonly mixSpace?: PigmentMixSpace;
  readonly whiteAmount?: number;
  readonly blackAmount?: number;
}

export interface ColorJitterOptions {
  readonly space?: ColorComparisonSpace;
  readonly hue?: number;
  readonly saturation?: number;
  readonly lightness?: number;
  readonly chroma?: number;
  readonly alpha?: number;
  readonly clampGamut?: boolean;
}

export interface PaletteCatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly source?: string;
  readonly license?: string;
  readonly tags?: readonly string[];
  readonly weight?: number;
  readonly roles?: Partial<Record<PaletteRole, readonly HexColor[]>>;
  readonly swatches: readonly HexColor[];
}

export interface PaletteCatalog {
  readonly entries: readonly PaletteCatalogEntry[];
}

export interface PackedGridPalette {
  readonly colors: readonly HexColor[];
  readonly columns: number;
  readonly rows: number;
}

export interface ColorNearEqualOptions {
  readonly tolerance?: number;
  readonly space?: ColorComparisonSpace;
}
