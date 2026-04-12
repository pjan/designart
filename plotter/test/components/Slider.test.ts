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
