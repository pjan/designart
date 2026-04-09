/**
 * Core domain types for Schemer.
 *
 * Import from here rather than duplicating inline type comments.
 * As more files migrate to TypeScript, extend these interfaces as needed.
 */

// ── Color ──────────────────────────────────────────────────────────────────

export interface OklchColor {
  /** Lightness, 0–1 */
  L: number;
  /** Chroma, 0–~0.4 */
  C: number;
  /** Hue angle, 0–360 */
  H: number;
}

// ── Hue definition ─────────────────────────────────────────────────────────

export interface Hue {
  /** Stable id for keyed {#each} */
  id: number;
  name: string;
  /** Hue angle, 0–360 */
  H: number;
  /** Hex string when pinned via key-color mode, null otherwise */
  keyColor: string | null;
  /** True when user has manually edited the name */
  nameOverridden: boolean;
}

// ── Palette ────────────────────────────────────────────────────────────────

export interface PaletteColor extends OklchColor {
  hex: string;
  label: string;
}

export interface PaletteRow {
  name: string;
  /** Hue angle, null for the gray row */
  hue: number | null;
  isGray: boolean;
  colors: PaletteColor[];
}

export interface Palette {
  rows: PaletteRow[];
  stepLc: number;
  totalLc: number;
  midpointLc: number;
}

// ── Generator internals ────────────────────────────────────────────────────

/** One APCA-spaced lightness stop (one of the 9 palette levels). */
export interface Stop {
  index: number;
  label: number;
  apcaY: number;
  L: number;
}

/** A generated color cell at a specific stop. */
export interface GeneratedCell {
  index: number;
  label: number;
  L: number;
  C: number;
  H: number;
  srgb: [number, number, number];
  hex: string;
  apcaY: number;
}

export interface BgInfo {
  srgb: [number, number, number];
  apcaY: number;
}

export interface GeneratedRow {
  name: string;
  hue: number | null;
  isGray?: boolean;
  colors: GeneratedCell[];
}

export interface GeneratedPalette {
  rows: GeneratedRow[];
  stops: Stop[];
  stepLc: number;
  totalLc: number;
  midpointLc: number;
  bgLight: BgInfo;
  bgDark: BgInfo;
  spacingMode: SpacingMode;
  chromaCaps: number[];
  chromaMaxPerHue: number[][];
  chromaValues: number[];
  chromaMode: ChromaMode;
  grayMode: GrayMode;
  paletteMode: PaletteMode;
  colorOverrides: ColorOverrides | null;
}

// ── Overrides ──────────────────────────────────────────────────────────────

export interface ColorOverride {
  H: number;
  C: number;
}

/** Typed key for color override entries: "${hueIdx},${levelIdx}" */
export type OverrideKey = `${number},${number}`;
export type ColorOverrides = Record<OverrideKey, ColorOverride>;

// ── Store shape (inputs only) ──────────────────────────────────────────────

export type SpacingMode = 'linear' | 'anchored';
export type ChromaMode = 'even' | 'max';
export type GrayMode = 'tinted' | 'neutral';
export type PaletteMode = 'neutral' | 'tinted';

export interface SerializableStore {
  hues: Hue[];
  bgLight: string;
  bgDark: string;
  spacingMode: SpacingMode;
  chromaMode: ChromaMode;
  chromaOverrides: number[] | null;
  colorOverrides: ColorOverrides | null;
  grayMode: GrayMode;
  paletteMode: PaletteMode;
}

// ── URL state format ───────────────────────────────────────────────────────

export interface SerializedHue {
  n: string;
  H: number;
  k?: string;
  no?: true;
}

export interface UrlStateV1 {
  v: 1;
  hues: SerializedHue[];
  bg: [string, string];
  spacing: SpacingMode;
  chroma: ChromaMode;
  chromaOv: number[] | null;
  colorOv: ColorOverrides | null;
  gray: GrayMode;
  palette: PaletteMode;
}
