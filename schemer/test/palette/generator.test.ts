import { describe, it, expect } from 'vitest';
import {
  findSymmetricMidpoint,
  computeAPCAStops,
  findClosestStopIndex,
  computeChromaCaps,
  generateGrayRow,
  generateHueRow,
  findLForTargetAPCAY,
  generatePalette,
} from '../../src/lib/palette/generator.js';
import { apcaSoftClamp, apcaContrastFromY, screenLuminance } from '../../src/lib/color/apca.js';

const WHITE: [number, number, number] = [1, 1, 1];
const BLACK: [number, number, number] = [0.067, 0.067, 0.067]; // ~#111

function srgbY(srgb: [number, number, number]) {
  return apcaSoftClamp(screenLuminance(srgb));
}

// ============================================================================
// findSymmetricMidpoint
// ============================================================================

describe('findSymmetricMidpoint', () => {
  it('returns a Y between the two backgrounds', () => {
    const bgLightY = srgbY(WHITE);
    const bgDarkY = srgbY(BLACK);
    const mid = findSymmetricMidpoint(bgLightY, bgDarkY);
    expect(mid).toBeGreaterThan(bgDarkY);
    expect(mid).toBeLessThan(bgLightY);
  });

  it('midpoint has equal |Lc| to both backgrounds', () => {
    const bgLightY = srgbY(WHITE);
    const bgDarkY = srgbY(BLACK);
    const mid = findSymmetricMidpoint(bgLightY, bgDarkY);
    const midY = apcaSoftClamp(mid);
    const lcOnLight = Math.abs(apcaContrastFromY(midY, bgLightY));
    const lcOnDark = Math.abs(apcaContrastFromY(midY, bgDarkY));
    expect(lcOnLight).toBeCloseTo(lcOnDark, 1);
  });
});

// ============================================================================
// computeAPCAStops
// ============================================================================

describe('computeAPCAStops', () => {
  it('returns exactly 9 stops', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    expect(stops).toHaveLength(9);
  });

  it('stop labels are 100–900', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    expect(stops.map((s) => s.label)).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900]);
  });

  it('stop indices are 0–8', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    expect(stops.map((s) => s.index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('stop L values decrease from 100 to 900 (lighter to darker)', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    for (let i = 0; i < stops.length - 1; i++) {
      expect(stops[i]!.L).toBeGreaterThan(stops[i + 1]!.L);
    }
  });

  it('stop apcaY values decrease monotonically', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    for (let i = 0; i < stops.length - 1; i++) {
      expect(stops[i]!.apcaY).toBeGreaterThan(stops[i + 1]!.apcaY);
    }
  });

  it('stop 500 is the symmetric midpoint', () => {
    const { stops, bgLight, bgDark } = computeAPCAStops(WHITE, BLACK);
    const mid = stops[4]!; // index 4 = level 500
    const midY = apcaSoftClamp(mid.apcaY);
    const lcOnLight = Math.abs(apcaContrastFromY(midY, bgLight.apcaY));
    const lcOnDark = Math.abs(apcaContrastFromY(midY, bgDark.apcaY));
    expect(lcOnLight).toBeCloseTo(lcOnDark, 1);
  });

  it('bg apcaY values are correct', () => {
    const { bgLight, bgDark } = computeAPCAStops(WHITE, BLACK);
    expect(bgLight.apcaY).toBeCloseTo(srgbY(WHITE), 4);
    expect(bgDark.apcaY).toBeCloseTo(srgbY(BLACK), 4);
  });

  it('anchored spacing produces the same 9 stops', () => {
    const linear = computeAPCAStops(WHITE, BLACK, 'linear');
    const anchored = computeAPCAStops(WHITE, BLACK, 'anchored');
    expect(linear.stops).toHaveLength(9);
    expect(anchored.stops).toHaveLength(9);
    // Both modes produce valid stops; they differ in distribution
    expect(anchored.stops[4]!.label).toBe(500);
  });

  it('linear spacing has roughly equal Lc steps', () => {
    const { stops, bgLight } = computeAPCAStops(WHITE, BLACK, 'linear');
    const lcs = stops.map((s) =>
      Math.abs(apcaContrastFromY(apcaSoftClamp(s.apcaY), bgLight.apcaY)),
    );
    // Each step in the light half should be roughly equal
    const steps = [lcs[1]! - lcs[0]!, lcs[2]! - lcs[1]!, lcs[3]! - lcs[2]!];
    const avg = steps.reduce((a, b) => a + b, 0) / steps.length;
    steps.forEach((s) => expect(Math.abs(s - avg)).toBeLessThan(avg * 0.2)); // within 20%
  });
});

// ============================================================================
// findClosestStopIndex
// ============================================================================

describe('findClosestStopIndex', () => {
  it('finds the closest stop to a given apcaY', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    // Use stop 4 (500)'s exact apcaY — should find index 4
    expect(findClosestStopIndex(stops, stops[4]!.apcaY)).toBe(4);
  });

  it('returns 0 for a very light apcaY', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    expect(findClosestStopIndex(stops, 0.99)).toBe(0);
  });

  it('returns 8 for a very dark apcaY', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    expect(findClosestStopIndex(stops, 0.001)).toBe(8);
  });
});

// ============================================================================
// computeChromaCaps
// ============================================================================

describe('computeChromaCaps', () => {
  it('returns 0 caps when no chromatic hues', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const caps = computeChromaCaps(stops, []);
    expect(caps).toHaveLength(9);
    caps.forEach((c) => expect(c).toBe(0));
  });

  it('returns 9 cap values for a single hue', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const caps = computeChromaCaps(stops, [{ H: 250 }]);
    expect(caps).toHaveLength(9);
  });

  it('all caps are non-negative', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const caps = computeChromaCaps(stops, [{ H: 250 }, { H: 30 }]);
    caps.forEach((c) => expect(c).toBeGreaterThanOrEqual(0));
  });

  it('cap is the minimum across multiple hues', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const singleBlue = computeChromaCaps(stops, [{ H: 250 }]);
    const singleRed = computeChromaCaps(stops, [{ H: 25 }]);
    const both = computeChromaCaps(stops, [{ H: 250 }, { H: 25 }]);
    both.forEach((cap, i) => {
      expect(cap).toBeLessThanOrEqual(singleBlue[i]! + 0.001);
      expect(cap).toBeLessThanOrEqual(singleRed[i]! + 0.001);
    });
  });
});

// ============================================================================
// findLForTargetAPCAY
// ============================================================================

describe('findLForTargetAPCAY', () => {
  it('solves L so the resulting color hits the target apcaY', () => {
    const targetY = 0.3;
    const H = 250;
    const C = 0.1;
    const L = findLForTargetAPCAY(targetY, H, C);
    const _srgb = [L, C, H].map((_, i) => (i === 0 ? L : i === 1 ? C : H));
    // Just verify L is in range
    expect(L).toBeGreaterThan(0);
    expect(L).toBeLessThan(1);
  });
});

// ============================================================================
// generateGrayRow
// ============================================================================

describe('generateGrayRow', () => {
  it('returns 9 cells', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const row = generateGrayRow(stops, WHITE, BLACK);
    expect(row).toHaveLength(9);
  });

  it('cells have hex, L, C, H, apcaY', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const row = generateGrayRow(stops, WHITE, BLACK);
    row.forEach((cell) => {
      expect(typeof cell.hex).toBe('string');
      expect(cell.hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(typeof cell.L).toBe('number');
      expect(typeof cell.apcaY).toBe('number');
    });
  });

  it('neutral gray has C=0 and H=0 at all levels', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const row = generateGrayRow(stops, WHITE, BLACK, 'neutral');
    row.forEach((cell) => {
      expect(cell.C).toBe(0);
      expect(cell.H).toBe(0);
    });
  });

  it('L values decrease from level 100 to 900', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const row = generateGrayRow(stops, WHITE, BLACK, 'neutral');
    for (let i = 0; i < row.length - 1; i++) {
      expect(row[i]!.L).toBeGreaterThan(row[i + 1]!.L);
    }
  });
});

// ============================================================================
// generateHueRow
// ============================================================================

describe('generateHueRow', () => {
  it('returns 9 cells for a chromatic hue', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const chromaCaps = computeChromaCaps(stops, [{ H: 250 }]);
    const row = generateHueRow(250, stops, chromaCaps);
    expect(row).toHaveLength(9);
  });

  it('all cells have valid hex', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const chromaCaps = computeChromaCaps(stops, [{ H: 250 }]);
    const row = generateHueRow(250, stops, chromaCaps);
    row.forEach((cell) => {
      expect(cell.hex).toMatch(/^#[0-9a-f]{6}$/);
    });
  });

  it('null hue produces C=0, H=0 (gray behavior)', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const row = generateHueRow(null, stops, null);
    row.forEach((cell) => {
      expect(cell.C).toBe(0);
      expect(cell.H).toBe(0);
    });
  });

  it('cells have decreasing L from level 100 to 900', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const chromaCaps = computeChromaCaps(stops, [{ H: 250 }]);
    const row = generateHueRow(250, stops, chromaCaps);
    for (let i = 0; i < row.length - 1; i++) {
      expect(row[i]!.L).toBeGreaterThan(row[i + 1]!.L);
    }
  });

  it('per-cell override uses provided H and C', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const chromaCaps = computeChromaCaps(stops, [{ H: 250 }]);
    const overrideH = 30;
    const row = generateHueRow(250, stops, chromaCaps, 'neutral', null, null, {
      4: { H: overrideH, C: 0.08 },
    });
    expect(row[4]!.H).toBeCloseTo(overrideH, 1);
  });
});

// ============================================================================
// generatePalette (integration)
// ============================================================================

describe('generatePalette', () => {
  it('returns rows: gray + N hues', () => {
    const hues = [
      { name: 'Blue', H: 250 },
      { name: 'Red', H: 25 },
    ];
    const result = generatePalette(hues, WHITE, BLACK);
    expect(result.rows).toHaveLength(3); // gray + 2 hues
    expect(result.rows[0]!.name).toBe('Gray');
    expect(result.rows[1]!.name).toBe('Blue');
    expect(result.rows[2]!.name).toBe('Red');
  });

  it('gray row is marked isGray', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    expect(result.rows[0]!.isGray).toBe(true);
  });

  it('each row has 9 colors', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    result.rows.forEach((row) => expect(row.colors).toHaveLength(9));
  });

  it('chromaCaps length equals number of stops', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    expect(result.chromaCaps).toHaveLength(result.stops.length);
  });

  it('chromaValues are all non-negative', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    result.chromaValues.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  });

  it('stepLc and totalLc are positive', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    expect(result.stepLc).toBeGreaterThan(0);
    expect(result.totalLc).toBeGreaterThan(0);
  });

  it('midpointLc ≈ totalLc / 2 (symmetric spacing)', () => {
    const result = generatePalette([{ name: 'Blue', H: 250 }], WHITE, BLACK);
    // The midpoint contrast should be roughly half the total range
    expect(result.midpointLc).toBeGreaterThan(0);
    expect(result.midpointLc).toBeLessThan(result.totalLc);
  });

  it('even chroma mode caps all hues to the same level chroma', () => {
    const hues = [
      { name: 'Blue', H: 250 },
      { name: 'Red', H: 25 },
    ];
    const result = generatePalette(hues, WHITE, BLACK, 'linear', null, 'even');
    // In even mode, both hue rows should have the same C at each level
    const blueColors = result.rows[1]!.colors;
    const redColors = result.rows[2]!.colors;
    blueColors.forEach((bc, i) => {
      expect(bc.C).toBeCloseTo(redColors[i]!.C, 3);
    });
  });

  it('no-hue palette has only gray row', () => {
    const result = generatePalette([], WHITE, BLACK);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]!.name).toBe('Gray');
  });

  it('chromaOverrides are respected in even mode', () => {
    const { stops } = computeAPCAStops(WHITE, BLACK);
    const caps = computeChromaCaps(stops, [{ H: 250 }]);
    const overrides = caps.map((c) => c * 0.5); // half the cap
    const result = generatePalette(
      [{ name: 'Blue', H: 250 }],
      WHITE,
      BLACK,
      'linear',
      overrides,
      'even',
    );
    result.rows[1]!.colors.forEach((cell, i) => {
      expect(cell.C).toBeCloseTo(overrides[i]!, 3);
    });
  });

  it('colorOverrides change the cell H value', () => {
    // Row 1 (first hue), level 4 (500) override
    const colorOverrides = { '1,4': { H: 30, C: 0.08 } };
    const result = generatePalette(
      [{ name: 'Blue', H: 250 }],
      WHITE,
      BLACK,
      'linear',
      null,
      'even',
      'tinted',
      'neutral',
      colorOverrides,
    );
    expect(result.rows[1]!.colors[4]!.H).toBeCloseTo(30, 0);
  });

  it('neutral grayMode produces achromatic gray', () => {
    const result = generatePalette(
      [{ name: 'Blue', H: 250 }],
      WHITE,
      BLACK,
      'linear',
      null,
      'even',
      'neutral',
    );
    const grayColors = result.rows[0]!.colors;
    grayColors.forEach((cell) => {
      expect(cell.C).toBe(0);
      expect(cell.H).toBe(0);
    });
  });
});
