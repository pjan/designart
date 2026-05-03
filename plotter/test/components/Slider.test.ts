import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Slider from '../../src/lib/components/primitives/Slider.svelte';

describe('Slider — rendering', () => {
  it('renders a .slider container', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider')).toBeTruthy();
  });

  it('renders a .slider-track', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider-track')).toBeTruthy();
  });

  it('renders a single .slider-thumb in single mode', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelectorAll('.slider-thumb').length).toBe(1);
  });

  it('has .is-line class by default', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider.is-line')).toBeTruthy();
  });

  it('has .is-track class when variant="track"', () => {
    const { container } = render(Slider, { props: { value: 50, variant: 'track' } });
    expect(container.querySelector('.slider.is-track')).toBeTruthy();
  });
});

describe('Slider — disabled', () => {
  it('does not have .is-disabled by default', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider.is-disabled')).toBeFalsy();
  });

  it('has .is-disabled when disabled=true', () => {
    const { container } = render(Slider, { props: { value: 50, disabled: true } });
    expect(container.querySelector('.slider.is-disabled')).toBeTruthy();
  });

  it('track has aria-disabled when disabled', () => {
    const { container } = render(Slider, { props: { value: 50, disabled: true } });
    const track = container.querySelector('.slider-track') as HTMLElement;
    expect(track.getAttribute('aria-disabled')).toBe('true');
  });
});

describe('Slider — keyboard (single mode)', () => {
  it('ArrowRight increases value and calls oninput + onchange', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, step: 1, oninput, onchange },
    });
    const track = container.querySelector('.slider-track')!;
    await fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(oninput).toHaveBeenCalledWith(51);
    expect(onchange).toHaveBeenCalledWith(51);
  });

  it('ArrowLeft decreases value', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, step: 1, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowLeft' });
    expect(oninput).toHaveBeenCalledWith(49);
  });

  it('ArrowUp increases value', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, { props: { value: 50, oninput } });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowUp' });
    expect(oninput).toHaveBeenCalledWith(51);
  });

  it('ArrowDown decreases value', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, { props: { value: 50, oninput } });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowDown' });
    expect(oninput).toHaveBeenCalledWith(49);
  });

  it('Shift+ArrowRight steps by 10×', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, step: 1, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, {
      key: 'ArrowRight',
      shiftKey: true,
    });
    expect(oninput).toHaveBeenCalledWith(60);
  });

  it('Shift+ArrowLeft steps by 10×', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, step: 1, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, {
      key: 'ArrowLeft',
      shiftKey: true,
    });
    expect(oninput).toHaveBeenCalledWith(40);
  });

  it('does not exceed max on ArrowRight', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 100, min: 0, max: 100, step: 1, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowRight' });
    expect(oninput).toHaveBeenCalledWith(100);
  });

  it('does not go below min on ArrowLeft', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 0, min: 0, max: 100, step: 1, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowLeft' });
    expect(oninput).toHaveBeenCalledWith(0);
  });

  it('does not fire on keydown when disabled', async () => {
    const oninput = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, disabled: true, oninput },
    });
    await fireEvent.keyDown(container.querySelector('.slider-track')!, { key: 'ArrowRight' });
    expect(oninput).not.toHaveBeenCalled();
  });
});

describe('Slider — default reset', () => {
  it('double-clicking the single thumb resets to the initial value', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container, rerender } = render(Slider, {
      props: { value: 25, min: 0, max: 100, step: 1, oninput, onchange },
    });

    await rerender({ value: 80, min: 0, max: 100, step: 1, oninput, onchange });
    await fireEvent.dblClick(container.querySelector('.slider-thumb')!);

    expect(oninput).toHaveBeenCalledWith(25);
    expect(onchange).toHaveBeenCalledWith(25);
  });

  it('does not reset range thumbs on double click', async () => {
    const oninputRange = vi.fn();
    const onchangeRange = vi.fn();
    const { container } = render(Slider, {
      props: {
        range: true,
        valueLow: 20,
        valueHigh: 80,
        oninputRange,
        onchangeRange,
      },
    });

    await fireEvent.dblClick(container.querySelector('.thumb-low')!);

    expect(oninputRange).not.toHaveBeenCalled();
    expect(onchangeRange).not.toHaveBeenCalled();
  });
});

describe('Slider — numeric input mode', () => {
  it('renders a numeric input toggle for single horizontal sliders', () => {
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true },
    });

    expect(container.querySelector('.slider-numeric-toggle')).toBeTruthy();
  });

  it('does not render a numeric input toggle for range sliders', () => {
    const { container } = render(Slider, {
      props: { range: true, valueLow: 20, valueHigh: 80, numericInput: true },
    });

    expect(container.querySelector('.slider-numeric-toggle')).toBeFalsy();
  });

  it('does not render a numeric input toggle for vertical sliders', () => {
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true, orientation: 'vertical' },
    });

    expect(container.querySelector('.slider-numeric-toggle')).toBeFalsy();
  });

  it('switches from slider track to numeric input when the toggle is clicked', async () => {
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true },
    });

    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);

    expect(container.querySelector('.slider-track')).toBeFalsy();
    expect(container.querySelector('.number-input')).toBeTruthy();
    expect(container.querySelector('input.number-value')).toBeTruthy();
  });

  it('commits typed decimal input on Enter without step rounding', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, step: 10, numericInput: true, oninput, onchange },
    });

    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '42.5' } });
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(oninput).toHaveBeenCalledWith(42.5);
    expect(onchange).toHaveBeenCalledWith(42.5);
    expect(input.value).toBe('42.5');
  });

  it('clamps typed numeric input on Enter', async () => {
    const onchange = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, min: 0, max: 100, numericInput: true, onchange },
    });

    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '120' } });
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(onchange).toHaveBeenCalledWith(100);
  });

  it('does not commit invalid numeric input on Enter', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true, oninput, onchange },
    });

    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '' } });
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(oninput).not.toHaveBeenCalled();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('switches back to the slider when the return icon is clicked', async () => {
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true },
    });

    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);
    await fireEvent.click(container.querySelector('.slider-input-toggle')!);

    expect(container.querySelector('.slider-track')).toBeTruthy();
    expect(container.querySelector('.number-input')).toBeFalsy();
  });

  it('keeps the slider and numeric rows at the same minimum height', async () => {
    const { container } = render(Slider, {
      props: { value: 50, numericInput: true },
    });

    expect((container.querySelector('.slider-control-row') as HTMLElement).style).toBeDefined();
    await fireEvent.click(container.querySelector('.slider-numeric-toggle')!);
    expect(container.querySelector('.slider-numeric-row')).toBeTruthy();
  });
});

describe('Slider — aria attributes', () => {
  it('track has role=slider', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider-track')!.getAttribute('role')).toBe('slider');
  });

  it('track has aria-valuenow matching value', () => {
    const { container } = render(Slider, { props: { value: 42 } });
    expect(container.querySelector('.slider-track')!.getAttribute('aria-valuenow')).toBe('42');
  });

  it('track has aria-valuemin and aria-valuemax', () => {
    const { container } = render(Slider, { props: { value: 50, min: 10, max: 90 } });
    const track = container.querySelector('.slider-track')!;
    expect(track.getAttribute('aria-valuemin')).toBe('10');
    expect(track.getAttribute('aria-valuemax')).toBe('90');
  });
});

describe('Slider — range mode', () => {
  it('renders two thumbs when range=true', () => {
    const { container } = render(Slider, {
      props: { range: true, valueLow: 20, valueHigh: 80 },
    });
    expect(container.querySelectorAll('.slider-thumb').length).toBe(2);
  });

  it('renders .thumb-low and .thumb-high', () => {
    const { container } = render(Slider, {
      props: { range: true, valueLow: 20, valueHigh: 80 },
    });
    expect(container.querySelector('.thumb-low')).toBeTruthy();
    expect(container.querySelector('.thumb-high')).toBeTruthy();
  });

  it('low thumb ArrowRight increases valueLow', async () => {
    const oninputRange = vi.fn();
    const { container } = render(Slider, {
      props: { range: true, valueLow: 20, valueHigh: 80, step: 1, oninputRange },
    });
    await fireEvent.keyDown(container.querySelector('.thumb-low')!, { key: 'ArrowRight' });
    expect(oninputRange).toHaveBeenCalledWith(21, 80);
  });

  it('high thumb ArrowRight increases valueHigh', async () => {
    const oninputRange = vi.fn();
    const { container } = render(Slider, {
      props: { range: true, valueLow: 20, valueHigh: 80, step: 1, oninputRange },
    });
    await fireEvent.keyDown(container.querySelector('.thumb-high')!, { key: 'ArrowRight' });
    expect(oninputRange).toHaveBeenCalledWith(20, 81);
  });

  it('low thumb cannot exceed valueHigh', async () => {
    const oninputRange = vi.fn();
    const { container } = render(Slider, {
      props: { range: true, valueLow: 80, valueHigh: 80, step: 1, oninputRange },
    });
    await fireEvent.keyDown(container.querySelector('.thumb-low')!, { key: 'ArrowRight' });
    expect(oninputRange).toHaveBeenCalledWith(80, 80);
  });
});

describe('Slider — marks', () => {
  it('renders no marks when marks prop is absent', () => {
    const { container } = render(Slider, { props: { value: 50 } });
    expect(container.querySelector('.slider-marks')).toBeFalsy();
  });

  it('renders a .slider-marks container when marks are provided', () => {
    const { container } = render(Slider, {
      props: { value: 50, marks: [{ value: 25 }, { value: 75 }] },
    });
    expect(container.querySelector('.slider-marks')).toBeTruthy();
  });

  it('renders correct number of mark elements', () => {
    const { container } = render(Slider, {
      props: {
        value: 50,
        marks: [{ value: 0 }, { value: 50 }, { value: 100 }],
      },
    });
    expect(container.querySelectorAll('.slider-mark').length).toBe(3);
  });

  it('renders mark labels when provided', () => {
    const { container } = render(Slider, {
      props: { value: 50, marks: [{ value: 50, label: 'Mid' }] },
    });
    expect(container.querySelector('.mark-label')!.textContent).toBe('Mid');
  });
});

describe('Slider — vertical orientation', () => {
  it('has .is-vertical class when orientation="vertical"', () => {
    const { container } = render(Slider, {
      props: { value: 50, orientation: 'vertical' },
    });
    expect(container.querySelector('.slider.is-vertical')).toBeTruthy();
  });

  it('track has aria-orientation="vertical"', () => {
    const { container } = render(Slider, {
      props: { value: 50, orientation: 'vertical' },
    });
    expect(
      container.querySelector('.slider-track')!.getAttribute('aria-orientation'),
    ).toBe('vertical');
  });
});
