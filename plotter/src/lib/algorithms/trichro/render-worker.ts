import type { SerializedTrichroParams, TrichroParams } from './params.ts';
import { buildRenderData, type TrichroRenderData } from './render-data.ts';
import { generateScene } from './scene.ts';

interface TrichroRenderWorkerRequest {
  params: SerializedTrichroParams;
}

export type TrichroWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; renderData: TrichroRenderData }
  | { type: 'error'; error: string };

self.onmessage = (event: MessageEvent<TrichroRenderWorkerRequest>) => {
  try {
    const params = event.data.params as Readonly<TrichroParams>;
    const progress = (phase: string): void => {
      self.postMessage({ type: 'progress', phase } satisfies TrichroWorkerResponse);
    };
    const scene = generateScene(params, progress);
    const renderData = buildRenderData(scene, params, progress);
    self.postMessage({ type: 'result', renderData } satisfies TrichroWorkerResponse);
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown Trichro render failure',
    } satisfies TrichroWorkerResponse);
  }
};
