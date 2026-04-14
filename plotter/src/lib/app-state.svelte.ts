import type { Algorithm } from '$algorithms/types.ts';
import { SessionManager } from './session-manager.ts';

export class AppState {
  activeAlgorithmId: string | null = $state(null);
  readonly #sessions = new SessionManager();

  setActiveAlgorithm(id: string | null): void {
    this.activeAlgorithmId = id;
  }

  getOrCreateStore<P extends object>(algo: Algorithm<P>): P {
    return this.#sessions.getOrCreate(algo.id, () => algo.createParamStore());
  }

  replaceStore<P extends object>(algo: Algorithm<P>, params: P): P {
    return this.#sessions.replace(algo.id, params);
  }

  isDirty(id: string, currentParams: object): boolean {
    return this.#sessions.isDirty(id, currentParams);
  }

  commit(id: string, params: object): void {
    this.#sessions.commit(id, params);
  }
}

export const appState = new AppState();
