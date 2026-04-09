import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ColorInfo from '../../src/lib/components/app/ColorInfo.svelte';
import type { GeneratedPalette } from '../../src/lib/types.js';

function makePalette() {
  return {
    rows: [
      {
        name: 'Gray',
        isGray: true,
        hue: null,
        colors: [
          { hex: '#f5f5f5', label: '100', L: 0.96, C: 0, H: 0 },
          { hex: '#888888', label: '500', L: 0.6, C: 0, H: 0 },
        ],
      },
      {
        name: 'Blue',
        isGray: false,
        hue: 250,
        colors: [
          { hex: '#dbeafe', label: '100', L: 0.92, C: 0.03, H: 250 },
          { hex: '#3b82f6', label: '500', L: 0.62, C: 0.18, H: 260 },
        ],
      },
    ],
    chromaMode: 'even',
  } as unknown as GeneratedPalette;
}

describe('ColorInfo', () => {
  it('renders the hue name and level label', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const title = container.querySelector('.color-info-title');
    expect(title).toBeTruthy();
    expect(title!.textContent).toContain('Blue');
    expect(title!.textContent).toContain('500');
  });

  it('shows L, C, H values', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const stats = container.querySelector('.palette-stats');
    expect(stats).toBeTruthy();
    expect(stats!.textContent).toContain('L:');
    expect(stats!.textContent).toContain('C:');
    expect(stats!.textContent).toContain('H:');
  });

  it('shows the hex value in a readonly ColorSelector', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    const hexDisplay = container.querySelector('.color-string');
    expect(hexDisplay).toBeTruthy();
    expect(hexDisplay!.textContent).toContain('#3b82f6');
  });

  it('shows "Adjusted" badge when override exists', () => {
    const { container } = render(ColorInfo, {
      props: {
        palette: makePalette(),
        selectedHue: 1,
        selectedLevel: 1,
        colorOverrides: { '1,1': { H: 260, C: 0.2 } },
      },
    });
    expect(container.querySelector('.override-badge')).toBeTruthy();
    expect(container.querySelector('.override-badge')!.textContent).toContain('Adjusted');
  });

  it('does not show badge when no override', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    expect(container.querySelector('.override-badge')).toBeFalsy();
  });

  it('shows clear button when override exists', () => {
    const { container } = render(ColorInfo, {
      props: {
        palette: makePalette(),
        selectedHue: 1,
        selectedLevel: 1,
        colorOverrides: { '1,1': { H: 260, C: 0.2 } },
      },
    });
    expect(container.querySelector('.override-clear-btn')).toBeTruthy();
  });

  it('calls onclearoverride when clear button is clicked', async () => {
    const handler = vi.fn();
    const { container } = render(ColorInfo, {
      props: {
        palette: makePalette(),
        selectedHue: 1,
        selectedLevel: 1,
        colorOverrides: { '1,1': { H: 260, C: 0.2 } },
        onclearoverride: handler,
      },
    });
    await fireEvent.click(container.querySelector('.override-clear-btn')!);
    expect(handler).toHaveBeenCalledWith(1, 1);
  });

  it('shows picker button for chromatic hues (selectedHue > 0)', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 1, selectedLevel: 1 },
    });
    expect(container.querySelector('.hex-picker-btn')).toBeTruthy();
  });

  it('hides picker button for gray (selectedHue === 0)', () => {
    const { container } = render(ColorInfo, {
      props: { palette: makePalette(), selectedHue: 0, selectedLevel: 1 },
    });
    expect(container.querySelector('.hex-picker-btn')).toBeFalsy();
  });
});
