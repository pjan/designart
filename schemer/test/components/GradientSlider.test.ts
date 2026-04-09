import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import GradientSlider from '../../src/lib/components/primitives/GradientSlider.svelte';

describe('GradientSlider', () => {
  it('renders a .gs-wrapper container', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.gs-wrapper')).toBeTruthy();
  });

  it('renders the label text', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Lightness', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.gs-label')!.textContent).toBe('Lightness');
  });

  it('renders a numeric input with the current value', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 42, step: 1, decimals: 0 },
    });
    const input = container.querySelector('.gs-input') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('number');
    expect(input.value).toBe('42');
  });

  it('renders a track with a thumb', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.gs-track')).toBeTruthy();
    expect(container.querySelector('.gs-thumb')).toBeTruthy();
    expect(container.querySelector('.gs-thumb-inner')).toBeTruthy();
  });

  it('applies gradient as background-image on the track', () => {
    const gradient = 'linear-gradient(to right, red, blue)';
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, gradient },
    });
    const track = container.querySelector('.gs-track') as HTMLElement;
    expect(track.style.backgroundImage).toBe(gradient);
  });

  it('applies thumbColor as background on thumb inner', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, thumbColor: '#ff0000' },
    });
    const inner = container.querySelector('.gs-thumb-inner') as HTMLElement;
    expect(inner.style.backgroundColor).toBeTruthy();
  });

  it('calls onchange when numeric input changes', async () => {
    const handler = vi.fn();
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, step: 1, onchange: handler },
    });
    const input = container.querySelector('.gs-input');
    await fireEvent.input(input!, { target: { value: '75' } });
    expect(handler).toHaveBeenCalled();
  });

  it('calls onrelease when numeric input commits', async () => {
    const handler = vi.fn();
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, step: 1, onrelease: handler },
    });
    const input = container.querySelector('.gs-input');
    await fireEvent.change(input!, { target: { value: '75' } });
    expect(handler).toHaveBeenCalled();
  });

  it('numeric input displays value with correct decimal places', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 1, value: 0.5, step: 0.01, decimals: 2 },
    });
    expect((container.querySelector('.gs-input') as HTMLInputElement).value).toBe('0.50');
  });

  it('clamps value to min/max range', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 10, max: 90, value: 200, step: 1, decimals: 0 },
    });
    expect((container.querySelector('.gs-input') as HTMLInputElement).value).toBe('90');
  });

  it('thumb position is at left edge when value equals min', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 0 },
    });
    const thumb = container.querySelector('.gs-thumb') as HTMLElement;
    expect(thumb.style.left).toContain('calc(9px');
    expect(thumb.style.left).toContain('0 *');
  });
});
