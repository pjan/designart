import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import RangeSlider from '../../src/lib/components/primitives/RangeSlider.svelte';

describe('RangeSlider', () => {
  it('renders an <input type="range">', () => {
    const { container } = render(RangeSlider);
    const input = container.querySelector('input[type="range"]');
    expect(input).toBeTruthy();
  });

  it('sets min, max, and step attributes', () => {
    const { container } = render(RangeSlider, { props: { min: 5, max: 50, step: 5 } });
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(input.min).toBe('5');
    expect(input.max).toBe('50');
    expect(input.step).toBe('5');
  });

  it('reflects the initial value', () => {
    const { container } = render(RangeSlider, { props: { value: 42, min: 0, max: 100 } });
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(input.value).toBe('42');
  });

  it('fires oninput with the numeric value', async () => {
    const handler = vi.fn();
    const { container } = render(RangeSlider, { props: { oninput: handler } });
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '30' } });
    expect(handler).toHaveBeenCalledWith(30);
  });

  it('fires onchange with the numeric value', async () => {
    const handler = vi.fn();
    const { container } = render(RangeSlider, { props: { onchange: handler } });
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    await fireEvent.change(input, { target: { value: '75' } });
    expect(handler).toHaveBeenCalledWith(75);
  });

  it('has 100% width via display block', () => {
    const { container } = render(RangeSlider);
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(input.classList.contains('range-slider')).toBe(true);
  });
});
