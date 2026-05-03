import { describe, it, expect } from 'vitest';
import {
  resolveSwatchHex,
  validateColorInput,
} from '../../src/lib/color/ui/color-selector-logic.js';

function hexParse(text: string): string | null {
  const m = text.match(/^#?([0-9a-fA-F]{6})$/);
  return m ? `#${m[1]!.toLowerCase()}` : null;
}

describe('resolveSwatchHex', () => {
  it('returns hex when text matches hex (no parse needed)', () => {
    expect(resolveSwatchHex('#ff0000', '#ff0000', hexParse)).toBe('#ff0000');
  });

  it('returns null when hex is null and text matches', () => {
    expect(resolveSwatchHex('', null, hexParse)).toBe(null);
  });

  it('returns parsed hex when text differs from hex and is valid', () => {
    expect(resolveSwatchHex('#3b82f6', '#ff0000', hexParse)).toBe('#3b82f6');
  });

  it('returns original hex when text differs but is unparseable', () => {
    expect(resolveSwatchHex('notacolor', '#ff0000', hexParse)).toBe('#ff0000');
  });

  it('returns hex when parse is null', () => {
    expect(resolveSwatchHex('anything', '#ff0000', null)).toBe('#ff0000');
  });

  it('returns hex when text is empty', () => {
    expect(resolveSwatchHex('', '#ff0000', hexParse)).toBe('#ff0000');
  });
});

describe('validateColorInput', () => {
  it('returns invalid=false and resolvedHex=text when parse is null', () => {
    const result = validateColorInput('#ff0000', null);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('#ff0000');
  });

  it('returns invalid=false and resolvedHex=null for empty text', () => {
    const result = validateColorInput('', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe(null);
  });

  it('returns invalid=false and resolvedHex for valid hex', () => {
    const result = validateColorInput('#3b82f6', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('#3b82f6');
  });

  it('returns invalid=true and resolvedHex=null for invalid string', () => {
    const result = validateColorInput('notacolor', hexParse);
    expect(result.invalid).toBe(true);
    expect(result.resolvedHex).toBe(null);
  });

  it('handles whitespace-only text as empty', () => {
    const result = validateColorInput('   ', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe(null);
  });
});
