import { describe, expect, it } from 'vitest';
import { buildRenderData } from '../../../src/lib/algorithms/trichro/render-data.ts';
import {
  sampleShapeDimensionNoise,
  type TrichroScene,
  type TrichroSceneGroup,
} from '../../../src/lib/algorithms/trichro/scene.ts';
import { resolveExportBackground } from '../../../src/lib/algorithms/trichro/engine.ts';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';
import { createRandomStream } from '../../../src/lib/random/index.ts';
import { ValueNoise3D } from '../../../src/lib/scalarfield';
import type { GridMetrics } from '../../../src/lib/algorithms/trichro/grid-math.ts';
import type { ResolvedPaletteState } from '../../../src/lib/algorithms/trichro/palettes.ts';
import type { PolygonFace } from '../../../src/lib/algorithms/trichro/geometry.ts';
import { generateScene } from '../../../src/lib/algorithms/trichro/scene.ts';

const PARITY_GAP_TEST_TIMEOUT_MS = 15_000;
const RUN_SLOW_TRICHRO = process.env.RUN_SLOW_TRICHRO === '1';

function createTestGrid(): GridMetrics {
  return {
    cellSize: 100,
    columns: 20,
    rows: 30,
    marginX: 0,
    marginY: 0,
    cellWidthPx: 100,
    cellHeightPx: 100,
  };
}

function createPaletteState(
  primaryVariant: string[],
  secondaryVariant: string[],
): ResolvedPaletteState {
  return {
    mode: 'authored',
    palette: {
      name: 'Test Palette',
      theme: 'Calm',
      bg: '#101010',
      line: '#202020',
      stroke: '#303030',
      base: ['#404040'],
      accent: ['#505050'],
    },
    background: '#101010',
    line: '#202020',
    stroke: '#303030',
    primaryVariant,
    secondaryVariant,
  };
}

function createSceneGroup(polygons: PolygonFace[], centroid: [number, number]): TrichroSceneGroup {
  return {
    polygons,
    centroid,
    depthSort: centroid[1],
    useSecondaryPalette: false,
    paletteAnchor: null,
  };
}

function createManualScene(
  groups: TrichroSceneGroup[],
  paletteState: ResolvedPaletteState,
  noiseSample: (x: number, y: number, z: number) => number,
): TrichroScene {
  return {
    grid: createTestGrid(),
    noise: {
      sample: noiseSample,
    } as ValueNoise3D,
    paletteState,
    groups,
    useDiagonalLabelOffsets: false,
  };
}

function readPolygonColorTriplet(values: Float32Array, polygonIndex: number): [number, number, number] {
  return [
    values[polygonIndex * 3] ?? 0,
    values[polygonIndex * 3 + 1] ?? 0,
    values[polygonIndex * 3 + 2] ?? 0,
  ];
}

describe.skipIf(!RUN_SLOW_TRICHRO)('trichro targeted parity gaps', () => {
  it('samples shape width noise using the configured width scale from the original algorithm', () => {
    const noise = new ValueNoise3D(createRandomStream(12345, 'noise'));

    expect(sampleShapeDimensionNoise(noise, 11, 7, 37, 100)).toBe(
      noise.sample(11 / 37, 7 / 37, 100),
    );
  }, PARITY_GAP_TEST_TIMEOUT_MS);

  it('keeps primary and alternate palette field variants independent per cell', () => {
    const params = createTrichroParams();
    params.palette.fieldTension = 100;
    params.palette.lightnessJitter = 0;
    params.palette.singlePaletteMode = false;

    const polygon: PolygonFace = {
      label: 'front',
      points: [
        [100, 100],
        [200, 100],
        [200, 200],
        [100, 200],
      ],
    };
    const scene = createManualScene(
      [createSceneGroup([polygon], [150, 150])],
      createPaletteState(['#111111', '#222222'], ['#aaaaaa', '#bbbbbb']),
      () => 0.5,
    );

    const firstLayer = buildRenderData(scene, params).layers[1];
    expect(firstLayer).toBeDefined();
    if (!firstLayer) {
      throw new Error('Expected a render layer for the test group');
    }

    expect(readPolygonColorTriplet(firstLayer.polygonColors, 0)).not.toEqual(
      readPolygonColorTriplet(firstLayer.polygonAltColors, 0),
    );
  }, PARITY_GAP_TEST_TIMEOUT_MS);

  it('resolves palette picks from each polygon centroid rather than the group centroid', () => {
    const params = createTrichroParams();
    params.palette.fieldTension = 100;
    params.palette.lightnessJitter = 0;
    params.palette.singlePaletteMode = true;

    const leftPolygon: PolygonFace = {
      label: 'front',
      points: [
        [100, 100],
        [200, 100],
        [200, 200],
        [100, 200],
      ],
    };
    const rightPolygon: PolygonFace = {
      label: 'front',
      points: [
        [1800, 100],
        [1900, 100],
        [1900, 200],
        [1800, 200],
      ],
    };
    const scene = createManualScene(
      [createSceneGroup([leftPolygon, rightPolygon], [1000, 150])],
      createPaletteState(['#111111', '#666666', '#eeeeee'], ['#444444', '#888888', '#cccccc']),
      (x) => x / 20,
    );

    const firstLayer = buildRenderData(scene, params).layers[1];
    expect(firstLayer).toBeDefined();
    if (!firstLayer) {
      throw new Error('Expected a render layer for the test group');
    }

    expect(readPolygonColorTriplet(firstLayer.polygonColors, 0)).not.toEqual(
      readPolygonColorTriplet(firstLayer.polygonColors, 1),
    );
  }, PARITY_GAP_TEST_TIMEOUT_MS);

  it('uses the resolved scene background for export instead of re-deriving it from authored params', () => {
    const params = createTrichroParams();
    params.palette.paletteMode = 'bw';

    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);

    expect(resolveExportBackground(renderData)).toBe(scene.paletteState.background);
  }, PARITY_GAP_TEST_TIMEOUT_MS);
});
