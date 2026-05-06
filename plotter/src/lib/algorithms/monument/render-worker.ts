import type { SerializedMonumentParams } from './params.ts';
import { createDefaultMonumentDomains } from './params.ts';
import { generateMonumentScene, type MonumentScene } from './scene.ts';

export type MonumentWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; scene: MonumentScene }
  | { type: 'error'; error: string };

interface MonumentWorkerRequest {
  params: SerializedMonumentParams;
}

function post(message: MonumentWorkerResponse): void {
  self.postMessage(message);
}

self.onmessage = (event: MessageEvent<MonumentWorkerRequest>) => {
  try {
    post({ type: 'progress', phase: 'Building grid' });
    const params = {
      ...createDefaultMonumentDomains(),
      ...event.data.params,
      toJSON: () => event.data.params,
    };
    post({ type: 'progress', phase: 'Preparing material' });
    const scene = generateMonumentScene(params);
    post({ type: 'result', scene });
  } catch (error) {
    post({ type: 'error', error: error instanceof Error ? error.message : String(error) });
  }
};
