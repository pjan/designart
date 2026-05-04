import { describe, expect, it } from 'vitest';
import { createFidenzaParams } from '../../../src/lib/algorithms/fidenza/params.ts';
import { generateScene } from '../../../src/lib/algorithms/fidenza/scene.ts';
import type { FidenzaWorkerResponse } from '../../../src/lib/algorithms/fidenza/render-worker.ts';

function fastParams() {
  const params = createFidenzaParams();
  params.shape.canvasWidth = 200;
  params.shape.canvasHeight = 200;
  params.shape.maxSpawnAttempts = 10;
  params.shape.maxGenerationTime = 3000;
  params.shape.maxSteps = 30;
  params.shape.minCurveLength = 3;
  return params;
}

describe('FidenzaWorkerResponse', () => {
  it('result scene is fully JSON-serialisable (no functions or class instances)', () => {
    const scene = generateScene(fastParams());
    const serialised = JSON.parse(JSON.stringify(scene)) as typeof scene;

    expect(serialised.canvasWidth).toBe(scene.canvasWidth);
    expect(serialised.canvasHeight).toBe(scene.canvasHeight);
    expect(serialised.curves.length).toBe(scene.curves.length);
    expect(serialised.background).toBe(scene.background);
  });

  it('result scene survives a structured-clone round-trip intact', () => {
    const scene = generateScene(fastParams());
    const cloned = structuredClone(scene);

    expect(cloned.canvasWidth).toBe(scene.canvasWidth);
    expect(cloned.curves.length).toBe(scene.curves.length);
    for (let i = 0; i < scene.curves.length; i++) {
      expect(cloned.curves[i]?.points).toEqual(scene.curves[i]?.points);
      expect(cloned.curves[i]?.segmentRanges).toEqual(scene.curves[i]?.segmentRanges);
      expect(cloned.curves[i]?.segmentColors).toEqual(scene.curves[i]?.segmentColors);
    }
  });

  it('FidenzaWorkerResponse discriminates on type', () => {
    // Type-level check: all three variants exist and are discriminated by `type`
    const progress: FidenzaWorkerResponse = { type: 'progress', phase: 'Building flow field' };
    const result: FidenzaWorkerResponse = { type: 'result', scene: generateScene(fastParams()) };
    const error: FidenzaWorkerResponse = { type: 'error', error: 'oops' };

    expect(progress.type).toBe('progress');
    expect(result.type).toBe('result');
    expect(error.type).toBe('error');
  });
});
