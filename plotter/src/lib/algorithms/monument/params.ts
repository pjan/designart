import LZString from 'lz-string';
import {
  MONUMENT_TRIBUTE_TITLES,
  type MonumentTributeTitle,
  hsbToHex,
  MONUMENT_CRAYON_HSB,
  MONUMENT_PAPER_HSB,
  MONUMENT_PENCIL_HSB,
} from './palettes.ts';

export const MONUMENT_ORIENTATIONS = ['Vertical', 'Horizontal'] as const;
export type MonumentOrientation = (typeof MONUMENT_ORIENTATIONS)[number];

export const MONUMENT_CONSTRUCTIONS = ['Continuous', 'Gapped', 'Merged', 'Alternating', 'Symmetric'] as const;
export type MonumentConstruction = (typeof MONUMENT_CONSTRUCTIONS)[number];

export const MONUMENT_PROCESS_MODES = ['Plain', 'Endcaps', 'Subdivision'] as const;
export type MonumentProcessMode = (typeof MONUMENT_PROCESS_MODES)[number];

export const MONUMENT_COLOR_PLACEMENTS = ['By size', 'Consecutive', 'Scattered'] as const;
export type MonumentColorPlacement = (typeof MONUMENT_COLOR_PLACEMENTS)[number];

export const MONUMENT_OUTLINE_MODES = ['Full', 'Partial'] as const;
export type MonumentOutlineMode = (typeof MONUMENT_OUTLINE_MODES)[number];

export const MONUMENT_SURFACES = ['Light', 'Source', 'Worked'] as const;
export type MonumentSurface = (typeof MONUMENT_SURFACES)[number];

export const MONUMENT_SVG_DETAIL_MODES = ['Structural', 'Material'] as const;
export type MonumentSvgDetailMode = (typeof MONUMENT_SVG_DETAIL_MODES)[number];

export interface MonumentStructureState {
  seed: number;
  orientation: MonumentOrientation;
  construction: MonumentConstruction;
  rectangleCount: number;
  thickness: number;
  extension: number;
  rotated180: boolean;
}

export interface MonumentProcessState {
  seed: number;
  mode: MonumentProcessMode;
  doublecap: boolean;
  capSize: number;
}

export interface MonumentPaletteState {
  seed: number;
  tributeTitle: MonumentTributeTitle | string;
  paletteSize: number;
  pigmentStrength: number;
  paperHex: string;
  pencilHex: string;
  crayonHex: string;
}

export interface MonumentColorPlacementState {
  seed: number;
  mode: MonumentColorPlacement;
  largeRectAreaThreshold: number;
}

export interface MonumentOutlineState {
  seed: number;
  mode: MonumentOutlineMode;
  strokeScale: number;
}

export interface MonumentSurfaceState {
  seed: number;
  surface: MonumentSurface;
  pencilDensityScale: number;
  paintStrokeCount: number;
  outlineDensityScale: number;
}

export interface MonumentCanvasState {
  width: number;
  height: number;
  pixelDensity: number;
  svgDetail: MonumentSvgDetailMode;
}

export interface MonumentParams {
  structure: MonumentStructureState;
  process: MonumentProcessState;
  palette: MonumentPaletteState;
  colorPlacement: MonumentColorPlacementState;
  outline: MonumentOutlineState;
  surface: MonumentSurfaceState;
  canvas: MonumentCanvasState;
  exploreSeed: number | null;
  toJSON(): SerializedMonumentParams;
}

export type SerializedMonumentParams = Pick<
  MonumentParams,
  | 'structure'
  | 'process'
  | 'palette'
  | 'colorPlacement'
  | 'outline'
  | 'surface'
  | 'canvas'
  | 'exploreSeed'
>;

interface SerializedPayload {
  v: 1;
  p: SerializedMonumentParams;
}

export const MONUMENT_DESIGN_WIDTH = 960;
export const MONUMENT_DESIGN_HEIGHT = 720;

export function createDefaultMonumentDomains(seed = 1): SerializedMonumentParams {
  return {
    structure: {
      seed,
      orientation: 'Vertical',
      construction: 'Continuous',
      rectangleCount: 11,
      thickness: 1,
      extension: 0.5,
      rotated180: false,
    },
    process: {
      seed,
      mode: 'Endcaps',
      doublecap: false,
      capSize: 2,
    },
    palette: {
      seed,
      tributeTitle: 'Fidenza',
      paletteSize: 5,
      pigmentStrength: 1,
      paperHex: hsbToHex(MONUMENT_PAPER_HSB),
      pencilHex: hsbToHex(MONUMENT_PENCIL_HSB),
      crayonHex: hsbToHex(MONUMENT_CRAYON_HSB),
    },
    colorPlacement: {
      seed,
      mode: 'By size',
      largeRectAreaThreshold: 40,
    },
    outline: {
      seed,
      mode: 'Full',
      strokeScale: 1,
    },
    surface: {
      seed,
      surface: 'Source',
      pencilDensityScale: 1,
      paintStrokeCount: 8,
      outlineDensityScale: 1,
    },
    canvas: {
      width: MONUMENT_DESIGN_WIDTH,
      height: MONUMENT_DESIGN_HEIGHT,
      pixelDensity: 2,
      svgDetail: 'Structural',
    },
    exploreSeed: null,
  };
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneValue(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, cloneValue(item)]),
    ) as T;
  }
  return value;
}

function serializableParams(params: SerializedMonumentParams): SerializedMonumentParams {
  return {
    structure: cloneValue(params.structure),
    process: cloneValue(params.process),
    palette: cloneValue(params.palette),
    colorPlacement: cloneValue(params.colorPlacement),
    outline: cloneValue(params.outline),
    surface: cloneValue(params.surface),
    canvas: cloneValue(params.canvas),
    exploreSeed: params.exploreSeed,
  };
}

function makeMonumentParams(params: SerializedMonumentParams): MonumentParams {
  const target = {
    structure: params.structure,
    process: params.process,
    palette: params.palette,
    colorPlacement: params.colorPlacement,
    outline: params.outline,
    surface: params.surface,
    canvas: params.canvas,
    exploreSeed: params.exploreSeed,
  } as MonumentParams;

  Object.defineProperty(target, 'toJSON', {
    enumerable: false,
    configurable: true,
    value(this: MonumentParams): SerializedMonumentParams {
      return serializableParams({
        structure: this.structure,
        process: this.process,
        palette: this.palette,
        colorPlacement: this.colorPlacement,
        outline: this.outline,
        surface: this.surface,
        canvas: this.canvas,
        exploreSeed: this.exploreSeed,
      });
    },
  });

  return target;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function enumValue<T extends readonly string[]>(value: unknown, values: T, fallback: T[number]): T[number] {
  return typeof value === 'string' && values.includes(value) ? value : fallback;
}

function finiteNumber(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function finiteBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function validTributeTitle(value: unknown): string {
  return typeof value === 'string' && MONUMENT_TRIBUTE_TITLES.includes(value as MonumentTributeTitle)
    ? value
    : 'Fidenza';
}

function validHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function isValidPayload(value: unknown): value is SerializedPayload {
  if (!isPlainObject(value) || value['v'] !== 1 || !isPlainObject(value['p'])) return false;
  const payload = value['p'];
  return (
    isPlainObject(payload['structure']) &&
    isPlainObject(payload['process']) &&
    isPlainObject(payload['palette']) &&
    isPlainObject(payload['colorPlacement']) &&
    isPlainObject(payload['outline']) &&
    isPlainObject(payload['surface']) &&
    isPlainObject(payload['canvas']) &&
    'exploreSeed' in payload
  );
}

function mergeWithDefaults(raw: unknown): SerializedMonumentParams {
  const baseline = createDefaultMonumentDomains();
  if (!isPlainObject(raw)) return baseline;
  const structure = isPlainObject(raw['structure']) ? raw['structure'] : {};
  const process = isPlainObject(raw['process']) ? raw['process'] : {};
  const palette = isPlainObject(raw['palette']) ? raw['palette'] : {};
  const colorPlacement = isPlainObject(raw['colorPlacement']) ? raw['colorPlacement'] : {};
  const outline = isPlainObject(raw['outline']) ? raw['outline'] : {};
  const surface = isPlainObject(raw['surface']) ? raw['surface'] : {};
  const canvas = isPlainObject(raw['canvas']) ? raw['canvas'] : {};
  return {
    structure: {
      seed: finiteNumber(structure['seed'], baseline.structure.seed, 0, 0xffffffff),
      orientation: enumValue(structure['orientation'], MONUMENT_ORIENTATIONS, baseline.structure.orientation),
      construction: enumValue(structure['construction'], MONUMENT_CONSTRUCTIONS, baseline.structure.construction),
      rectangleCount: finiteNumber(structure['rectangleCount'], baseline.structure.rectangleCount, 1, 24),
      thickness: finiteNumber(structure['thickness'], baseline.structure.thickness, 1, 6),
      extension: finiteNumber(structure['extension'], baseline.structure.extension, 0, 2),
      rotated180: finiteBoolean(structure['rotated180'], baseline.structure.rotated180),
    },
    process: {
      seed: finiteNumber(process['seed'], baseline.process.seed, 0, 0xffffffff),
      mode: enumValue(process['mode'], MONUMENT_PROCESS_MODES, baseline.process.mode),
      doublecap: finiteBoolean(process['doublecap'], baseline.process.doublecap),
      capSize: finiteNumber(process['capSize'], baseline.process.capSize, 1, 8),
    },
    palette: {
      seed: finiteNumber(palette['seed'], baseline.palette.seed, 0, 0xffffffff),
      tributeTitle: validTributeTitle(palette['tributeTitle']),
      paletteSize: finiteNumber(palette['paletteSize'], baseline.palette.paletteSize, 1, 8),
      pigmentStrength: finiteNumber(palette['pigmentStrength'], baseline.palette.pigmentStrength, 0, 1),
      paperHex: validHex(palette['paperHex'], baseline.palette.paperHex),
      pencilHex: validHex(palette['pencilHex'], baseline.palette.pencilHex),
      crayonHex: validHex(palette['crayonHex'], baseline.palette.crayonHex),
    },
    colorPlacement: {
      seed: finiteNumber(colorPlacement['seed'], baseline.colorPlacement.seed, 0, 0xffffffff),
      mode: enumValue(colorPlacement['mode'], MONUMENT_COLOR_PLACEMENTS, baseline.colorPlacement.mode),
      largeRectAreaThreshold: finiteNumber(
        colorPlacement['largeRectAreaThreshold'],
        baseline.colorPlacement.largeRectAreaThreshold,
        1,
        500,
      ),
    },
    outline: {
      seed: finiteNumber(outline['seed'], baseline.outline.seed, 0, 0xffffffff),
      mode: enumValue(outline['mode'], MONUMENT_OUTLINE_MODES, baseline.outline.mode),
      strokeScale: finiteNumber(outline['strokeScale'], baseline.outline.strokeScale, 0.2, 4),
    },
    surface: {
      seed: finiteNumber(surface['seed'], baseline.surface.seed, 0, 0xffffffff),
      surface: enumValue(surface['surface'], MONUMENT_SURFACES, baseline.surface.surface),
      pencilDensityScale: finiteNumber(surface['pencilDensityScale'], baseline.surface.pencilDensityScale, 0, 4),
      paintStrokeCount: finiteNumber(surface['paintStrokeCount'], baseline.surface.paintStrokeCount, 0, 24),
      outlineDensityScale: finiteNumber(surface['outlineDensityScale'], baseline.surface.outlineDensityScale, 0, 4),
    },
    canvas: {
      width: finiteNumber(canvas['width'], baseline.canvas.width, 240, 4096),
      height: finiteNumber(canvas['height'], baseline.canvas.height, 180, 4096),
      pixelDensity: finiteNumber(canvas['pixelDensity'], baseline.canvas.pixelDensity, 1, 4),
      svgDetail: enumValue(canvas['svgDetail'], MONUMENT_SVG_DETAIL_MODES, baseline.canvas.svgDetail),
    },
    exploreSeed:
      typeof raw['exploreSeed'] === 'number' || raw['exploreSeed'] === null
        ? raw['exploreSeed']
        : baseline.exploreSeed,
  };
}

export function createMonumentParams(): MonumentParams {
  return makeMonumentParams(createDefaultMonumentDomains());
}

export function setAllMonumentSeeds(params: MonumentParams, seed: number): void {
  params.structure.seed = seed;
  params.process.seed = seed;
  params.palette.seed = seed;
  params.colorPlacement.seed = seed;
  params.outline.seed = seed;
  params.surface.seed = seed;
  params.exploreSeed = null;
}

export function serializeMonumentParams(params: MonumentParams): string {
  return LZString.compressToEncodedURIComponent(
    JSON.stringify({
      v: 1,
      p: params.toJSON(),
    } satisfies SerializedPayload),
  );
}

export function deserializeMonumentParams(raw: string): MonumentParams {
  try {
    const json = LZString.decompressFromEncodedURIComponent(raw);
    if (!json) return createMonumentParams();
    const parsed = JSON.parse(json) as unknown;
    if (!isValidPayload(parsed)) return createMonumentParams();
    return makeMonumentParams(mergeWithDefaults(parsed.p));
  } catch {
    return createMonumentParams();
  }
}
