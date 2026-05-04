import type { FidenzaParams, SerializedFidenzaParams } from './params.ts';
import { generateScene } from './scene.ts';
import type { FidenzaScene } from './scene.ts';

type WorkerRequest = { params: SerializedFidenzaParams };

// FidenzaScene is fully JSON-serialisable — structured clone is sufficient.
// Typical scene: ~200 curves × ~100 points = ~20K points, no TypedArray transfer needed.
export type FidenzaWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; scene: FidenzaScene }
  | { type: 'error'; error: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const params = event.data.params as Readonly<FidenzaParams>;
    const scene = generateScene(params, (phase) => {
      self.postMessage({ type: 'progress', phase } satisfies FidenzaWorkerResponse);
    });
    self.postMessage({ type: 'result', scene } satisfies FidenzaWorkerResponse);
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown fidenza render failure',
    } satisfies FidenzaWorkerResponse);
  }
};
