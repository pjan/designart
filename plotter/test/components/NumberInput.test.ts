import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import NumberInput from '../../src/lib/components/primitives/NumberInput.svelte';

describe('NumberInput', () => {
  it('renders a .number-input container', () => {
    const { container } = render(NumberInput, { props: { value: 5 } });
    expect(container.querySelector('.number-input')).toBeTruthy();
  });

  it('renders .stepper-btn.decrement and .stepper-btn.increment buttons', () => {
    const { container } = render(NumberInput, { props: { value: 5 } });
    expect(container.querySelector('.stepper-btn.decrement')).toBeTruthy();
    expect(container.querySelector('.stepper-btn.increment')).toBeTruthy();
  });

  it('does not render stepper buttons when showSteppers=false', () => {
    const { container } = render(NumberInput, {
      props: { value: 5, showSteppers: false },
    });
    expect(container.querySelector('.stepper-btn.decrement')).toBeFalsy();
    expect(container.querySelector('.stepper-btn.increment')).toBeFalsy();
  });

  it('renders a .number-value input', () => {
    const { container } = render(NumberInput, { props: { value: 5 } });
    expect(container.querySelector('input.number-value')).toBeTruthy();
  });

  it('displays the initial value', () => {
    const { container } = render(NumberInput, { props: { value: 42, step: 1 } });
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    expect(input.value).toBe('42');
  });

  it('formats value according to step decimals', () => {
    const { container } = render(NumberInput, { props: { value: 3.1, step: 0.01 } });
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    expect(input.value).toBe('3.10');
  });

  it('clicking increment calls oninput and onchange with increased value', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(NumberInput, {
      props: { value: 5, step: 1, oninput, onchange },
    });
    await fireEvent.click(container.querySelector('.stepper-btn.increment')!);
    expect(oninput).toHaveBeenCalledWith(6);
    expect(onchange).toHaveBeenCalledWith(6);
  });

  it('clicking decrement calls oninput and onchange with decreased value', async () => {
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(NumberInput, {
      props: { value: 5, step: 1, oninput, onchange },
    });
    await fireEvent.click(container.querySelector('.stepper-btn.decrement')!);
    expect(oninput).toHaveBeenCalledWith(4);
    expect(onchange).toHaveBeenCalledWith(4);
  });

  it('does not exceed max when incrementing', async () => {
    const oninput = vi.fn();
    const { container } = render(NumberInput, {
      props: { value: 10, step: 1, max: 10, oninput },
    });
    await fireEvent.click(container.querySelector('.stepper-btn.increment')!);
    expect(oninput).toHaveBeenCalledWith(10);
  });

  it('does not go below min when decrementing', async () => {
    const oninput = vi.fn();
    const { container } = render(NumberInput, {
      props: { value: 0, step: 1, min: 0, oninput },
    });
    await fireEvent.click(container.querySelector('.stepper-btn.decrement')!);
    expect(oninput).toHaveBeenCalledWith(0);
  });

  it('does not add .is-disabled class by default', () => {
    const { container } = render(NumberInput, { props: { value: 5 } });
    expect(container.querySelector('.number-input.is-disabled')).toBeFalsy();
  });

  it('adds .is-disabled class when disabled=true', () => {
    const { container } = render(NumberInput, { props: { value: 5, disabled: true } });
    expect(container.querySelector('.number-input.is-disabled')).toBeTruthy();
  });

  it('buttons are disabled when disabled=true', () => {
    const { container } = render(NumberInput, { props: { value: 5, disabled: true } });
    const inc = container.querySelector('.stepper-btn.increment') as HTMLButtonElement;
    const dec = container.querySelector('.stepper-btn.decrement') as HTMLButtonElement;
    expect(inc.disabled).toBe(true);
    expect(dec.disabled).toBe(true);
  });

  it('input is disabled when disabled=true', () => {
    const { container } = render(NumberInput, { props: { value: 5, disabled: true } });
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('commits a valid typed value on change event', async () => {
    const onchange = vi.fn();
    const { container } = render(NumberInput, { props: { value: 5, onchange } });
    const input = container.querySelector('input.number-value')!;
    await fireEvent.change(input, { target: { value: '20' } });
    expect(onchange).toHaveBeenCalledWith(20);
  });

  it('commits a valid typed value when Enter is pressed', async () => {
    const onchange = vi.fn();
    const { container } = render(NumberInput, { props: { value: 5, onchange } });
    const input = container.querySelector('input.number-value')!;
    await fireEvent.input(input, { target: { value: '20' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(20);
  });

  it('can commit decimal text without fixed step-based formatting', async () => {
    const onchange = vi.fn();
    const { container } = render(NumberInput, {
      props: { value: 5, step: 10, fixedDecimals: false, onchange },
    });
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: '42.5' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onchange).toHaveBeenCalledWith(42.5);
    expect(input.value).toBe('42.5');
  });

  it('reverts to last good value on invalid text input', async () => {
    const { container } = render(NumberInput, { props: { value: 5, step: 1 } });
    const input = container.querySelector('input.number-value') as HTMLInputElement;
    await fireEvent.change(input, { target: { value: 'notanumber' } });
    expect(input.value).toBe('5');
  });

  it('clamps typed value to min on commit', async () => {
    const onchange = vi.fn();
    const { container } = render(NumberInput, { props: { value: 5, min: 0, max: 10, onchange } });
    await fireEvent.change(container.querySelector('input.number-value')!, {
      target: { value: '-99' },
    });
    expect(onchange).toHaveBeenCalledWith(0);
  });

  it('clamps typed value to max on commit', async () => {
    const onchange = vi.fn();
    const { container } = render(NumberInput, { props: { value: 5, min: 0, max: 10, onchange } });
    await fireEvent.change(container.querySelector('input.number-value')!, {
      target: { value: '99' },
    });
    expect(onchange).toHaveBeenCalledWith(10);
  });
});
