export const TRICHRO_RANDOM_SEED_LABELS = {
  structure: 'structure',
  palette: 'palette',
  line: 'line',
  displacement: 'displacement',
  overlay: 'overlay',
  profile: 'profile',
  material: 'material',
  shader: 'shader',
} as const;

export const TRICHRO_RANDOM_STREAMS = {
  profileDefaults: 'profile.defaults',
  sceneStructure: 'structure.scene',
  scenePalette: 'palette.scene',
  renderLayer: 'line.render-layer',
  renderMaterial: 'material.render',
  renderUniforms: 'shader.random-values',
  noise: 'structure.noise',
} as const;
