import { describe, it, expect } from 'vitest';
import { serializeState, deserializeState, applyStateToStore } from '../src/lib/url-state.js';
import type { SerializableStore, UrlStateV1, SpacingMode } from '../src/lib/types.js';

function makeStore(overrides: Partial<SerializableStore> = {}): SerializableStore {
  return {
    hues: [
      { id: 1, name: 'Blue', H: 250, keyColor: null, nameOverridden: false },
      { id: 2, name: 'Red', H: 25, keyColor: '#ff0000', nameOverridden: true },
    ],
    bgLight: '#ffffff',
    bgDark: '#111111',
    spacingMode: 'linear',
    chromaMode: 'even',
    chromaOverrides: null,
    colorOverrides: null,
    grayMode: 'tinted',
    paletteMode: 'neutral',
    ...overrides,
  };
}

describe('serializeState', () => {
  it('returns a non-empty base64 string', () => {
    const result = serializeState(makeStore());
    expect(typeof result).toBe('string');
    expect(result!.length).toBeGreaterThan(0);
  });

  it('omits keyColor when null', () => {
    const encoded = serializeState(makeStore());
    const decoded = JSON.parse(atob(encoded!));
    expect(decoded.hues[0]).not.toHaveProperty('k');
  });

  it('includes keyColor when set', () => {
    const encoded = serializeState(makeStore());
    const decoded = JSON.parse(atob(encoded!));
    expect(decoded.hues[1].k).toBe('#ff0000');
  });

  it('includes nameOverridden flag only when true', () => {
    const encoded = serializeState(makeStore());
    const decoded = JSON.parse(atob(encoded!));
    expect(decoded.hues[0]).not.toHaveProperty('no');
    expect(decoded.hues[1].no).toBe(true);
  });

  it('serializes chromaOverrides when set', () => {
    const encoded = serializeState(makeStore({ chromaOverrides: [0.1, 0.2] }));
    const decoded = JSON.parse(atob(encoded!));
    expect(decoded.chromaOv).toEqual([0.1, 0.2]);
  });

  it('serializes colorOverrides when set', () => {
    const colorOv = { '1,4': { H: 250, C: 0.1 } };
    const encoded = serializeState(makeStore({ colorOverrides: colorOv }));
    const decoded = JSON.parse(atob(encoded!));
    expect(decoded.colorOv).toEqual(colorOv);
  });
});

describe('deserializeState', () => {
  it('returns null for empty hash', () => {
    expect(deserializeState('')).toBeNull();
    expect(deserializeState(null)).toBeNull();
  });

  it('returns null for hash with no s= param', () => {
    expect(deserializeState('#foo=bar')).toBeNull();
  });

  it('returns null for invalid base64', () => {
    expect(deserializeState('#s=!!!notbase64!!!')).toBeNull();
  });

  it('returns null for wrong version', () => {
    const bad = btoa(JSON.stringify({ v: 99, hues: [], bg: [] }));
    expect(deserializeState(`#s=${bad}`)).toBeNull();
  });

  it('round-trips through serialize → deserialize', () => {
    const store = makeStore();
    const encoded = serializeState(store);
    const state = deserializeState(`#s=${encoded!}`);
    expect(state).not.toBeNull();
    expect(state!.hues).toHaveLength(2);
    expect(state!.hues[0]!.n).toBe('Blue');
    expect(state!.hues[1]!.k).toBe('#ff0000');
    expect(state!.bg).toEqual(['#ffffff', '#111111']);
  });

  it('handles hash without leading #', () => {
    const store = makeStore();
    const encoded = serializeState(store);
    const state = deserializeState(`s=${encoded!}`);
    expect(state).not.toBeNull();
  });
});

describe('applyStateToStore', () => {
  it('restores hues with new ids from nextId', () => {
    const store = makeStore();
    const encoded = serializeState(store);
    const state = deserializeState(`#s=${encoded!}`);

    let counter = 100;
    const target = {} as unknown as SerializableStore;
    applyStateToStore(target, state!, () => counter++);

    expect(target.hues[0]!.id).toBe(100);
    expect(target.hues[1]!.id).toBe(101);
    expect(target.hues[0]!.name).toBe('Blue');
    expect(target.hues[0]!.H).toBe(250);
    expect(target.hues[0]!.keyColor).toBeNull();
    expect(target.hues[1]!.keyColor).toBe('#ff0000');
    expect(target.hues[1]!.nameOverridden).toBe(true);
  });

  it('restores all palette settings', () => {
    const original = makeStore({
      chromaOverrides: [0.1, 0.15],
      colorOverrides: { '1,4': { H: 200, C: 0.08 } },
      spacingMode: 'perceptual' as SpacingMode,
      grayMode: 'neutral',
    });
    const encoded = serializeState(original);
    const state = deserializeState(`#s=${encoded!}`);
    const target = {} as unknown as SerializableStore;
    applyStateToStore(target, state!, () => 1);

    expect(target.bgLight).toBe('#ffffff');
    expect(target.bgDark).toBe('#111111');
    expect(target.spacingMode).toBe('perceptual');
    expect(target.chromaOverrides).toEqual([0.1, 0.15]);
    expect(target.colorOverrides).toEqual({ '1,4': { H: 200, C: 0.08 } });
    expect(target.grayMode).toBe('neutral');
  });

  it('defaults missing optional fields gracefully', () => {
    const minimal = {
      v: 1,
      hues: [{ n: 'Blue', H: 250 }],
      bg: ['#fff', '#000'],
    } as unknown as UrlStateV1;
    const target = {} as unknown as SerializableStore;
    applyStateToStore(target, minimal, () => 1);

    expect(target.chromaOverrides).toBeNull();
    expect(target.colorOverrides).toBeNull();
    expect(target.spacingMode).toBe('linear');
    expect(target.chromaMode).toBe('even');
    expect(target.grayMode).toBe('tinted');
    expect(target.paletteMode).toBe('neutral');
  });
});
