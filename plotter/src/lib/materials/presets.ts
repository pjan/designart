import type { MaterialPreset, MaterialPresetKind } from './types.ts';

export function materialPreset(kind: MaterialPresetKind, strength = 1): MaterialPreset {
  const s = Math.max(0, strength);
  switch (kind) {
    case 'paperGrain':
      return { kind, transforms: [{ kind: 'grain', options: { amount: 12 * s, monochrome: true } }] };
    case 'canvasWeave':
      return { kind, transforms: [{ kind: 'canvasWeave', options: { spacingX: 3, spacingY: 3, strength: 18 * s, jitter: 0.4 } }] };
    case 'filmGrain':
      return { kind, transforms: [{ kind: 'filmGrain', options: { amount: 25 * s, blockSize: 2, clusterAmount: 0.4 } }] };
    case 'wornPrint':
      return { kind, transforms: [{ kind: 'luminanceSpeckle', options: { amount: 60 * s, darkProbability: 0.0005, lightProbability: 0.001 } }] };
    case 'concrete':
      return { kind, transforms: [{ kind: 'grain', options: { amount: 22 * s, monochrome: true, luminanceBias: 0.3 } }] };
    case 'risograph':
      return {
        kind,
        transforms: [
          { kind: 'registrationOffset', options: { red: { x: 1, y: 0 }, blue: { x: -1, y: 1 } } },
          { kind: 'scanlines', options: { spacing: 8, darken: 3 * s, wobble: 6 * s } },
        ],
      };
    case 'watercolorWash':
      return { kind, transforms: [{ kind: 'neighborWash', options: { passes: 2, mix: 0.3 * s, radius: 1 } }] };
    case 'mezzotint':
      return { kind, transforms: [{ kind: 'mezzotint', options: { amount: 40 * s, darkProbability: 0.15, lightProbability: 0.08 } }] };
    case 'cyanotype':
      return {
        kind,
        transforms: [
          { kind: 'colorRamp', options: { stops: [{ t: 0, color: '#071833' }, { t: 0.7, color: '#175f9a' }, { t: 1, color: '#f7fbef' }] } },
          { kind: 'vignette', options: { strength: 0.25 * s, power: 2.1 } },
          { kind: 'grain', options: { amount: 8 * s, monochrome: true } },
        ],
      };
    case 'scanlines':
      return { kind, transforms: [{ kind: 'scanlines', options: { spacing: 3, darken: 25 * s, wobble: 8 * s } }] };
  }
}
