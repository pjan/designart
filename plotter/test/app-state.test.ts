/**
 * Tests for SessionManager — the pure logic layer beneath app-state.svelte.ts.
 * AppState itself (the $state wrapper) is excluded from coverage as a reactive
 * integration point; the logic it delegates to is fully covered here.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { SessionManager } from '../src/lib/session-manager.ts';

let manager: SessionManager;
beforeEach(() => {
  manager = new SessionManager();
});

describe('SessionManager.getOrCreate', () => {
  it('calls the factory and returns the result', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    expect(store['seed']).toBe(42);
  });

  it('returns the same object on repeated calls (session persistence)', () => {
    const first = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    const second = manager.getOrCreate('algo-a', () => ({ seed: 99 }));
    expect(first).toBe(second);
    expect(first['seed']).toBe(42); // factory not called again
  });

  it('preserves mutations when the store is retrieved again', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    store['seed'] = 77;
    const again = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    expect(again['seed']).toBe(77);
  });

  it('keeps independent stores for different ids', () => {
    const a = manager.getOrCreate('algo-a', () => ({ seed: 1 }));
    const b = manager.getOrCreate('algo-b', () => ({ color: 'red' }));
    expect(a).not.toBe(b);
    expect(a['seed']).toBe(1);
    expect(b['color']).toBe('red');
  });

  it('restores a previous store after switching', () => {
    const storeA = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    storeA['seed'] = 77;
    manager.getOrCreate('algo-b', () => ({ color: 'red' }));
    const storeAAgain = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    expect(storeAAgain).toBe(storeA);
    expect(storeAAgain['seed']).toBe(77);
  });
});

describe('SessionManager.isDirty', () => {
  it('returns false immediately after getOrCreate (initial commit)', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    expect(manager.isDirty('algo-a', store)).toBe(false);
  });

  it('returns true after a param is mutated', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    store['seed'] = 999;
    expect(manager.isDirty('algo-a', store)).toBe(true);
  });

  it('returns false after committing the mutated params', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    store['seed'] = 999;
    manager.commit('algo-a', store);
    expect(manager.isDirty('algo-a', store)).toBe(false);
  });

  it('returns false for an unknown id (no snapshot)', () => {
    expect(manager.isDirty('unknown', {})).toBe(false);
  });

  it('correctly detects changes in nested values', () => {
    const store = manager.getOrCreate('algo-a', () => ({ layers: [{ type: 'perlin' }] }));
    const layers = store['layers'] as Array<{ type: string }>;
    layers[0] = { type: 'curl' };
    expect(manager.isDirty('algo-a', store)).toBe(true);
  });
});

describe('SessionManager.commit', () => {
  it('clears dirty state after mutation', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    store['seed'] = 123;
    manager.commit('algo-a', store);
    expect(manager.isDirty('algo-a', store)).toBe(false);
  });

  it('does not throw for unknown ids', () => {
    expect(() => manager.commit('unknown', {})).not.toThrow();
  });

  it('a subsequent mutation is dirty again after commit', () => {
    const store = manager.getOrCreate('algo-a', () => ({ seed: 42 }));
    store['seed'] = 1;
    manager.commit('algo-a', store);
    store['seed'] = 2;
    expect(manager.isDirty('algo-a', store)).toBe(true);
  });
});
