import { describe, expect, it } from 'vitest';
import { FIELD_TYPES } from '../../../src/lib/flowfield';
import {
  createModuleLabParams,
  type ModuleLabFlowfieldType,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import {
  buildFlowfieldScene,
  obstacleShapeForParams,
} from '../../../src/lib/algorithms/module-lab/scenes/flowfield-scene.ts';

describe('module-lab flowfield scene', () => {
  const fieldTypes: readonly ModuleLabFlowfieldType[] = FIELD_TYPES;

  it.each(fieldTypes)('builds deterministic scene data for %s', (fieldType) => {
    const params = createModuleLabParams();
    params.scene = 'flowfield';
    params.seed = 6060;
    params.canvasWidth = 256;
    params.canvasHeight = 256;
    params.flowfield.fieldType = fieldType;
    params.flowfield.obstacleMode = 'none';
    params.flowfield.streamlineCount = 12;
    params.flowfield.streamlineLength = 90;
    params.flowfield.vectorSpacing = 48;
    params.flowfield.stepSize = 8;

    const first = buildFlowfieldScene(params);
    const second = buildFlowfieldScene(params);

    expect(first.layer.type).toBe(fieldType);
    expect(first.vectors.length).toBeGreaterThan(0);
    expect(first.streamlines.length).toBeGreaterThan(0);
    expect(sceneSignature(first)).toEqual(sceneSignature(second));
  });

  it('builds editable custom polygon obstacle geometry', () => {
    const params = createModuleLabParams();
    params.scene = 'flowfield';
    params.flowfield.obstacleMode = 'customPolygon';
    params.flowfield.customPolygon = [
      { x: 0.25, y: 0.25 },
      { x: 0.75, y: 0.25 },
      { x: 0.6, y: 0.75 },
      { x: 0.3, y: 0.65 },
    ];

    const obstacle = obstacleShapeForParams(params);

    expect(obstacle?.mode).toBe('customPolygon');
    expect(obstacle?.shape.type).toBe('polygon');
    if (obstacle?.shape.type === 'polygon') {
      expect(obstacle.shape.points).toHaveLength(4);
    }
  });

  it('applies obstacle influence distance and extra obstacle shapes', () => {
    const params = createModuleLabParams();
    params.scene = 'flowfield';
    params.flowfield.obstacleInfluenceMode = 'manual';
    params.flowfield.obstacleInfluenceDistance = 123;

    for (const mode of ['circle', 'ellipse', 'box'] as const) {
      params.flowfield.obstacleMode = mode;
      const obstacle = obstacleShapeForParams(params);
      expect(obstacle?.mode).toBe(mode);
      expect(obstacle?.obstacle.influenceDistance).toBe(123);
    }
  });

  it('uses the placement pipeline when enabled', () => {
    const params = createModuleLabParams();
    params.scene = 'flowfield';
    params.canvasWidth = 320;
    params.canvasHeight = 320;
    params.flowfield.obstacleMode = 'none';
    params.flowfield.placementMode = 'placement';
    params.flowfield.seedGenerator = 'poissonDisk';
    params.flowfield.placementPolicy = 'randomReject';
    params.flowfield.streamlineCount = 16;
    params.flowfield.placementCandidates = 48;
    params.flowfield.placementSpacing = 32;

    const scene = buildFlowfieldScene(params);

    expect(scene.seedPoints.length).toBeGreaterThan(0);
    expect(scene.streamlines.length).toBeGreaterThan(0);
    expect(scene.streamlines.length).toBeLessThanOrEqual(16);
  });
});

function sceneSignature(scene: ReturnType<typeof buildFlowfieldScene>) {
  return {
    layer: scene.layer,
    vectorCount: scene.vectors.length,
    firstVector: scene.vectors[0],
    seedCount: scene.seedPoints.length,
    firstSeed: scene.seedPoints[0],
    streamlineLengths: scene.streamlines.map((line) => Number(line.length.toFixed(3))),
    computed: scene.computedField
      ? {
        cols: scene.computedField.angleCols,
        rows: scene.computedField.angleRows,
        firstAngle: Number((scene.computedField.angles[0] ?? 0).toFixed(6)),
      }
      : null,
  };
}
