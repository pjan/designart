/**
 * Pure logic for ColorSelector component.
 * Extracted for testability.
 */

/**
 * Resolve the swatch display color. If the user's text differs from the
 * canonical hex and parses successfully, show the parsed color. Otherwise
 * fall back to the canonical hex.
 */
export function resolveSwatchHex(
  text: string,
  hex: string | null,
  parse: ((s: string) => string | null) | null,
): string | null {
  if (parse && text && text !== hex) {
    const resolved = parse(text);
    return resolved || hex;
  }
  return hex;
}

/**
 * Validate a color input string.
 */
export function validateColorInput(
  text: string,
  parse: ((s: string) => string | null) | null,
): { invalid: boolean; resolvedHex: string | null } {
  if (!parse) {
    return { invalid: false, resolvedHex: text || null };
  }
  if (!text || !text.trim()) {
    return { invalid: false, resolvedHex: null };
  }
  const resolved = parse(text);
  return {
    invalid: !resolved,
    resolvedHex: resolved,
  };
}
