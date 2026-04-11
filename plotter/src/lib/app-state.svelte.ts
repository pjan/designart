import type { Algorithm } from '$algorithms/types.ts';
import { SessionManager } from './session-manager.ts';

export class AppState {
  activeAlgorithmId: string | null = $state(null);
  readonly #sessions = new SessionManager();

  setActiveAlgorithm(id: string | null): void {
    this.activeAlgorithmId = id;
  }

  getOrCreateStore<P extends Record<string, unknown>>(algo: Algorithm<P>): P {
    return this.#sessions.getOrCreate(algo.id, () => algo.createParamStore());
  }

  isDirty(id: string, currentParams: Record<string, unknown>): boolean {
    return this.#sessions.isDirty(id, currentParams);
  }

  commit(id: string, params: Record<string, unknown>): void {
    this.#sessions.commit(id, params);
  }
}

export const appState = new AppState();
