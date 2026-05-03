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
  conditionErosion: 'condition.erosion',
  conditionExcavation: 'condition.excavation',
  essenceLayers: 'essence.layers',
  essenceAssignment: 'essence.assignment',
  paletteSelect: 'palette.select',
  paletteOrder: 'palette.order',
  residueEmit: 'residue.emit',
  residueScatter: 'residue.scatter',
  materialStroke: 'material.stroke',
  materialSurface: 'material.surface',
} as const;
