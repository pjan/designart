export const MONUMENT_RANDOM_SEED_LABELS = {
  structure: 'monument.structure',
  process: 'monument.process',
  palette: 'monument.palette',
  colorPlacement: 'monument.colorPlacement',
  outline: 'monument.outline',
  material: 'monument.material',
} as const;

export const MONUMENT_RANDOM_STREAMS = {
  structureExtension: 'structure.extension',
  structureCount: 'structure.count',
  structureThickness: 'structure.thickness',
  structureTransform: 'structure.transform-index',
  structureRotation: 'structure.rotation',
  processSubdivision: 'process.subdivision',
  processEndcaps: 'process.endcaps',
  paletteTribute: 'palette.tribute',
  paletteSequence: 'palette.sequence',
  colorPlacementSelection: 'colorPlacement.selection',
  outlineFilter: 'outline.filter',
  materialPencil: 'material.pencil',
  materialPaint: 'material.paint',
  materialOutline: 'material.outline',
} as const;
