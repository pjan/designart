import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import RangeSlider from '../../src/lib/components/primitives/RangeSlider.svelte';

describe('RangeSlider', () => {
  it('renders an <input type="range"> element', () => {
    const { container } = render(RangeSlider, { props: { value: 50 } });
    const input = container.querySelector('input[type="range"]');
    expect(input).toBeTruthy();
  });

  it('sets min, max, step, and value attributes', () => {
    const { container } = render(RangeSlider, {
      props: { min: 10, max: 200, step: 5, value: 100 },
    });
    const input = container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(input.min).toBe('10');
    expect(input.max).toBe('200');
    expect(input.step).toBe('5');
    expect(input.value).toBe('100');
  });

  it('has horizontal orientation by default (no vertical class)', () => {
    const { container } = render(RangeSlider, { props: { value: 0 } });
    expect(container.querySelector('.vertical')).toBeFalsy();
  });

  it('adds vertical class when orientation is vertical', () => {
    const { container } = render(RangeSlider, { props: { value: 0, orientation: 'vertical' } });
    expect(container.querySelector('.vertical')).toBeTruthy();
  });

  it('calls oninput on input event', async () => {
    const handler = vi.fn();
    const { container } = render(RangeSlider, {
      props: { value: 50, min: 0, max: 100, oninput: handler },
    });
    const input = container.querySelector('input[type="range"]');
    await fireEvent.input(input!, { target: { value: '75' } });
    expect(handler).toHaveBeenCalledWith(75);
  });

  it('calls onchange on change event', async () => {
    const handler = vi.fn();
    const { container } = render(RangeSlider, {
      props: { value: 50, min: 0, max: 100, onchange: handler },
    });
    const input = container.querySelector('input[type="range"]');
    await fireEvent.change(input!, { target: { value: '30' } });
    expect(handler).toHaveBeenCalledWith(30);
  });

  it('has range-slider class', () => {
    const { container } = render(RangeSlider, { props: { value: 0 } });
    expect(container.querySelector('.range-slider')).toBeTruthy();
  });
});
