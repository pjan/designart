export const KEEPSAKES_RANDOM_SEED_LABELS = {
  structure: 'structure',
  condition: 'condition',
  essence: 'essence',
  palette: 'palette',
  residue: 'residue',
  material: 'material',
} as const;

export type KeepsakesSeedLabel = keyof typeof KEEPSAKES_RANDOM_SEED_LABELS;

export const KEEPSAKES_RANDOM_STREAMS = {
  structureShape: 'structure.shape',
  structureMask: 'structure.mask',
  structureCamera: 'structure.camera',
  structureExploreDefaults: 'structure.explore-defaults',
  conditionErosion: 'condition.erosion',
  conditionErosionNoise: 'condition.erosion.noise',
  conditionExcavation: 'condition.excavation',
  conditionExcavationNoise: 'condition.excavation.noise',
  essenceLayers: 'essence.layers',
  essenceAssignment: 'essence.assignment',
  paletteSelect: 'palette.select',
  paletteOrder: 'palette.order',
  paletteExploreDefaults: 'palette.explore-defaults',
  residueEmit: 'residue.emit',
  residueScatter: 'residue.scatter',
  residueSettings: 'residue.settings',
  materialStroke: 'material.stroke',
  materialSurface: 'material.surface',
  uiRandomTraits: 'ui.random-traits',
} as const;
