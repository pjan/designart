import { applyEmboss, applyBokashiGradient } from './emboss.ts';
import { applyFilmGrain, applyGrain, applyLuminanceSpeckle, applyMezzotint } from './grain.ts';
import { applyCanvasWeave } from './weave.ts';
import { applyVignette } from './vignette.ts';
import { applyColorRamp, applyTextureOverlay } from './texture.ts';
import { applyDither, applyHalftone, applyRegistrationOffset, applyScanlines } from './print.ts';
import { applyGlaze, applyNeighborWash } from './wash.ts';
import type { MaterialPreset, MaterialRuntime, MaterialTransformConfig, RgbaBuffer } from './types.ts';

export function applyMaterialTransform(
  buffer: RgbaBuffer,
  config: MaterialTransformConfig,
  runtime: MaterialRuntime,
): RgbaBuffer {
  switch (config.kind) {
    case 'grain':
      return applyGrain(buffer, config.options as Parameters<typeof applyGrain>[1], runtime);
    case 'filmGrain':
      return applyFilmGrain(buffer, config.options as Parameters<typeof applyFilmGrain>[1], runtime);
    case 'luminanceSpeckle':
      return applyLuminanceSpeckle(buffer, config.options as Parameters<typeof applyLuminanceSpeckle>[1], runtime);
    case 'mezzotint':
      return applyMezzotint(buffer, config.options as Parameters<typeof applyMezzotint>[1], runtime);
    case 'textureOverlay':
      return applyTextureOverlay(buffer, config.options as Parameters<typeof applyTextureOverlay>[1]);
    case 'colorRamp':
      return applyColorRamp(buffer, config.options as Parameters<typeof applyColorRamp>[1]);
    case 'canvasWeave':
      return applyCanvasWeave(buffer, config.options as Parameters<typeof applyCanvasWeave>[1], runtime);
    case 'vignette':
      return applyVignette(buffer, config.options as Parameters<typeof applyVignette>[1]);
    case 'emboss':
      return applyEmboss(buffer, config.options as Parameters<typeof applyEmboss>[1]);
    case 'bokashiGradient':
      return applyBokashiGradient(buffer, config.options as Parameters<typeof applyBokashiGradient>[1]);
    case 'scanlines':
      return applyScanlines(buffer, config.options as Parameters<typeof applyScanlines>[1], runtime);
    case 'registrationOffset':
      return applyRegistrationOffset(buffer, config.options as Parameters<typeof applyRegistrationOffset>[1]);
    case 'halftone':
      return applyHalftone(buffer, config.options as Parameters<typeof applyHalftone>[1]);
    case 'dither':
      return applyDither(buffer, config.options as Parameters<typeof applyDither>[1]);
    case 'glaze':
      return applyGlaze(buffer, config.options as Parameters<typeof applyGlaze>[1]);
    case 'neighborWash':
      return applyNeighborWash(buffer, config.options as Parameters<typeof applyNeighborWash>[1], runtime);
  }
}

export function applyMaterialPreset(buffer: RgbaBuffer, preset: MaterialPreset, runtime: MaterialRuntime): RgbaBuffer {
  let current = buffer;
  for (const transform of preset.transforms) current = applyMaterialTransform(current, transform, runtime);
  return current;
}
