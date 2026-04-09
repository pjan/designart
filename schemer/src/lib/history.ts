/**
 * Snapshot-based undo/redo history.
 *
 * Snapshots are base64 strings produced by serializeState — the same format
 * written to the URL hash. History is commit-granular: a snapshot is pushed
 * after each committed mutation (drag release, input blur, button click),
 * not on every intermediate change.
 *
 * After undo/redo, the $effect in App.svelte will re-serialize state and call
 * push() with the restored snapshot. That snapshot already sits at the top of
 * #past, so push()'s deduplication silently discards it — no suppression flag
 * or timing-sensitive queueMicrotask needed.
 *
 * Usage:
 *   history.push(snapshot)      — call after every committed state change
 *   history.undo(store, nextId) — restores previous state
 *   history.redo(store, nextId) — re-applies an undone state
 *   history.canUndo             — true if undo is available
 *   history.canRedo             — true if redo is available
 */

import { deserializeState, applyStateToStore } from './url-state.js';
import type { SerializableStore } from './types.js';

const MAX_HISTORY = 100;

export class History {
  #past: string[] = [];
  #future: string[] = [];

  get canUndo(): boolean {
    return this.#past.length > 1;
  }
  get canRedo(): boolean {
    return this.#future.length > 0;
  }

  /**
   * Push a new snapshot. Clears the redo stack.
   * Consecutive identical snapshots are deduplicated.
   */
  push(snapshot: string | null): void {
    if (!snapshot) return;
    if (this.#past.length > 0 && this.#past[this.#past.length - 1] === snapshot) return;
    this.#past.push(snapshot);
    if (this.#past.length > MAX_HISTORY) this.#past.shift();
    this.#future = [];
  }

  undo(store: SerializableStore, nextId: () => number): void {
    if (!this.canUndo) return;
    const current = this.#past.pop()!;
    this.#future.push(current);
    this.#apply(store, this.#past[this.#past.length - 1]!, nextId);
  }

  redo(store: SerializableStore, nextId: () => number): void {
    if (!this.canRedo) return;
    const next = this.#future.pop()!;
    this.#past.push(next);
    this.#apply(store, next, nextId);
  }

  #apply(store: SerializableStore, snapshot: string, nextId: () => number): void {
    const state = deserializeState(`#s=${snapshot}`);
    if (!state) return;
    applyStateToStore(store, state, nextId);
  }
}

export const history = new History();
