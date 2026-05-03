import { describe, expect, it } from 'vitest';
import { applyColorRamp, applyTextureOverlay, createRgbaBuffer } from '../../src/lib/materials';
import { sampleBuffer } from './helpers';

describe('materials texture transforms', () => {
  it('overlays raster textures deterministically', () => {
    const input = sampleBuffer();
    const texture = createRgbaBuffer(2, 2, [1, 0, 0, 1]);
    const a = applyTextureOverlay(input, { texture, opacity: 0.5, wrap: 'repeat' });
    const b = applyTextureOverlay(input, { texture, opacity: 0.5, wrap: 'repeat' });
    expect(a.data).toEqual(b.data);
  });

  it('maps luminance through a color ramp', () => {
    const input = sampleBuffer(2, 1);
    const out = applyColorRamp(input, { stops: [{ t: 0, color: '#000000' }, { t: 1, color: '#ffffff' }] });
    expect(out.data[0]).toBeLessThan(out.data[4] ?? 0);
  });
});
