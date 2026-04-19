import { describe, expect, it } from 'vitest';
import { resolveTrichroConfig } from '../../../src/lib/algorithms/trichro/config-resolver.ts';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';

describe('resolveTrichroConfig', () => {
  it('projects consumer-specific runtime config from persisted params', () => {
    const params = createTrichroParams();
    params.structure.seed = 123;
    params.palette.seed = 456;
    params.line.seed = 789;
    params.palette.activePaletteName = 'Olivetti';
    params.palette.paletteMode = 'bw';
    params.palette.singlePaletteMode = true;
    params.palette.paletteFieldTension = 55;
    params.structure.gridCellSize = 42;
    params.overlay.drawGrid = false;
    params.displacement.uvSpiralMapScale = 888;

    const config = resolveTrichroConfig(params);

    expect(config.paletteState).toEqual({
      activePaletteName: 'Olivetti',
      paletteMode: 'bw',
      paletteVariantPercentBase: params.palette.paletteVariantPercentBase,
      paletteVariantPercentAlt: params.palette.paletteVariantPercentAlt,
    });
    expect(config.scene.seed).toBe(123);
    expect(config.scene.gridCellSize).toBe(42);
    expect(config.material.singlePaletteMode).toBe(true);
    expect(config.material.paletteFieldTension).toBe(55);
    expect(config.renderData.uvSpiralMapScale).toBe(888);
    expect(config.webgl.drawGrid).toBe(false);
    expect(config.webgl.desaturate).toBe(true);
    expect(config.webgl.combinedSeed).toBe(123 + 456 * 0.17 + 789 * 0.031);
  });

  it('copies mutable runtime collections instead of aliasing persisted params', () => {
    const params = createTrichroParams();
    const config = resolveTrichroConfig(params);

    expect(config.scene.extrusionLengthWeights).not.toBe(params.structure.extrusionLengthWeights);
    expect(config.scene.replicationTileSize).not.toBe(params.structure.replicationTileSize);

    config.scene.extrusionLengthWeights[0]![0] = 999;
    config.scene.replicationTileSize[0] = 999;

    expect(params.structure.extrusionLengthWeights[0]![0]).not.toBe(999);
    expect(params.structure.replicationTileSize[0]).not.toBe(999);
  });

  it('omits dead or irrelevant persisted knobs from runtime consumer configs', () => {
    const params = createTrichroParams();
    const { material, paletteState } = resolveTrichroConfig(params);

    expect(Object.hasOwn(material, 'paletteDivisionsX')).toBe(false);
    expect(Object.hasOwn(material, 'paletteDivisionsY')).toBe(false);
    expect(Object.hasOwn(paletteState, 'seed')).toBe(false);
  });
});
