import { describe, it, expect } from 'vitest';
import { resolveSwatchHex, validateColorInput } from '../src/lib/color-selector-logic.js';

function hexParse(text: string) {
  const m = text.match(/^#?([0-9a-fA-F]{6})$/);
  return m ? `#${m[1]!.toLowerCase()}` : null;
}

describe('resolveSwatchHex', () => {
  it('returns hex prop when text matches hex', () => {
    expect(resolveSwatchHex('#3b82f6', '#3b82f6', hexParse)).toBe('#3b82f6');
  });

  it('returns hex prop when text is empty', () => {
    expect(resolveSwatchHex('', '#3b82f6', hexParse)).toBe('#3b82f6');
  });

  it('returns parsed value when text differs from hex and parses', () => {
    expect(resolveSwatchHex('#ef4444', '#3b82f6', hexParse)).toBe('#ef4444');
  });

  it('returns hex prop when text differs but fails to parse', () => {
    expect(resolveSwatchHex('notvalid', '#3b82f6', hexParse)).toBe('#3b82f6');
  });

  it('returns hex prop when no parse function provided', () => {
    expect(resolveSwatchHex('#ef4444', '#3b82f6', null)).toBe('#3b82f6');
  });

  it('returns null hex when hex is null', () => {
    expect(resolveSwatchHex('', null, hexParse)).toBe(null);
  });

  it('returns parsed color for valid input even when hex is null', () => {
    expect(resolveSwatchHex('#ef4444', null, hexParse)).toBe('#ef4444');
  });
});

describe('validateColorInput', () => {
  it('returns valid with resolvedHex for a valid color', () => {
    const result = validateColorInput('#3b82f6', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('#3b82f6');
  });

  it('returns invalid for an unparseable non-empty string', () => {
    const result = validateColorInput('notacolor', hexParse);
    expect(result.invalid).toBe(true);
    expect(result.resolvedHex).toBe(null);
  });

  it('returns not-invalid for empty string', () => {
    const result = validateColorInput('', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe(null);
  });

  it('returns not-invalid for whitespace-only string', () => {
    const result = validateColorInput('   ', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe(null);
  });

  it('returns valid with resolved hex for hex without #', () => {
    const result = validateColorInput('3b82f6', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('#3b82f6');
  });

  it('lowercases resolved hex', () => {
    const result = validateColorInput('#AABBCC', hexParse);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('#aabbcc');
  });

  it('without parse function, returns not-invalid and text as-is', () => {
    const result = validateColorInput('anything', null);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe('anything');
  });

  it('without parse function, empty string returns null resolvedHex', () => {
    const result = validateColorInput('', null);
    expect(result.invalid).toBe(false);
    expect(result.resolvedHex).toBe(null);
  });
});
