import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ChipGroup from '../../src/lib/components/primitives/ChipGroup.svelte';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
  { value: 'd', label: 'Delta' },
];

const OPTIONS_WITH_DISABLED = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];

describe('ChipGroup — structure', () => {
  it('renders a .chip-group container', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-group')).toBeTruthy();
  });

  it('has role="radiogroup"', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-group')!.getAttribute('role')).toBe('radiogroup');
  });

  it('renders the correct number of .chip buttons', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelectorAll('.chip').length).toBe(4);
  });

  it('each chip has role="radio"', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    const chips = container.querySelectorAll('.chip');
    chips.forEach((c) => expect(c.getAttribute('role')).toBe('radio'));
  });

  it('selected chip has aria-checked="true"', () => {
    const { container } = render(ChipGroup, { props: { value: 'b', options: OPTIONS } });
    expect(container.querySelectorAll('.chip')[1]!.getAttribute('aria-checked')).toBe('true');
  });

  it('unselected chips have aria-checked="false"', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    const chips = container.querySelectorAll('.chip');
    expect(chips[1]!.getAttribute('aria-checked')).toBe('false');
    expect(chips[2]!.getAttribute('aria-checked')).toBe('false');
  });

  it('selected chip has .is-selected class', () => {
    const { container } = render(ChipGroup, { props: { value: 'b', options: OPTIONS } });
    const chips = container.querySelectorAll('.chip');
    expect(chips[1]!.classList.contains('is-selected')).toBe(true);
    expect(chips[0]!.classList.contains('is-selected')).toBe(false);
  });

  it('selected chip has tabindex=0, others have tabindex=-1', () => {
    const { container } = render(ChipGroup, { props: { value: 'b', options: OPTIONS } });
    const chips = container.querySelectorAll('.chip');
    expect((chips[1] as HTMLElement).tabIndex).toBe(0);
    expect((chips[0] as HTMLElement).tabIndex).toBe(-1);
    expect((chips[2] as HTMLElement).tabIndex).toBe(-1);
  });
});

describe('ChipGroup — selection', () => {
  it('clicking an unselected chip calls onchange with its value', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.chip')[1]!);
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('clicking the already-selected chip does NOT call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.chip')[0]!);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('aria-checked updates after click', async () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    await fireEvent.click(container.querySelectorAll('.chip')[1]!);
    expect(container.querySelectorAll('.chip')[1]!.getAttribute('aria-checked')).toBe('true');
    expect(container.querySelectorAll('.chip')[0]!.getAttribute('aria-checked')).toBe('false');
  });
});

describe('ChipGroup — group disabled', () => {
  it('has .is-disabled when disabled=true', () => {
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, disabled: true },
    });
    expect(container.querySelector('.chip-group.is-disabled')).toBeTruthy();
  });

  it('does not have .is-disabled by default', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-group.is-disabled')).toBeFalsy();
  });

  it('all chips are natively disabled when disabled=true', () => {
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, disabled: true },
    });
    const chips = container.querySelectorAll('.chip');
    chips.forEach((c) => expect((c as HTMLButtonElement).disabled).toBe(true));
  });

  it('clicking any chip does not call onchange when group is disabled', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, disabled: true, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.chip')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('ChipGroup — per-item disabled', () => {
  it('disabled item has aria-disabled="true"', () => {
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED },
    });
    const chips = container.querySelectorAll('.chip');
    expect(chips[1]!.getAttribute('aria-disabled')).toBe('true');
  });

  it('clicking a disabled item does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.chip')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('ChipGroup — readonly', () => {
  it('has .is-readonly when readonly=true', () => {
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, readonly: true },
    });
    expect(container.querySelector('.chip-group.is-readonly')).toBeTruthy();
  });

  it('clicking any chip does not call onchange when readonly', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, readonly: true, onchange },
    });
    await fireEvent.click(container.querySelectorAll('.chip')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('ChipGroup — chip content', () => {
  it('renders .chip-label when label is provided', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-label')).toBeTruthy();
    expect(container.querySelectorAll('.chip-label').length).toBe(4);
  });

  it('renders .chip-icon when icon is provided', () => {
    const opts = [{ value: 'a', icon: '<svg></svg>' }, { value: 'b', label: 'B' }];
    const { container } = render(ChipGroup, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.chip-icon')).toBeTruthy();
    expect(container.querySelectorAll('.chip-icon').length).toBe(1);
  });

  it('does not render .chip-icon when no icon', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-icon')).toBeFalsy();
  });

  it('renders .chip-badge when badge is provided', () => {
    const opts = [{ value: 'a', label: 'A', badge: '★' }, { value: 'b', label: 'B' }];
    const { container } = render(ChipGroup, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.chip-badge')).toBeTruthy();
    expect(container.querySelector('.chip-badge')!.textContent).toBe('★');
  });

  it('does not render .chip-badge when no badge', () => {
    const { container } = render(ChipGroup, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.chip-badge')).toBeFalsy();
  });

  it('has .is-icon-only class when icon but no label', () => {
    const opts = [{ value: 'a', icon: '<svg></svg>' }];
    const { container } = render(ChipGroup, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.chip.is-icon-only')).toBeTruthy();
  });

  it('does not have .is-icon-only when label is also provided', () => {
    const opts = [{ value: 'a', icon: '<svg></svg>', label: 'A' }];
    const { container } = render(ChipGroup, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.chip.is-icon-only')).toBeFalsy();
  });
});

describe('ChipGroup — keyboard navigation', () => {
  it('ArrowRight selects the next option', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[0]!, { key: 'ArrowRight' });
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('ArrowLeft selects the previous option', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'b', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[1]!, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith('a');
  });

  it('ArrowRight wraps from last to first', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'd', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[3]!, { key: 'ArrowRight' });
    expect(onchange).toHaveBeenCalledWith('a');
  });

  it('ArrowLeft wraps from first to last', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[0]!, { key: 'ArrowLeft' });
    expect(onchange).toHaveBeenCalledWith('d');
  });

  it('ArrowRight skips disabled options', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS_WITH_DISABLED, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[0]!, { key: 'ArrowRight' });
    // 'b' is disabled — should jump to 'c'
    expect(onchange).toHaveBeenCalledWith('c');
  });

  it('keyboard does not fire when group is disabled', async () => {
    const onchange = vi.fn();
    const { container } = render(ChipGroup, {
      props: { value: 'a', options: OPTIONS, disabled: true, onchange },
    });
    await fireEvent.keyDown(container.querySelectorAll('.chip')[0]!, { key: 'ArrowRight' });
    expect(onchange).not.toHaveBeenCalled();
  });
});
