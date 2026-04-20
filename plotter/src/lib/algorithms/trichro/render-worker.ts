import type { SerializedTrichroParams, TrichroParams } from './params.ts';
import { buildRenderData, type TrichroRenderData } from './render-data.ts';
import { generateScene } from './scene.ts';

interface TrichroRenderWorkerRequest {
  params: SerializedTrichroParams;
}

type TrichroRenderWorkerResponse =
  | { ok: true; renderData: TrichroRenderData }
  | { ok: false; error: string };

self.onmessage = (event: MessageEvent<TrichroRenderWorkerRequest>) => {
  try {
    const params = event.data.params as Readonly<TrichroParams>;
    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);
    const response: TrichroRenderWorkerResponse = {
      ok: true,
      renderData,
    };
    self.postMessage(response);
  } catch (error) {
    const response: TrichroRenderWorkerResponse = {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown Trichro render failure',
    };
    self.postMessage(response);
  }
};
