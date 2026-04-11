/**
 * Pure, framework-agnostic session state manager.
 * Handles per-algorithm param stores and dirty tracking.
 * Kept separate from app-state.svelte.ts so it can be tested without Svelte compilation.
 */
export class SessionManager {
  readonly #sessionStores = new Map<string, Record<string, unknown>>();
  readonly #committedSnapshots = new Map<string, string>();

  getOrCreate<P extends Record<string, unknown>>(id: string, factory: () => P): P {
    let store = this.#sessionStores.get(id) as P | undefined;
    if (store === undefined) {
      store = factory();
      this.#sessionStores.set(id, store);
      this.commit(id, store);
    }
    return store;
  }

  isDirty(id: string, currentParams: Record<string, unknown>): boolean {
    const snapshot = this.#committedSnapshots.get(id);
    if (snapshot === undefined) return false;
    return JSON.stringify(currentParams) !== snapshot;
  }

  commit(id: string, params: Record<string, unknown>): void {
    this.#committedSnapshots.set(id, JSON.stringify(params));
  }
}
