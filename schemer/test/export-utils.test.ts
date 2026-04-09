import { describe, it, expect } from 'vitest';
import { buildCssExport, buildJsonExport } from '../src/lib/export-utils.js';
import type { GeneratedPalette } from '../src/lib/types.js';

function makePalette() {
  return {
    rows: [
      {
        name: 'Gray',
        isGray: true,
        colors: [
          { label: '100', hex: '#f5f5f5' },
          { label: '500', hex: '#888888' },
          { label: '900', hex: '#1a1a1a' },
        ],
      },
      {
        name: 'Blue',
        isGray: false,
        hue: 250,
        colors: [
          { label: '100', hex: '#dbeafe' },
          { label: '500', hex: '#3b82f6' },
          { label: '900', hex: '#1e3a5f' },
        ],
      },
    ],
  } as unknown as GeneratedPalette;
}

describe('buildCssExport', () => {
  it('returns a string starting with :root {', () => {
    expect(buildCssExport(makePalette(), '#ffffff', '#111111')).toMatch(/^:root \{/);
  });

  it('returns a string ending with }', () => {
    expect(buildCssExport(makePalette(), '#ffffff', '#111111').trimEnd()).toMatch(/\}$/);
  });

  it('includes --bg-light and --bg-dark variables', () => {
    const result = buildCssExport(makePalette(), '#ffffff', '#111111');
    expect(result).toContain('--bg-light: #ffffff;');
    expect(result).toContain('--bg-dark: #111111;');
  });

  it('includes variables for every color in every row', () => {
    const result = buildCssExport(makePalette(), '#ffffff', '#111111');
    expect(result).toContain('--gray-100: #f5f5f5;');
    expect(result).toContain('--gray-500: #888888;');
    expect(result).toContain('--gray-900: #1a1a1a;');
    expect(result).toContain('--blue-100: #dbeafe;');
    expect(result).toContain('--blue-500: #3b82f6;');
    expect(result).toContain('--blue-900: #1e3a5f;');
  });

  it('lowercases row names in variable names', () => {
    const p = makePalette();
    p.rows[1]!.name = 'MyBlue';
    const result = buildCssExport(p, '#fff', '#000');
    expect(result).toContain('--myblue-500:');
    expect(result).not.toContain('--MyBlue-');
  });

  it('produces exactly rows × colors + 2 variable lines', () => {
    const varLines = buildCssExport(makePalette(), '#fff', '#000')
      .split('\n')
      .filter((l) => l.trim().startsWith('--'));
    expect(varLines.length).toBe(8); // 2 bg + 3 gray + 3 blue
  });

  it('handles a palette with zero rows', () => {
    const result = buildCssExport({ rows: [] } as unknown as GeneratedPalette, '#fff', '#000');
    expect(result).toContain('--bg-light');
    expect(result).toContain('--bg-dark');
    const varLines = result.split('\n').filter((l) => l.trim().startsWith('--'));
    expect(varLines.length).toBe(2);
  });

  it('each line is indented with 2 spaces', () => {
    const innerLines = buildCssExport(makePalette(), '#fff', '#000')
      .split('\n')
      .filter((l) => l.trim().startsWith('--'));
    for (const line of innerLines) {
      expect(line.startsWith('  --')).toBe(true);
    }
  });
});

describe('buildJsonExport', () => {
  it('returns a valid JSON string', () => {
    expect(() => JSON.parse(buildJsonExport(makePalette(), '#ffffff', '#111111'))).not.toThrow();
  });

  it('has backgrounds.light and backgrounds.dark', () => {
    const data = JSON.parse(buildJsonExport(makePalette(), '#ffffff', '#111111'));
    expect(data.backgrounds.light).toBe('#ffffff');
    expect(data.backgrounds.dark).toBe('#111111');
  });

  it('has a colors object with lowercase row names as keys', () => {
    const data = JSON.parse(buildJsonExport(makePalette(), '#fff', '#000'));
    expect(data.colors).toHaveProperty('gray');
    expect(data.colors).toHaveProperty('blue');
  });

  it('each color group maps labels to hex values', () => {
    const data = JSON.parse(buildJsonExport(makePalette(), '#fff', '#000'));
    expect(data.colors.gray['100']).toBe('#f5f5f5');
    expect(data.colors.gray['500']).toBe('#888888');
    expect(data.colors.blue['500']).toBe('#3b82f6');
  });

  it('lowercases row names', () => {
    const p = makePalette();
    p.rows[1]!.name = 'MyBlue';
    const data = JSON.parse(buildJsonExport(p, '#fff', '#000'));
    expect(data.colors).toHaveProperty('myblue');
    expect(data.colors).not.toHaveProperty('MyBlue');
  });

  it('handles empty palette rows', () => {
    const data = JSON.parse(
      buildJsonExport({ rows: [] } as unknown as GeneratedPalette, '#fff', '#000'),
    );
    expect(data.colors).toEqual({});
    expect(data.backgrounds.light).toBe('#fff');
  });

  it('is pretty-printed with 2-space indentation', () => {
    const lines = buildJsonExport(makePalette(), '#fff', '#000').split('\n');
    expect(lines.length).toBeGreaterThan(3);
    expect(lines[1]!.startsWith('  ')).toBe(true);
  });

  it('contains all colors from all rows', () => {
    const data = JSON.parse(buildJsonExport(makePalette(), '#fff', '#000'));
    expect(Object.keys(data.colors.gray).length).toBe(3);
    expect(Object.keys(data.colors.blue).length).toBe(3);
  });
});
