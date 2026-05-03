import type { MaterialCatalogEntry } from './types.ts';

export const MATERIAL_CATALOG: readonly MaterialCatalogEntry[] = [
  {
    id: 'watercolor-pigment-diffusion',
    status: 'HEAVY_EXTENSION',
    note: 'Physically based pigment diffusion, edge darkening, granulation, backruns, and paper absorption.',
  },
  {
    id: 'kubelka-munk',
    status: 'HEAVY_EXTENSION',
    note: 'Substrate-aware pigment mixing and reflectance simulation.',
  },
  {
    id: 'gray-scott-ink-spread',
    status: 'HEAVY_EXTENSION',
    note: 'Reaction-diffusion ink spread with feed/kill parameter sets.',
  },
  {
    id: 'pixel-sorting',
    status: 'LIGHT_EXTENSION',
    note: 'Digital-native material glitch: sort bounded spans by luminance, hue, or saturation.',
  },
  {
    id: 'aquatint-bite-mask',
    status: 'LIGHT_EXTENSION',
    note: 'Poisson-disk complement tonal bite mask; should reuse sampling distributions.',
  },
  {
    id: 'weighted-voronoi-stippling',
    status: 'OWNER_EXTERNAL',
    owner: '$lib/sampling or future $lib/fills',
    note: 'Point distribution and fill pattern rather than material transform.',
  },
];
