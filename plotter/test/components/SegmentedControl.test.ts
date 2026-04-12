import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SegmentedControl from '../../src/lib/components/primitives/SegmentedControl.svelte';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];

const OPTIONS_WITH_DISABLED = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];

describe('SegmentedControl — structure', () => {
  it('renders a .segmented-control container', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control')).toBeTruthy();
  });

  it('renders the correct number of .segment-btn elements', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelectorAll('.segment-btn').length).toBe(3);
  });

  it('renders a .sc-indicator', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.sc-indicator')).toBeTruthy();
  });

  it('container has role="radiogroup"', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control')!.getAttribute('role')).toBe('radiogroup');
  });

  it('active button has aria-checked="true"', () => {
    const { container } = render(SegmentedControl, { props: { value: 'b', options: OPTIONS } });
    const buttons = container.querySelectorAll('.segment-btn');
    expect(buttons[1]!.getAttribute('aria-checked')).toBe('true');
  });

  it('inactive buttons have aria-checked="false"', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    const buttons = container.querySelectorAll('.segment-btn');
    expect(buttons[1]!.getAttribute('aria-checked')).toBe('false');
    expect(buttons[2]!.getAttribute('aria-checked')).toBe('false');
  });

  it('active button has .is-active class', () => {
    const { container } = render(SegmentedControl, { props: { value: 'b', options: OPTIONS } });
    const buttons = container.querySelectorAll('.segment-btn');
    expect(buttons[1]!.classList.contains('is-active')).toBe(true);
    expect(buttons[0]!.classList.contains('is-active')).toBe(false);
  });

  it('active button has tabindex=0, others have tabindex=-1', () => {
    const { container } = render(SegmentedControl, { props: { value: 'b', options: OPTIONS } });
    const buttons = container.querySelectorAll('.segment-btn');
    expect((buttons[1] as HTMLElement).tabIndex).toBe(0);
    expect((buttons[0] as HTMLElement).tabIndex).toBe(-1);
    expect((buttons[2] as HTMLElement).tabIndex).toBe(-1);
  });
});

describe('SegmentedControl — selection', () => {
  it('clicking a button calls onchange with its value', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.segment-btn')[1]!);
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('clicking the already-active button does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.segment-btn')[0]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl — keyboard', () => {
  it('ArrowRight selects the next option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'ArrowRight' });
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('ArrowLeft selects the previous option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'b', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[1]!, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith('a');
  });

  it('ArrowDown selects the next option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'ArrowDown' });
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('Home selects the first option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'c', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[2]!, { key: 'Home' });
    expect(onchange).toHaveBeenCalledWith('a');
  });

  it('End selects the last option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'End' });
    expect(onchange).toHaveBeenCalledWith('c');
  });

  it('ArrowRight wraps from last to first', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'c', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[2]!, { key: 'ArrowRight' });
    expect(onchange).toHaveBeenCalledWith('a');
  });

  it('ArrowLeft wraps from first to last', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith('c');
  });

  it('ArrowRight skips over a disabled option', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'ArrowRight' });
    // 'b' is disabled — should jump to 'c'
    expect(onchange).toHaveBeenCalledWith('c');
  });

  it('does not fire on keydown when group is disabled', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, disabled: true, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.segment-btn')[0]!, { key: 'ArrowRight' });
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl — disabled', () => {
  it('adds .is-disabled when disabled=true', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, disabled: true },
    });
    expect(container.querySelector('.segmented-control.is-disabled')).toBeTruthy();
  });

  it('does not add .is-disabled by default', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control.is-disabled')).toBeFalsy();
  });

  it('clicking when group is disabled does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, disabled: true, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.segment-btn')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('per-item disabled button has aria-disabled="true"', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED },
    });
    const buttons = container.querySelectorAll('.segment-btn');
    expect(buttons[1]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('clicking a per-item disabled option does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.segment-btn')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('SegmentedControl — size', () => {
  it('has .size-md by default', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control.size-md')).toBeTruthy();
  });

  it('has .size-sm when size="sm"', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, size: 'sm' },
    });
    expect(container.querySelector('.segmented-control.size-sm')).toBeTruthy();
  });

  it('has .size-lg when size="lg"', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, size: 'lg' },
    });
    expect(container.querySelector('.segmented-control.size-lg')).toBeTruthy();
  });
});

describe('SegmentedControl — layout', () => {
  it('has .is-fullwidth when fullWidth=true', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, fullWidth: true },
    });
    expect(container.querySelector('.segmented-control.is-fullwidth')).toBeTruthy();
  });

  it('does not have .is-fullwidth by default', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control.is-fullwidth')).toBeFalsy();
  });

  it('has .is-vertical when orientation="vertical"', () => {
    const { container } = render(SegmentedControl, {
      props: { value: 'a', options: OPTIONS, orientation: 'vertical' },
    });
    expect(container.querySelector('.segmented-control.is-vertical')).toBeTruthy();
  });

  it('does not have .is-vertical by default', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.segmented-control.is-vertical')).toBeFalsy();
  });
});

describe('SegmentedControl — icons and labels', () => {
  it('renders .sc-label when label is provided', () => {
    const { container } = render(SegmentedControl, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.sc-label')).toBeTruthy();
    expect(container.querySelectorAll('.sc-label').length).toBe(3);
  });

  it('renders .sc-icon when icon is provided', () => {
    const opts = [
      { value: 'a', label: 'A', icon: '<svg></svg>' },
      { value: 'b', label: 'B' },
    ];
    const { container } = render(SegmentedControl, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.sc-icon')).toBeTruthy();
    expect(container.querySelectorAll('.sc-icon').length).toBe(1);
  });

  it('renders icon-only button when no label provided', () => {
    const opts = [{ value: 'a', icon: '<svg></svg>' }];
    const { container } = render(SegmentedControl, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.sc-icon')).toBeTruthy();
    expect(container.querySelector('.sc-label')).toBeFalsy();
  });
});
