import { describe, expect, it } from 'vitest';
import { createRandomStream } from '../../src/lib/random/index.js';
import {
  buildPaletteVariant,
  pickColorsWithoutReplacement,
  pickWeightedColor,
  resolvePaletteRoles,
} from '../../src/lib/color/index.js';

describe('palette helpers', () => {
  it('picks weighted colors deterministically from an explicit stream', () => {
    const rng = createRandomStream(123, 'color.palette.test');
    const picked = pickWeightedColor(
      [
        { value: 'a', weight: 1 },
        { value: 'b', weight: 10 },
      ],
      rng,
    );
    expect(['a', 'b']).toContain(picked);
  });

  it('picks without replacement', () => {
    const rng = createRandomStream(123, 'color.palette.without-replacement');
    const picked = pickColorsWithoutReplacement(['a', 'b', 'c'], 2, rng);
    expect(new Set(picked).size).toBe(2);
  });

  it('resolves palette roles with defaults', () => {
    const roles = resolvePaletteRoles(
      { key: 'x', name: 'X', colors: [], roles: { ink: '#111111' } },
      { paper: '#ffffff', ink: '#000000' },
    );
    expect(roles.paper).toBe('#ffffff');
    expect(roles.ink).toBe('#111111');
  });

  it('builds palette variants from weighted colors and roles', () => {
    const rng = createRandomStream(123, 'color.palette.variant');
    const variant = buildPaletteVariant(
      {
        key: 'x',
        name: 'X',
        colors: [
          { value: '#111111', weight: 1 },
          { value: '#eeeeee', weight: 1 },
        ],
        roles: { accent: ['#ff0000', '#00ff00'] },
      },
      { count: 3 },
      rng,
    );
    expect(variant.length).toBe(3);
    expect(new Set(variant).size).toBe(3);
  });
});
