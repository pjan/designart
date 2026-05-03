export const FIDENZA_RANDOM_SEED_LABELS = {
  shape: 'shape',
  segmentation: 'segmentation',
  rendering: 'rendering',
  appearance: 'appearance',
} as const;

export const FIDENZA_RANDOM_STREAMS = {
  shapeWidth: 'shape.width',
  shapeSpawn: 'shape.spawn',
  shapeCollision: 'shape.collision',
  fieldNoise: 'shape.field.noise',
  palette: 'appearance.palette',
  background: 'appearance.background',
  segmentation: 'segmentation.ranges',
  renderSamples: 'rendering.samples',
  brush: 'rendering.brush',
  texture: 'appearance.texture',
  texturePaper: 'appearance.texture.paper',
  textureInk: 'appearance.texture.ink',
} as const;
