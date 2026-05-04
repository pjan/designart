import type { SerializedStairwavesParams, StairwavesParams } from './params.ts';
import { generateStairwavesScene } from './scene.ts';
import type { StairwavesScene } from './scene.ts';

type WorkerRequest = { params: SerializedStairwavesParams };

export type StairwavesWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; scene: StairwavesScene }
  | { type: 'error'; error: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const params = event.data.params as Readonly<StairwavesParams>;
    self.postMessage({ type: 'progress', phase: 'Generating' } satisfies StairwavesWorkerResponse);
    const scene = generateStairwavesScene(params);
    self.postMessage({ type: 'result', scene } satisfies StairwavesWorkerResponse);
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown stairwaves render failure',
    } satisfies StairwavesWorkerResponse);
  }
};
