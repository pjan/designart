import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import GradientSlider from '../../src/lib/components/primitives/GradientSlider.svelte';

describe('GradientSlider', () => {
  it('renders a .gradient-slider container', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.gradient-slider')).toBeTruthy();
  });

  it('renders the label text in .slider-label', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Lightness', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.slider-label')!.textContent).toBe('Lightness');
  });

  it('renders a number input .slider-number with the current value', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 42, step: 1, decimals: 0 },
    });
    const input = container.querySelector('.slider-number') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.type).toBe('number');
    expect(input.value).toBe('42');
  });

  it('renders a .slider-track with a .slider-thumb and .slider-thumb-dot', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50 },
    });
    expect(container.querySelector('.slider-track')).toBeTruthy();
    expect(container.querySelector('.slider-thumb')).toBeTruthy();
    expect(container.querySelector('.slider-thumb-dot')).toBeTruthy();
  });

  it('applies gradient as background-image on the track', () => {
    const gradient = 'linear-gradient(to right, red, blue)';
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, gradient },
    });
    const track = container.querySelector('.slider-track') as HTMLElement;
    expect(track.style.backgroundImage).toBe(gradient);
  });

  it('applies thumbColor as background-color on .slider-thumb-dot', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, thumbColor: '#ff0000' },
    });
    const dot = container.querySelector('.slider-thumb-dot') as HTMLElement;
    expect(dot.style.backgroundColor).toBeTruthy();
  });

  it('calls onchange when number input receives input event', async () => {
    const handler = vi.fn();
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, step: 1, onchange: handler },
    });
    await fireEvent.input(container.querySelector('.slider-number')!, { target: { value: '75' } });
    expect(handler).toHaveBeenCalled();
  });

  it('calls onrelease when number input fires change event', async () => {
    const handler = vi.fn();
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 50, step: 1, onrelease: handler },
    });
    await fireEvent.change(container.querySelector('.slider-number')!, {
      target: { value: '75' },
    });
    expect(handler).toHaveBeenCalled();
  });

  it('displays value with correct decimal places', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 1, value: 0.5, step: 0.01, decimals: 2 },
    });
    expect((container.querySelector('.slider-number') as HTMLInputElement).value).toBe('0.50');
  });

  it('clamps value to max when value exceeds max', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 10, max: 90, value: 200, step: 1, decimals: 0 },
    });
    expect((container.querySelector('.slider-number') as HTMLInputElement).value).toBe('90');
  });

  it('thumb left position starts with calc(9px at min value', () => {
    const { container } = render(GradientSlider, {
      props: { label: 'Test', min: 0, max: 100, value: 0 },
    });
    const thumb = container.querySelector('.slider-thumb') as HTMLElement;
    expect(thumb.style.left).toMatch(/calc\(9px/);
    expect(thumb.style.left).toContain('0 *');
  });
});
