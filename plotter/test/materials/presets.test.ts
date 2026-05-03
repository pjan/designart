import { describe, expect, it } from 'vitest';
import { applyMaterialPreset, materialPreset, type MaterialPresetKind } from '../../src/lib/materials';
import { runtime, sampleBuffer } from './helpers';

const kinds: MaterialPresetKind[] = [
  'paperGrain',
  'canvasWeave',
  'filmGrain',
  'wornPrint',
  'concrete',
  'risograph',
  'watercolorWash',
  'mezzotint',
  'cyanotype',
  'scanlines',
];

describe('materials presets', () => {
  it('constructs and applies every public preset', () => {
    for (const kind of kinds) {
      const preset = materialPreset(kind, 0.5);
      const out = applyMaterialPreset(sampleBuffer(), preset, runtime(1));
      expect(out.data).toHaveLength(sampleBuffer().data.length);
    }
  });
});
