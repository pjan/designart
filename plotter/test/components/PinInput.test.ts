import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import PinInput from '../../src/lib/components/primitives/PinInput.svelte';

describe('PinInput — structure', () => {
  it('renders a .pin-input container', () => {
    const { container } = render(PinInput);
    expect(container.querySelector('.pin-input')).toBeTruthy();
  });

  it('has role="group"', () => {
    const { container } = render(PinInput);
    expect(container.querySelector('.pin-input')!.getAttribute('role')).toBe('group');
  });

  it('renders the correct number of .pin-slot inputs (default 6)', () => {
    const { container } = render(PinInput);
    expect(container.querySelectorAll('.pin-slot').length).toBe(6);
  });

  it('renders the correct number of slots when length is set', () => {
    const { container } = render(PinInput, { props: { length: 4 } });
    expect(container.querySelectorAll('.pin-slot').length).toBe(4);
  });

  it('slots have type="text" by default', () => {
    const { container } = render(PinInput);
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.type).toBe('text'));
  });

  it('slots have type="password" when mask=true', () => {
    const { container } = render(PinInput, { props: { mask: true } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.type).toBe('password'));
  });

  it('slots have autocomplete="one-time-code" when otp=true', () => {
    const { container } = render(PinInput, { props: { otp: true } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.autocomplete).toBe('one-time-code'));
  });

  it('each slot has an aria-label', () => {
    const { container } = render(PinInput, { props: { length: 4 } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.getAttribute('aria-label')).toBeTruthy());
  });
});

describe('PinInput — keyboard input', () => {
  it('typing a valid digit fills the first slot and calls onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, { props: { onchange } });
    const slot = container.querySelectorAll('.pin-slot')[0]!;
    await fireEvent.keyDown(slot, { key: '5' });
    expect(onchange).toHaveBeenCalledWith('5');
  });

  it('typing an invalid character calls oninvalid', async () => {
    const oninvalid = vi.fn();
    const { container } = render(PinInput, { props: { type: 'numeric', oninvalid } });
    const slot = container.querySelectorAll('.pin-slot')[0]!;
    await fireEvent.keyDown(slot, { key: 'a' });
    expect(oninvalid).toHaveBeenCalledWith('a', 0);
  });

  it('onComplete fires when all slots are filled', async () => {
    const onComplete = vi.fn();
    const { container } = render(PinInput, {
      props: { length: 2, onComplete },
    });
    const slots = container.querySelectorAll('.pin-slot');
    await fireEvent.keyDown(slots[0]!, { key: '1' });
    await fireEvent.keyDown(slots[1]!, { key: '2' });
    expect(onComplete).toHaveBeenCalledWith('12');
  });

  it('Backspace on empty slot does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, { props: { onchange } });
    const slot = container.querySelectorAll('.pin-slot')[0]!;
    await fireEvent.keyDown(slot, { key: 'Backspace' });
    expect(onchange).not.toHaveBeenCalled();
  });

  it('Delete clears a filled slot', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, {
      props: { value: '1', length: 1, onchange },
    });
    const slot = container.querySelector('.pin-slot')!;
    await fireEvent.keyDown(slot, { key: 'Delete' });
    expect(onchange).toHaveBeenCalledWith('');
  });

  it('does not fire when disabled', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, { props: { disabled: true, onchange } });
    await fireEvent.keyDown(container.querySelector('.pin-slot')!, { key: '5' });
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('PinInput — paste', () => {
  it('paste distributes characters across slots and calls onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, { props: { length: 4, onchange } });
    await fireEvent.paste(container.querySelectorAll('.pin-slot')[0]!, {
      clipboardData: { getData: () => '1234' },
    });
    expect(onchange).toHaveBeenCalledWith('1234');
  });

  it('paste fires onComplete when all slots are filled', async () => {
    const onComplete = vi.fn();
    const { container } = render(PinInput, { props: { length: 4, onComplete } });
    await fireEvent.paste(container.querySelectorAll('.pin-slot')[0]!, {
      clipboardData: { getData: () => '9876' },
    });
    expect(onComplete).toHaveBeenCalledWith('9876');
  });

  it('paste filters invalid characters', async () => {
    const onchange = vi.fn();
    const { container } = render(PinInput, { props: { length: 4, type: 'numeric', onchange } });
    await fireEvent.paste(container.querySelectorAll('.pin-slot')[0]!, {
      clipboardData: { getData: () => '1a2b' },
    });
    expect(onchange).toHaveBeenCalledWith('12');
  });
});

describe('PinInput — states', () => {
  it('does not have .is-disabled by default', () => {
    const { container } = render(PinInput);
    expect(container.querySelector('.pin-input.is-disabled')).toBeFalsy();
  });

  it('has .is-disabled when disabled=true', () => {
    const { container } = render(PinInput, { props: { disabled: true } });
    expect(container.querySelector('.pin-input.is-disabled')).toBeTruthy();
  });

  it('all slots are disabled when disabled=true', () => {
    const { container } = render(PinInput, { props: { disabled: true } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.disabled).toBe(true));
  });

  it('has .is-invalid on slots when invalid=true', () => {
    const { container } = render(PinInput, { props: { invalid: true } });
    expect(container.querySelector('.pin-slot.is-invalid')).toBeTruthy();
  });

  it('slots have aria-invalid when invalid=true', () => {
    const { container } = render(PinInput, { props: { invalid: true } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    slots.forEach((s) => expect(s.getAttribute('aria-invalid')).toBe('true'));
  });
});

describe('PinInput — groups', () => {
  it('renders separators when groups are defined', () => {
    const { container } = render(PinInput, {
      props: { length: 6, groups: [3, 3] },
    });
    expect(container.querySelectorAll('.pin-separator').length).toBe(1);
  });

  it('renders the correct number of separators for 3 groups', () => {
    const { container } = render(PinInput, {
      props: { length: 9, groups: [3, 3, 3] },
    });
    expect(container.querySelectorAll('.pin-separator').length).toBe(2);
  });

  it('renders no separators when groups do not sum to length', () => {
    const { container } = render(PinInput, {
      props: { length: 6, groups: [2, 2] }, // sums to 4, not 6
    });
    expect(container.querySelectorAll('.pin-separator').length).toBe(0);
  });

  it('still renders all slots even with groups', () => {
    const { container } = render(PinInput, {
      props: { length: 6, groups: [3, 3] },
    });
    expect(container.querySelectorAll('.pin-slot').length).toBe(6);
  });
});

describe('PinInput — initial value', () => {
  it('reflects initial value across slots', () => {
    const { container } = render(PinInput, { props: { value: '123', length: 4 } });
    const slots = container.querySelectorAll<HTMLInputElement>('.pin-slot');
    expect(slots[0]!.value).toBe('1');
    expect(slots[1]!.value).toBe('2');
    expect(slots[2]!.value).toBe('3');
    expect(slots[3]!.value).toBe('');
  });
});
