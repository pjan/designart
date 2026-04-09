/**
 * Tests for contrast overlay computation as used by PaletteGrid.
 * Mirrors root test/ui/contrast-overlay.test.js but validates the
 * integration with the Svelte app's store and component data flow.
 */

import { describe, it, expect } from 'vitest';
import { computeOverlayData } from '$ui/contrast-overlay.js';
import { generatePalette } from '$palette/generator.js';
import { DEFAULT_HUES } from '$palette/presets.js';
import { hexToSrgb } from '$color/oklch.js';

function makePalette() {
  return generatePalette(
    DEFAULT_HUES.map((h) => ({ ...h })),
    hexToSrgb('#ffffff'),
    hexToSrgb('#111111'),
    'linear',
    null,
    'even',
    'tinted',
    'neutral',
    null,
  );
}

describe('computeOverlayData — Svelte integration', () => {
  it('returns null when overlay is inactive', () => {
    const p = makePalette();
    expect(
      computeOverlayData(p, 0, 4, { active: false, reference: 'level-0', role: 'background' }),
    ).toBeNull();
  });

  it('returns 2D array matching palette dimensions when active', () => {
    const p = makePalette();
    const data = computeOverlayData(p, 0, 4, {
      active: true,
      reference: 'level-0',
      role: 'background',
    });
    expect(data).not.toBeNull();
    expect(data!.length).toBe(p.rows.length);
    expect(data![0]!.length).toBe(p.rows[0]!.colors.length);
  });

  it('each cell has text and color properties', () => {
    const p = makePalette();
    const data = computeOverlayData(p, 0, 4, {
      active: true,
      reference: 'level-0',
      role: 'background',
    });
    expect(data![0]![0]).toHaveProperty('text');
    expect(data![0]![0]).toHaveProperty('color');
    expect(typeof data![0]![0]!.text).toBe('string');
  });

  it('text color is black or white for readability', () => {
    const p = makePalette();
    const data = computeOverlayData(p, 0, 4, {
      active: true,
      reference: 'level-0',
      role: 'background',
    });
    for (const row of data!) {
      for (const cell of row) {
        expect(['#000000', '#ffffff']).toContain(cell.color);
      }
    }
  });

  it('reference=selected uses the selected cell', () => {
    const p = makePalette();
    const data = computeOverlayData(p, 1, 4, {
      active: true,
      reference: 'selected',
      role: 'background',
    });
    // The selected cell's contrast against itself should be 0
    expect(data![1]![4]!.text).toBe('0');
  });

  it('reference=white works', () => {
    const p = makePalette();
    const data = computeOverlayData(p, 0, 0, {
      active: true,
      reference: 'white',
      role: 'background',
    });
    expect(data).not.toBeNull();
    // White on white-ish (level 100) should have low contrast
    expect(parseInt(data![0]![0]!.text)).toBeLessThan(10);
  });

  it('foreground vs background role produces different values', () => {
    const p = makePalette();
    const fg = computeOverlayData(p, 0, 4, {
      active: true,
      reference: 'level-0',
      role: 'foreground',
    });
    const bg = computeOverlayData(p, 0, 4, {
      active: true,
      reference: 'level-0',
      role: 'background',
    });
    // At least some cells should differ (APCA is polarity-aware)
    let anyDiffer = false;
    for (let i = 0; i < fg!.length; i++) {
      for (let j = 0; j < fg![i]!.length; j++) {
        if (fg![i]![j]!.text !== bg![i]![j]!.text) {
          anyDiffer = true;
          break;
        }
      }
    }
    expect(anyDiffer).toBe(true);
  });
});
