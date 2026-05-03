import type { RandomStream } from '$lib/random';
import { hsbToHex } from '$lib/color';

export interface PaletteColor {
  readonly hex: string;
  readonly weight: number;
}

export interface Palette {
  readonly key: string;
  readonly name: string;
  readonly background: string;
  readonly colors: readonly PaletteColor[];
  readonly pickColorFn?: (rnd: () => number) => string;
  readonly pickBackgroundFn?: (seed: number) => string;
}

// ─── Fidenza palettes (14 source-derived) ────────────────────────────────────

const PALETTES: Record<string, Palette> = {
  luxe: {
    key: 'luxe',
    name: 'Luxe',
    background: '#EAE4D8',
    colors: [
      { hex: '#DB4F54', weight: 5  }, { hex: '#D12A2F', weight: 3  },
      { hex: '#E0D7C5', weight: 12 }, { hex: '#E67D32', weight: 2  },
      { hex: '#FCD265', weight: 6  }, { hex: '#FCBC19', weight: 6  },
      { hex: '#F7B1A1', weight: 3  }, { hex: '#29A691', weight: 4  },
      { hex: '#B8D9CE', weight: 18 }, { hex: '#121A33', weight: 2  },
      { hex: '#1F3359', weight: 5  }, { hex: '#315F8C', weight: 5  },
      { hex: '#7CA9BF', weight: 3  }, { hex: '#543E2F', weight: 17 },
      { hex: '#3B2B20', weight: 9  }, { hex: '#211812', weight: 3  },
    ],
  },

  rad: {
    key: 'rad',
    name: 'Rad',
    background: '#E0D7C5',
    colors: [
      { hex: '#FAF8F5', weight: 60 }, { hex: '#DB4F54', weight: 5  },
      { hex: '#D12A2F', weight: 2  }, { hex: '#E0D7C5', weight: 5  },
      { hex: '#E67D32', weight: 5  }, { hex: '#FCD265', weight: 5  },
      { hex: '#FCBC19', weight: 3  }, { hex: '#B8D9CE', weight: 1  },
      { hex: '#315F8C', weight: 1  }, { hex: '#7CA9BF', weight: 4  },
      { hex: '#543E2F', weight: 9  },
    ],
  },

  golfSocks: {
    key: 'golfSocks',
    name: 'Golf Socks',
    background: '#66806B',
    colors: [
      { hex: '#EAE4D8', weight: 41 }, { hex: '#204973', weight: 15 },
      { hex: '#15314D', weight: 5  }, { hex: '#F29191', weight: 7  },
      { hex: '#F2C7C2', weight: 5  }, { hex: '#264D2D', weight: 20 },
      { hex: '#FCD9B1', weight: 4  }, { hex: '#4D4236', weight: 3  },
    ],
  },

  politique: {
    key: 'politique',
    name: 'Politique',
    background: '#E0D7C5',
    colors: [
      { hex: '#FAF8F5', weight: 58 }, { hex: '#DB4F54', weight: 2  },
      { hex: '#FCD265', weight: 20 }, { hex: '#F7B1A1', weight: 15 },
      { hex: '#315F8C', weight: 5  },
    ],
  },

  am: {
    key: 'am',
    name: 'AM',
    background: '#2D1F3D',
    colors: [
      { hex: '#2D1F40', weight: 77 }, { hex: '#3D3866', weight: 3  },
      { hex: '#735980', weight: 5  }, { hex: '#26524D', weight: 6  },
      { hex: '#59A666', weight: 5  }, { hex: '#CCBFBA', weight: 2  },
      { hex: '#F0B8AD', weight: 1  }, { hex: '#E8D5AD', weight: 1  },
    ],
  },

  rose: {
    key: 'rose',
    name: 'Rose',
    background: '#475C50',
    colors: [
      { hex: '#617A6E', weight: 50 }, { hex: '#3B5247', weight: 5  },
      { hex: '#E61A40', weight: 5  }, { hex: '#CC3D59', weight: 5  },
      { hex: '#B21435', weight: 5  }, { hex: '#FFD6CC', weight: 20 },
      { hex: '#F7CBBA', weight: 10 },
    ],
  },

  baked: {
    key: 'baked',
    name: 'Baked',
    background: '#E0D7C5',
    colors: [
      { hex: '#FAF8F5', weight: 20 }, { hex: '#F7B1A1', weight: 5  },
      { hex: '#F7DDD3', weight: 10 }, { hex: '#3F8C43', weight: 50 },
      { hex: '#CAE6CB', weight: 10 }, { hex: '#634D3A', weight: 5  },
    ],
  },

  whiteMono: {
    key: 'whiteMono',
    name: 'White Mono',
    background: '#E0D7C5',
    colors: [
      { hex: '#FAF8F5', weight: 100 },
    ],
    pickBackgroundFn: (seed: number): string => {
      const pool = [
        { hex: '#DB4F54', w: 10 }, { hex: '#D12A2F', w: 10 },
        { hex: '#E0D7C5', w: 1  }, { hex: '#E67D32', w: 10 },
        { hex: '#FCD265', w: 4  }, { hex: '#FCBC19', w: 5  },
        { hex: '#F7B1A1', w: 10 }, { hex: '#29A691', w: 10 },
        { hex: '#121A33', w: 10 }, { hex: '#1F3359', w: 10 },
        { hex: '#315F8C', w: 10 }, { hex: '#3B2B20', w: 2  },
        { hex: '#211812', w: 2  }, { hex: '#1A1A1A', w: 9  },
      ];
      const total = pool.reduce((s, c) => s + c.w, 0);
      let pick = (seed >>> 0) % total;
      for (const entry of pool) {
        pick -= entry.w;
        if (pick < 0) return entry.hex;
      }
      return pool[0]?.hex ?? '#DB4F54';
    },
  },

  black: {
    key: 'black',
    name: 'Black',
    background: '#1A1A1A',
    colors: [
      { hex: '#EAE4D8', weight: 15 },
      { hex: '#1A1A1A', weight: 85 },
    ],
  },

  partyTime: {
    key: 'partyTime',
    name: 'Party Time',
    background: '#0A1433',
    colors: [
      { hex: '#E61A50', weight: 3 }, { hex: '#E61A6E', weight: 3 },
      { hex: '#D91AC2', weight: 2 }, { hex: '#E63680', weight: 3 },
      { hex: '#F04040', weight: 2 },
    ],
    pickColorFn: (rnd: () => number): string => {
      const u1 = Math.max(1e-10, rnd()), u2 = rnd();
      const mag = Math.sqrt(-2 * Math.log(u1));
      const z0 = mag * Math.cos(2 * Math.PI * u2);
      const z1 = mag * Math.sin(2 * Math.PI * u2);
      const h = ((350 + z0 * 30) % 360 + 360) % 360;
      const s = Math.max(40, Math.min(95, 65 + z1 * 8));
      const b = Math.max(60, Math.min(100, 85 + z0 * 5));
      return hsbToHex(h, s, b);
    },
  },

  cool: {
    key: 'cool',
    name: 'Cool',
    background: '#E0D7C5',
    colors: [
      { hex: '#E0D7C5', weight: 13 }, { hex: '#FCD265', weight: 1  },
      { hex: '#D1CCEA', weight: 3  }, { hex: '#29A691', weight: 10 },
      { hex: '#CDE3E0', weight: 4  }, { hex: '#B8D9CE', weight: 4  },
      { hex: '#121A33', weight: 11 }, { hex: '#1F3359', weight: 15 },
      { hex: '#315F8C', weight: 25 }, { hex: '#7CA9BF', weight: 10 },
      { hex: '#543E2F', weight: 1  }, { hex: '#3B2B20', weight: 4  },
      { hex: '#211812', weight: 2  },
    ],
  },

  whiteOnCream: {
    key: 'whiteOnCream',
    name: 'White on Cream',
    background: '#EAE4D8',
    colors: [
      { hex: '#FAF8F5', weight: 100 },
    ],
  },

  darkLifestyle: {
    key: 'darkLifestyle',
    name: 'Dark Lifestyle',
    background: '#1A1A1A',
    colors: [
      { hex: '#212121', weight: 20 }, { hex: '#292929', weight: 48 },
      { hex: '#303030', weight: 20 }, { hex: '#383838', weight: 10 },
      { hex: '#404040', weight: 2  },
    ],
  },

  luxeDerived: {
    key: 'luxeDerived',
    name: 'Luxe-Derived',
    background: '#E0D7C5',
    colors: [
      { hex: '#B8D9CE', weight: 30 }, { hex: '#7CA9BF', weight: 20 },
      { hex: '#DB4F54', weight: 3  }, { hex: '#D12A2F', weight: 2  },
      { hex: '#E0D7C5', weight: 8  }, { hex: '#FCD265', weight: 4  },
      { hex: '#FCBC19', weight: 4  }, { hex: '#29A691', weight: 5  },
      { hex: '#1F3359', weight: 4  }, { hex: '#315F8C', weight: 4  },
      { hex: '#543E2F', weight: 8  }, { hex: '#3B2B20', weight: 5  },
    ],
  },

  // ─── Non-Fidenza palettes (creative variety) ──────────────────────────────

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
};

const DEFAULT_KEY = 'luxe';

export function getPalette(key: string): Palette {
  return PALETTES[key] ?? (PALETTES[DEFAULT_KEY] as Palette);
}

export function getAllPalettes(): readonly Palette[] {
  return Object.values(PALETTES);
}

export function weightedColorPick(palette: Palette, rng: RandomStream): string {
  let totalWeight = 0;
  for (const c of palette.colors) totalWeight += c.weight;
  const r = rng.float(0, totalWeight);
  let cumulative = 0;
  for (const c of palette.colors) {
    cumulative += c.weight;
    if (r < cumulative) return c.hex;
  }
  // Fallback — should not be reached with valid palette
  return palette.colors[0]?.hex ?? '#000000';
}
