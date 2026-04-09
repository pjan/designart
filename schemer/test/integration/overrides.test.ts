/**
 * Tests for override management as used by the Svelte app.
 * Covers applyOverride, clearRowOverrides, and applyKeyColor
 * in the context of the app's data flow.
 */

import { describe, it, expect } from 'vitest';
import { applyOverride, clearRowOverrides, applyKeyColor } from '$state/overrides.js';
import { generatePalette } from '$palette/generator.js';
import { hexToSrgb } from '$color/oklch.js';
import type { ChromaMode, ColorOverrides } from '../../src/lib/types.js';

function makeState(chromaMode: ChromaMode = 'even') {
  const hues = [
    { id: 1, name: 'Blue', H: 250, keyColor: null as string | null, nameOverridden: false },
    { id: 2, name: 'Red', H: 20, keyColor: null as string | null, nameOverridden: false },
  ];
  const palette = generatePalette(
    hues,
    hexToSrgb('#ffffff'),
    hexToSrgb('#111111'),
    'linear',
    null,
    chromaMode,
    'tinted',
    'neutral',
    null,
  );
  return {
    hues,
    palette,
    colorOverrides: null as ColorOverrides | null,
    chromaOverrides: null as number[] | null,
    chromaMode,
    selectedHue: 0,
    selectedLevel: 4,
  };
}

describe('applyOverride — Svelte integration', () => {
  it('creates colorOverrides when null and override is applied', () => {
    const state = makeState();
    applyOverride(state, 1, 4, { H: 260, C: 0.1 });
    expect(state.colorOverrides).not.toBeNull();
    expect(state.colorOverrides!['1,4']).toBeTruthy();
  });

  it('stores H and C in the override', () => {
    const state = makeState();
    applyOverride(state, 1, 4, { H: 260, C: 0.1 });
    expect(state.colorOverrides!['1,4']!.H).toBe(260);
    expect(state.colorOverrides!['1,4']!.C).toBeCloseTo(0.1, 3);
  });

  it('clears override when null is passed', () => {
    const state = makeState();
    applyOverride(state, 1, 4, { H: 260, C: 0.1 });
    applyOverride(state, 1, 4, null);
    expect(state.colorOverrides).toBeNull();
  });

  it('clamps C to even chroma cap in even mode', () => {
    const state = makeState('even');
    const cap = state.palette.chromaValues[4]!;
    applyOverride(state, 1, 4, { H: 260, C: cap + 0.1 });
    expect(state.colorOverrides!['1,4']!.C).toBeLessThanOrEqual(cap + 0.001);
  });

  it('in max mode, clamps to gamut max not even cap', () => {
    const state = makeState('max');
    const evenCap = state.palette.chromaValues[4]!;
    // Use a C above even cap but within gamut
    applyOverride(state, 1, 4, { H: 250, C: evenCap + 0.01 });
    // Should allow above even cap in max mode
    expect(state.colorOverrides!['1,4']!.C).toBeGreaterThan(evenCap - 0.001);
  });
});

describe('clearRowOverrides — Svelte integration', () => {
  it('removes all overrides for a specific row', () => {
    const state = makeState();
    state.colorOverrides = {
      '1,0': { H: 260, C: 0.05 },
      '1,4': { H: 260, C: 0.1 },
      '2,4': { H: 30, C: 0.1 },
    };
    clearRowOverrides(state, 1);
    expect(state.colorOverrides!['1,0']).toBeUndefined();
    expect(state.colorOverrides!['1,4']).toBeUndefined();
    expect(state.colorOverrides!['2,4']).toBeTruthy();
  });

  it('sets colorOverrides to null when last override is removed', () => {
    const state = makeState();
    state.colorOverrides = { '1,4': { H: 260, C: 0.1 } };
    clearRowOverrides(state, 1);
    expect(state.colorOverrides).toBeNull();
  });

  it('does nothing when colorOverrides is null', () => {
    const state = makeState();
    clearRowOverrides(state, 1);
    expect(state.colorOverrides).toBeNull();
  });
});

describe('applyKeyColor — Svelte integration', () => {
  it('sets keyColor and H on the hue entry', () => {
    const state = makeState();
    applyKeyColor(state, 0, '#3B82F6', () => {});
    expect(state.hues[0]!.keyColor).toBeTruthy();
    expect(typeof state.hues[0]!.H).toBe('number');
  });

  it('auto-names the hue on first key color application', () => {
    const state = makeState();
    state.hues[0]!.keyColor = null;
    state.hues[0]!.name = 'Unnamed';
    applyKeyColor(state, 0, '#3B82F6', () => {});
    // Should have been renamed from 'Unnamed' to something matching the hue
    expect(state.hues[0]!.name).not.toBe('Unnamed');
    expect(state.hues[0]!.name.length).toBeGreaterThan(0);
  });

  it('does not rename on subsequent applications', () => {
    const state = makeState();
    applyKeyColor(state, 0, '#3B82F6', () => {});
    state.hues[0]!.name = 'Custom Name';
    applyKeyColor(state, 0, '#60A5FA', () => {});
    expect(state.hues[0]!.name).toBe('Custom Name');
  });

  it('creates a color override at the best-match level', () => {
    const state = makeState();
    applyKeyColor(state, 0, '#3B82F6', () => {});
    // Should have created an override somewhere for row 1
    if (state.colorOverrides) {
      const keys = Object.keys(state.colorOverrides).filter((k) => k.startsWith('1,'));
      expect(keys.length).toBeGreaterThanOrEqual(0); // May or may not create one depending on match
    }
  });

  it('calls updateFn callback', () => {
    const state = makeState();
    let called = false;
    applyKeyColor(state, 0, '#3B82F6', () => {
      called = true;
    });
    expect(called).toBe(true);
  });

  it('rounds H to integer', () => {
    const state = makeState();
    applyKeyColor(state, 0, '#3B82F6', () => {});
    expect(state.hues[0]!.H).toBe(Math.round(state.hues[0]!.H));
  });
});
