/**
 * Pure functions for exporting palette data as CSS and JSON.
 */

import type { GeneratedPalette } from './types.js';

/**
 * Build a CSS custom properties string from a palette.
 */
export function buildCssExport(palette: GeneratedPalette, bgLight: string, bgDark: string): string {
  const lines = [`  --bg-light: ${bgLight};`, `  --bg-dark: ${bgDark};`];
  for (const row of palette.rows)
    for (const c of row.colors) lines.push(`  --${row.name.toLowerCase()}-${c.label}: ${c.hex};`);
  return `:root {\n${lines.join('\n')}\n}`;
}

/**
 * Build a JSON string from a palette.
 */
export function buildJsonExport(
  palette: GeneratedPalette,
  bgLight: string,
  bgDark: string,
): string {
  const data: {
    backgrounds: { light: string; dark: string };
    colors: Record<string, Record<number, string>>;
  } = { backgrounds: { light: bgLight, dark: bgDark }, colors: {} };
  for (const row of palette.rows) {
    data.colors[row.name.toLowerCase()] = {};
    for (const c of row.colors) data.colors[row.name.toLowerCase()]![c.label] = c.hex;
  }
  return JSON.stringify(data, null, 2);
}

/**
 * Build a Tailwind CSS config `colors` object.
 * Paste the output into the `colors` key of your `tailwind.config.js`.
 */
export function buildTailwindExport(palette: GeneratedPalette): string {
  const colors: Record<string, Record<number, string>> = {};
  for (const row of palette.rows) {
    const name = row.name.toLowerCase();
    colors[name] = {};
    for (const c of row.colors) colors[name]![c.label] = c.hex;
  }
  return JSON.stringify({ colors }, null, 2);
}

/**
 * Build a Design Token Community Group (DTCG) token file.
 * Each color is `{ "$value": "#hex", "$type": "color" }`.
 */
export function buildDtcgExport(palette: GeneratedPalette): string {
  const tokens: Record<string, Record<string, { $value: string; $type: 'color' }>> = {};
  for (const row of palette.rows) {
    const name = row.name.toLowerCase();
    tokens[name] = {};
    for (const c of row.colors) {
      tokens[name]![String(c.label)] = { $value: c.hex, $type: 'color' };
    }
  }
  return JSON.stringify(tokens, null, 2);
}
