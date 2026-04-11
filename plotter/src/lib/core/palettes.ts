import type { Rng } from './rng.ts';

export interface PaletteColor {
  readonly hex: string;
  readonly weight: number;
}

export interface Palette {
  readonly key: string;
  readonly name: string;
  readonly background: string;
  readonly colors: readonly PaletteColor[];
}

// Ported from fidenza/sketch.js PALETTES constant.
const PALETTES: Record<string, Palette> = {
  luxe: {
    key: 'luxe',
    name: 'Luxe',
    background: '#F5F0E8',
    colors: [
      { hex: '#D4543A', weight: 3 },
      { hex: '#E8A547', weight: 2 },
      { hex: '#2B4162', weight: 3 },
      { hex: '#F0DCC8', weight: 4 },
      { hex: '#7B9E89', weight: 1 },
      { hex: '#1A1A2E', weight: 2 },
    ],
  },
  earthy: {
    key: 'earthy',
    name: 'Earthy',
    background: '#F2EDE4',
    colors: [
      { hex: '#8B4513', weight: 3 },
      { hex: '#D2A679', weight: 4 },
      { hex: '#5C4033', weight: 2 },
      { hex: '#C8B89A', weight: 3 },
      { hex: '#3B5323', weight: 2 },
      { hex: '#E8D5B7', weight: 3 },
    ],
  },
  ocean: {
    key: 'ocean',
    name: 'Ocean',
    background: '#F0F4F8',
    colors: [
      { hex: '#1B4965', weight: 3 },
      { hex: '#5FA8D3', weight: 3 },
      { hex: '#BEE9E8', weight: 2 },
      { hex: '#274C77', weight: 2 },
      { hex: '#CAE9FF', weight: 3 },
      { hex: '#E8F1F8', weight: 2 },
    ],
  },
  dusk: {
    key: 'dusk',
    name: 'Dusk',
    background: '#F5F0F0',
    colors: [
      { hex: '#6B2D5B', weight: 2 },
      { hex: '#E8845C', weight: 3 },
      { hex: '#F7C59F', weight: 3 },
      { hex: '#2E294E', weight: 2 },
      { hex: '#C45BAA', weight: 1 },
      { hex: '#F0D3C8', weight: 3 },
    ],
  },
  neon: {
    key: 'neon',
    name: 'Neon',
    background: '#1A1A2E',
    colors: [
      { hex: '#E94560', weight: 3 },
      { hex: '#0F3460', weight: 3 },
      { hex: '#16C79A', weight: 2 },
      { hex: '#F5E663', weight: 2 },
      { hex: '#533483', weight: 2 },
      { hex: '#E8E8E8', weight: 1 },
    ],
  },
  monochrome: {
    key: 'monochrome',
    name: 'Monochrome',
    background: '#F5F5F0',
    colors: [
      { hex: '#1A1A1A', weight: 4 },
      { hex: '#4A4A4A', weight: 3 },
      { hex: '#8A8A8A', weight: 2 },
      { hex: '#C0C0C0', weight: 2 },
      { hex: '#E8E8E8', weight: 3 },
    ],
  },
  autumn: {
    key: 'autumn',
    name: 'Autumn',
    background: '#FAF3E8',
    colors: [
      { hex: '#C1440E', weight: 3 },
      { hex: '#E77728', weight: 3 },
      { hex: '#FDB750', weight: 2 },
      { hex: '#6B0504', weight: 2 },
      { hex: '#2D1E2F', weight: 1 },
      { hex: '#F2E2C4', weight: 3 },
    ],
  },
  arctic: {
    key: 'arctic',
    name: 'Arctic',
    background: '#F8FAFB',
    colors: [
      { hex: '#A8DADC', weight: 3 },
      { hex: '#457B9D', weight: 3 },
      { hex: '#1D3557', weight: 2 },
      { hex: '#E3F2FD', weight: 3 },
      { hex: '#F1FAEE', weight: 2 },
      { hex: '#2A6F97', weight: 1 },
    ],
  },
  sunset: {
    key: 'sunset',
    name: 'Sunset',
    background: '#FFF5EB',
    colors: [
      { hex: '#FF6B35', weight: 3 },
      { hex: '#F7C59F', weight: 3 },
      { hex: '#004E89', weight: 2 },
      { hex: '#EFEFD0', weight: 2 },
      { hex: '#1A659E', weight: 1 },
      { hex: '#FF4365', weight: 2 },
    ],
  },
  minimal: {
    key: 'minimal',
    name: 'Minimal',
    background: '#FAFAF5',
    colors: [
      { hex: '#2D2D2D', weight: 3 },
      { hex: '#E8E4DC', weight: 5 },
      { hex: '#D4543A', weight: 1 },
      { hex: '#F5F0E8', weight: 4 },
    ],
  },
  carousel: {
    key: 'carousel',
    name: 'Carousel',
    background: '#EDE8DF',
    colors: [
      { hex: '#1B3A5C', weight: 3 },
      { hex: '#3BA7A8', weight: 3 },
      { hex: '#E5C03D', weight: 3 },
      { hex: '#C83E3A', weight: 2 },
      { hex: '#4A3728', weight: 3 },
      { hex: '#E8976B', weight: 2 },
      { hex: '#F2B8B0', weight: 2 },
      { hex: '#A8CCC4', weight: 2 },
      { hex: '#E2D5C3', weight: 3 },
      { hex: '#6B8E5E', weight: 1 },
    ],
  },
  qqlFidenza: {
    key: 'qqlFidenza',
    name: 'QQL Fidenza',
    background: '#E0D7C5',
    colors: [
      { hex: '#db4f54', weight: 2 },
      { hex: '#d12a2f', weight: 2 },
      { hex: '#e67d32', weight: 2 },
      { hex: '#fcd265', weight: 2 },
      { hex: '#fcbc19', weight: 2 },
      { hex: '#f7b1a1', weight: 2 },
      { hex: '#e0d7c5', weight: 3 },
      { hex: '#b8d9ce', weight: 2 },
      { hex: '#29a691', weight: 2 },
      { hex: '#121a33', weight: 2 },
      { hex: '#1f3359', weight: 2 },
      { hex: '#315f8c', weight: 2 },
      { hex: '#7ca9bf', weight: 2 },
      { hex: '#543e2e', weight: 1 },
      { hex: '#3b2b20', weight: 1 },
      { hex: '#261c15', weight: 1 },
    ],
  },
  qqlAustin: {
    key: 'qqlAustin',
    name: 'QQL Austin',
    background: '#F2EDE4',
    colors: [
      { hex: '#1b73b3', weight: 3 },
      { hex: '#1c4580', weight: 2 },
      { hex: '#2e3f73', weight: 2 },
      { hex: '#dea2a9', weight: 2 },
      { hex: '#459299', weight: 2 },
      { hex: '#a9c4bd', weight: 3 },
      { hex: '#f0c030', weight: 2 },
      { hex: '#e05b22', weight: 2 },
      { hex: '#4d3c2e', weight: 1 },
      { hex: '#ebb4a0', weight: 2 },
    ],
  },
  qqlBerlin: {
    key: 'qqlBerlin',
    name: 'QQL Berlin',
    background: '#1a1f2b',
    colors: [
      { hex: '#384f66', weight: 3 },
      { hex: '#243e59', weight: 2 },
      { hex: '#e68627', weight: 2 },
      { hex: '#a62714', weight: 2 },
      { hex: '#751a1a', weight: 1 },
      { hex: '#1d2e45', weight: 2 },
      { hex: '#1f2445', weight: 2 },
      { hex: '#1f403d', weight: 2 },
      { hex: '#40232a', weight: 1 },
    ],
  },
  qqlEdinburgh: {
    key: 'qqlEdinburgh',
    name: 'QQL Edinburgh',
    background: '#F5F2EB',
    colors: [
      { hex: '#f5f2eb', weight: 3 },
      { hex: '#f29991', weight: 2 },
      { hex: '#de351b', weight: 2 },
      { hex: '#385766', weight: 2 },
      { hex: '#594a3a', weight: 2 },
      { hex: '#de4b1b', weight: 2 },
      { hex: '#f0851a', weight: 2 },
      { hex: '#f7b819', weight: 2 },
      { hex: '#fabf3e', weight: 2 },
      { hex: '#1f403a', weight: 1 },
      { hex: '#24593e', weight: 1 },
    ],
  },
  qqlMiami: {
    key: 'qqlMiami',
    name: 'QQL Miami',
    background: '#F0F0F0',
    colors: [
      { hex: '#e0e0e0', weight: 3 },
      { hex: '#f2bdc6', weight: 2 },
      { hex: '#4e9fd9', weight: 3 },
      { hex: '#89cdf0', weight: 3 },
      { hex: '#f0b96c', weight: 2 },
      { hex: '#f2d055', weight: 2 },
      { hex: '#96d8d9', weight: 2 },
      { hex: '#7670ba', weight: 2 },
    ],
  },
  qqlSeattle: {
    key: 'qqlSeattle',
    name: 'QQL Seattle',
    background: '#1f2933',
    colors: [
      { hex: '#62879e', weight: 3 },
      { hex: '#46698c', weight: 2 },
      { hex: '#ebc26a', weight: 2 },
      { hex: '#f2b32c', weight: 2 },
      { hex: '#babd9d', weight: 2 },
      { hex: '#888c70', weight: 2 },
      { hex: '#33402d', weight: 2 },
      { hex: '#3d4d36', weight: 2 },
      { hex: '#242621', weight: 1 },
      { hex: '#1f2933', weight: 2 },
      { hex: '#b3b19d', weight: 2 },
      { hex: '#d9cfba', weight: 2 },
    ],
  },
  qqlSeoul: {
    key: 'qqlSeoul',
    name: 'QQL Seoul',
    background: '#C7BFB3',
    colors: [
      { hex: '#8093a6', weight: 3 },
      { hex: '#516d94', weight: 2 },
      { hex: '#343e4d', weight: 2 },
      { hex: '#d47985', weight: 2 },
      { hex: '#cc959c', weight: 2 },
      { hex: '#c7bfb3', weight: 3 },
      { hex: '#94798b', weight: 2 },
      { hex: '#39394d', weight: 2 },
      { hex: '#102440', weight: 1 },
    ],
  },
};

const DEFAULT_KEY = 'luxe';

export function getPalette(key: string): Palette {
  return PALETTES[key] ?? (PALETTES[DEFAULT_KEY] as Palette);
}

export function getAllPalettes(): readonly Palette[] {
  return Object.values(PALETTES);
}

export function weightedColorPick(palette: Palette, rng: Rng): string {
  let totalWeight = 0;
  for (const c of palette.colors) totalWeight += c.weight;
  const r = rng.random(totalWeight);
  let cumulative = 0;
  for (const c of palette.colors) {
    cumulative += c.weight;
    if (r < cumulative) return c.hex;
  }
  // Fallback — should not be reached with valid palette
  return palette.colors[0]?.hex ?? '#000000';
}
