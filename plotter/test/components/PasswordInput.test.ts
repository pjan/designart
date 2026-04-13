import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import PasswordInput from '../../src/lib/components/primitives/PasswordInput.svelte';

describe('PasswordInput — structure', () => {
  it('renders a .password-input wrapper', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('.password-input')).toBeTruthy();
  });

  it('renders an input with type="password" by default', () => {
    const { container } = render(PasswordInput);
    const input = container.querySelector('input') as HTMLInputElement;
    expect(input.type).toBe('password');
  });

  it('renders a .toggle-btn button', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('.toggle-btn')).toBeTruthy();
  });

  it('toggle button has aria-label="Show password" when hidden', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('.toggle-btn')!.getAttribute('aria-label')).toBe(
      'Show password',
    );
  });
});

describe('PasswordInput — show / hide toggle', () => {
  it('clicking the toggle button changes input type to "text"', async () => {
    const { container } = render(PasswordInput);
    await fireEvent.click(container.querySelector('.toggle-btn')!);
    expect((container.querySelector('input') as HTMLInputElement).type).toBe('text');
  });

  it('toggle button aria-label changes to "Hide password" when visible', async () => {
    const { container } = render(PasswordInput);
    await fireEvent.click(container.querySelector('.toggle-btn')!);
    expect(container.querySelector('.toggle-btn')!.getAttribute('aria-label')).toBe(
      'Hide password',
    );
  });

  it('clicking the toggle button again changes type back to "password"', async () => {
    const { container } = render(PasswordInput);
    const btn = container.querySelector('.toggle-btn')!;
    await fireEvent.click(btn);
    await fireEvent.click(btn);
    expect((container.querySelector('input') as HTMLInputElement).type).toBe('password');
  });
});

describe('PasswordInput — value callbacks', () => {
  it('fires oninput with the current value', async () => {
    const oninput = vi.fn();
    const { container } = render(PasswordInput, { props: { oninput } });
    const input = container.querySelector('input')!;
    await fireEvent.input(input, { target: { value: 'secret' } });
    expect(oninput).toHaveBeenCalledWith('secret');
  });

  it('fires onchange with the current value on blur', async () => {
    const onchange = vi.fn();
    const { container } = render(PasswordInput, { props: { onchange } });
    const input = container.querySelector('input')!;
    await fireEvent.change(input, { target: { value: 'secret' } });
    expect(onchange).toHaveBeenCalledWith('secret');
  });
});

describe('PasswordInput — states', () => {
  it('does not have .is-disabled by default', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('.password-input.is-disabled')).toBeFalsy();
  });

  it('has .is-disabled when disabled=true', () => {
    const { container } = render(PasswordInput, { props: { disabled: true } });
    expect(container.querySelector('.password-input.is-disabled')).toBeTruthy();
  });

  it('input is disabled when disabled=true', () => {
    const { container } = render(PasswordInput, { props: { disabled: true } });
    expect((container.querySelector('input') as HTMLInputElement).disabled).toBe(true);
  });

  it('toggle button is disabled when disabled=true', () => {
    const { container } = render(PasswordInput, { props: { disabled: true } });
    expect((container.querySelector('.toggle-btn') as HTMLButtonElement).disabled).toBe(true);
  });

  it('has .is-readonly when readonly=true', () => {
    const { container } = render(PasswordInput, { props: { readonly: true } });
    expect(container.querySelector('.password-input.is-readonly')).toBeTruthy();
  });

  it('has .is-invalid on the field wrapper when invalid=true', () => {
    const { container } = render(PasswordInput, { props: { invalid: true } });
    expect(container.querySelector('.password-field.is-invalid')).toBeTruthy();
  });
});

describe('PasswordInput — strength meter', () => {
  it('does not render .strength-bar by default', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('.strength-bar')).toBeFalsy();
  });

  it('renders .strength-bar when strength=true', () => {
    const { container } = render(PasswordInput, { props: { strength: true } });
    expect(container.querySelector('.strength-bar')).toBeTruthy();
  });

  it('renders 4 segments for the default strength levels', () => {
    const { container } = render(PasswordInput, { props: { strength: true } });
    expect(container.querySelectorAll('.strength-segment').length).toBe(4);
  });

  it('renders the correct number of segments for custom levels', () => {
    const levels = [
      { minLength: 0, label: 'Low', color: 'red' },
      { minLength: 10, label: 'Medium', color: 'orange' },
      { minLength: 20, label: 'High', color: 'green' },
    ];
    const { container } = render(PasswordInput, { props: { strength: true, strengthLevels: levels } });
    expect(container.querySelectorAll('.strength-segment').length).toBe(3);
  });

  it('strength meter has role="meter"', () => {
    const { container } = render(PasswordInput, { props: { strength: true } });
    expect(container.querySelector('[role="meter"]')).toBeTruthy();
  });

  it('strength meter aria-valuenow starts at 0 (Weak level)', () => {
    const { container } = render(PasswordInput, { props: { strength: true } });
    const meter = container.querySelector('[role="meter"]')!;
    expect(meter.getAttribute('aria-valuenow')).toBe('0');
  });

  it('renders a .strength-label inside the meter', () => {
    const { container } = render(PasswordInput, { props: { strength: true } });
    expect(container.querySelector('.strength-label')).toBeTruthy();
  });
});

describe('PasswordInput — ignorePasswordManagers', () => {
  it('does not add data-lpignore by default', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('input')!.hasAttribute('data-lpignore')).toBe(false);
  });

  it('adds data-lpignore when ignorePasswordManagers=true', () => {
    const { container } = render(PasswordInput, { props: { ignorePasswordManagers: true } });
    expect(container.querySelector('input')!.getAttribute('data-lpignore')).toBe('true');
  });

  it('adds data-1p-ignore when ignorePasswordManagers=true', () => {
    const { container } = render(PasswordInput, { props: { ignorePasswordManagers: true } });
    expect(container.querySelector('input')!.getAttribute('data-1p-ignore')).toBe('true');
  });
});

describe('PasswordInput — autocomplete', () => {
  it('has autocomplete="current-password" by default', () => {
    const { container } = render(PasswordInput);
    expect(container.querySelector('input')!.getAttribute('autocomplete')).toBe(
      'current-password',
    );
  });

  it('sets autocomplete="new-password" when specified', () => {
    const { container } = render(PasswordInput, { props: { autocomplete: 'new-password' } });
    expect(container.querySelector('input')!.getAttribute('autocomplete')).toBe('new-password');
  });
});
