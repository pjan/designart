import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ColorStrips from '../../src/lib/components/app/ColorStrips.svelte';
import type { GeneratedPalette } from '../../src/lib/types.js';

function makePalette() {
  return {
    rows: [
      {
        name: 'Gray',
        isGray: true,
        hue: null,
        colors: [
          { hex: '#f5f5f5', label: '100' },
          { hex: '#888888', label: '500' },
          { hex: '#1a1a1a', label: '900' },
        ],
      },
      {
        name: 'Blue',
        isGray: false,
        hue: 250,
        colors: [
          { hex: '#dbeafe', label: '100' },
          { hex: '#3b82f6', label: '500' },
          { hex: '#1e3a5f', label: '900' },
        ],
      },
      {
        name: 'Red',
        isGray: false,
        hue: 25,
        colors: [
          { hex: '#fee2e2', label: '100' },
          { hex: '#ef4444', label: '500' },
          { hex: '#7f1d1d', label: '900' },
        ],
      },
    ],
  } as unknown as GeneratedPalette;
}

describe('ColorStrips', () => {
  it('renders two strip columns', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const cols = container.querySelectorAll('.color-strip-col');
    expect(cols.length).toBe(2);
  });

  it('left strip shows all levels of the selected hue', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const leftStrip = container.querySelectorAll('.color-strip')[0]!;
    const swatches = leftStrip.querySelectorAll('.cs-swatch');
    expect(swatches.length).toBe(3); // 3 levels
  });

  it('right strip shows all chromatic hues at the selected level', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const rightStrip = container.querySelectorAll('.color-strip')[1]!;
    const swatches = rightStrip.querySelectorAll('.cs-swatch');
    expect(swatches.length).toBe(2); // Blue and Red (Gray is excluded)
  });

  it('marks the selected level in the left strip', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const leftStrip = container.querySelectorAll('.color-strip')[0]!;
    const selected = leftStrip.querySelectorAll('.cs-swatch.selected');
    expect(selected.length).toBe(1);
  });

  it('calls onselect with (hue, level) when a left strip swatch is clicked', async () => {
    const handler = vi.fn();
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1, onselect: handler },
    });
    const leftSwatches = container
      .querySelectorAll('.color-strip')[0]!
      .querySelectorAll('.cs-swatch');
    await fireEvent.click(leftSwatches[2]!); // click level 2 (index)
    expect(handler).toHaveBeenCalledWith(1, 2); // same hue, level 2
  });

  it('calls onselect with correct hue index when a right strip swatch is clicked', async () => {
    const handler = vi.fn();
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1, onselect: handler },
    });
    const rightSwatches = container
      .querySelectorAll('.color-strip')[1]!
      .querySelectorAll('.cs-swatch');
    await fireEvent.click(rightSwatches[1]!); // click Red (second chromatic row, index 2 in palette)
    expect(handler).toHaveBeenCalledWith(2, 1); // Red is row index 2, level stays 1
  });

  it('left strip heading shows the selected hue name', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const headings = container.querySelectorAll('.color-strip-col h4');
    expect(headings[0]!.textContent).toBe('Blue');
  });

  it('right strip heading shows the selected level label', () => {
    const { container } = render(ColorStrips, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const headings = container.querySelectorAll('.color-strip-col h4');
    expect(headings[1]!.textContent).toBe('500');
  });
});
