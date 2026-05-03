import { describe, expect, it } from 'vitest';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';
import { buildRenderData } from '../../../src/lib/algorithms/trichro/render-data.ts';
import { generateScene } from '../../../src/lib/algorithms/trichro/scene.ts';

const RENDERER_TEST_TIMEOUT_MS = 20_000;
const RUN_SLOW_TRICHRO = process.env.RUN_SLOW_TRICHRO === '1';

describe.skipIf(!RUN_SLOW_TRICHRO)('trichro renderer data', () => {
  it('builds grouped polygon layer data from the generated scene', () => {
    const params = createTrichroParams();
    params.structure.seed = 424242;

    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);

    expect(renderData.layers.length).toBeGreaterThan(1);
    expect(renderData.layers[0]?.isBackground).toBe(true);
    expect(renderData.layers[1]?.polygonCount).toBeGreaterThan(0);
    expect(renderData.backgroundColor[3]).toBe(1);
    expect(renderData.backgroundHsl).toHaveLength(3);
    expect(renderData.highlightColor).toHaveLength(3);
    expect(renderData.lineColor).toHaveLength(3);
    expect(renderData.gridWidth).toBeGreaterThan(0);
  }, RENDERER_TEST_TIMEOUT_MS);

  it('includes polygon payload and bounded quads for render layers', () => {
    const params = createTrichroParams();
    params.line.lineThickness = 1.5;
    params.overlay.drawGrid = true;
    params.structure.seed = 111111;

    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);
    const firstGroupLayer = renderData.layers.find((layer) => !layer.isBackground);

    expect(firstGroupLayer).toBeDefined();
    expect(firstGroupLayer?.quadVertices.length).toBe(8);
    expect(firstGroupLayer?.polygonVertices.length).toBeGreaterThan(0);
    expect(firstGroupLayer?.polygonIndexData.length).toBeGreaterThan(0);
  }, RENDERER_TEST_TIMEOUT_MS);

  describe('randomValues', () => {
    it('generates exactly 256 values', () => {
      const params = createTrichroParams();
      params.structure.seed = 424242;
      const scene = generateScene(params);
      const renderData = buildRenderData(scene, params);

      expect(renderData.randomValues).toBeInstanceOf(Float32Array);
      expect(renderData.randomValues.length).toBe(256);
    }, RENDERER_TEST_TIMEOUT_MS);

    it('generates values in [0, 1] range', () => {
      const params = createTrichroParams();
      params.structure.seed = 999999;
      const scene = generateScene(params);
      const { randomValues } = buildRenderData(scene, params);

      for (let i = 0; i < randomValues.length; i++) {
        expect(randomValues[i]).toBeGreaterThanOrEqual(0);
        expect(randomValues[i]).toBeLessThanOrEqual(1);
      }
    }, RENDERER_TEST_TIMEOUT_MS);

    it('produces the same values for the same seed (deterministic)', () => {
      const params = createTrichroParams();
      params.structure.seed = 123456;
      const scene = generateScene(params);

      const a = buildRenderData(scene, params);
      const b = buildRenderData(scene, params);

      expect(Array.from(a.randomValues)).toEqual(Array.from(b.randomValues));
    }, RENDERER_TEST_TIMEOUT_MS);

    it('produces different values for different seeds', () => {
      const paramsA = createTrichroParams();
      paramsA.structure.seed = 100;
      const paramsB = createTrichroParams();
      paramsB.structure.seed = 200;

      const sceneA = generateScene(paramsA);
      const sceneB = generateScene(paramsB);

      const a = buildRenderData(sceneA, paramsA);
      const b = buildRenderData(sceneB, paramsB);

      expect(Array.from(a.randomValues)).not.toEqual(Array.from(b.randomValues));
    }, RENDERER_TEST_TIMEOUT_MS);
  });
});
