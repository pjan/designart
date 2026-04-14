/**
 * Pure, framework-agnostic session state manager.
 * Handles per-algorithm param stores and dirty tracking.
 * Kept separate from app-state.svelte.ts so it can be tested without Svelte compilation.
 */
export class SessionManager {
  readonly #sessionStores = new Map<string, object>();
  readonly #committedSnapshots = new Map<string, string>();

  getOrCreate<P extends object>(id: string, factory: () => P): P {
    let store = this.#sessionStores.get(id) as P | undefined;
    if (store === undefined) {
      store = factory();
      this.#sessionStores.set(id, store);
      this.commit(id, store);
    }
    return store;
  }

  isDirty(id: string, currentParams: object): boolean {
    const snapshot = this.#committedSnapshots.get(id);
    if (snapshot === undefined) return false;
    return JSON.stringify(currentParams) !== snapshot;
  }

  replace<P extends object>(id: string, params: P): P {
    this.#sessionStores.set(id, params);
    this.commit(id, params);
    return params;
  }

  commit(id: string, params: object): void {
    this.#committedSnapshots.set(id, JSON.stringify(params));
  }
}
