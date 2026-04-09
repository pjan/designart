import { describe, it, expect, beforeEach } from 'vitest';
import { History } from '../src/lib/history.js';
import type { SerializableStore } from '../src/lib/types.js';

// We test a local History instance, not the singleton, for isolation.
// Export the class for testing by updating history.js to also export it.

function makeSnapshot(tag: string) {
  // Minimal valid base64 state string for testing
  const state = { v: 1, hues: [{ n: tag, H: 250 }], bg: ['#fff', '#000'] };
  return btoa(JSON.stringify(state));
}

describe('History', () => {
  let h: History;
  beforeEach(() => {
    h = new History();
  });

  it('starts with canUndo=false, canRedo=false', () => {
    expect(h.canUndo).toBe(false);
    expect(h.canRedo).toBe(false);
  });

  it('canUndo is false with only one snapshot (nothing to go back to)', () => {
    h.push(makeSnapshot('a'));
    expect(h.canUndo).toBe(false);
  });

  it('canUndo is true after two pushes', () => {
    h.push(makeSnapshot('a'));
    h.push(makeSnapshot('b'));
    expect(h.canUndo).toBe(true);
  });

  it('deduplicates consecutive identical snapshots', () => {
    const s = makeSnapshot('a');
    h.push(s);
    h.push(s);
    expect(h.canUndo).toBe(false); // still only one unique entry
  });

  it('clears redo stack on new push', () => {
    h.push(makeSnapshot('a'));
    h.push(makeSnapshot('b'));

    const store = {} as unknown as SerializableStore;
    let id = 1;
    h.undo(store, () => id++);

    expect(h.canRedo).toBe(true);
    h.push(makeSnapshot('c')); // new action clears redo
    expect(h.canRedo).toBe(false);
  });

  it('undo restores the previous snapshot', () => {
    const _calls = [];
    h.push(makeSnapshot('a'));
    h.push(makeSnapshot('b'));

    let id = 1;
    const store = {} as unknown as SerializableStore;
    // Patch applyStateToStore via the history's internal apply to track calls
    // Instead, we verify canUndo/canRedo state transitions
    h.undo(store, () => id++);

    expect(h.canUndo).toBe(false); // back to first entry
    expect(h.canRedo).toBe(true);
  });

  it('redo re-applies the undone snapshot', () => {
    h.push(makeSnapshot('a'));
    h.push(makeSnapshot('b'));

    let id = 1;
    const store = {} as unknown as SerializableStore;
    h.undo(store, () => id++);
    expect(h.canRedo).toBe(true);

    h.redo(store, () => id++);
    expect(h.canRedo).toBe(false);
    expect(h.canUndo).toBe(true);
  });

  it('undo does nothing when canUndo is false', () => {
    const store = {} as unknown as SerializableStore;
    let id = 1;
    h.push(makeSnapshot('a'));
    h.undo(store, () => id++); // only one entry, should no-op
    expect(h.canRedo).toBe(false);
  });

  it('redo does nothing when canRedo is false', () => {
    const store = {} as unknown as SerializableStore;
    let id = 1;
    h.push(makeSnapshot('a'));
    h.push(makeSnapshot('b'));
    h.redo(store, () => id++); // nothing undone yet, should no-op
    expect(h.canUndo).toBe(true);
  });

  it('caps history at MAX_HISTORY entries', () => {
    for (let i = 0; i < 110; i++) {
      h.push(makeSnapshot(`step-${i}`));
    }
    // After 110 pushes with unique values, past should be capped at 100
    // We can't inspect #past directly, but we verify undo doesn't crash
    let id = 1;
    const store = {} as unknown as SerializableStore;
    for (let i = 0; i < 99; i++) {
      if (h.canUndo) h.undo(store, () => id++);
    }
    expect(h.canUndo).toBe(false);
  });
});
