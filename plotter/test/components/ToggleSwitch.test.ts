import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Switch from '../../src/lib/components/primitives/ToggleSwitch.svelte';

describe('Switch — structure', () => {
  it('renders a .switch wrapper', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch')).toBeTruthy();
  });

  it('renders a .switch-track button', () => {
    const { container } = render(Switch);
    expect(container.querySelector('button.switch-track')).toBeTruthy();
  });

  it('track has role="switch"', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch-track')!.getAttribute('role')).toBe('switch');
  });

  it('track has aria-checked="false" when unchecked', () => {
    const { container } = render(Switch, { props: { checked: false } });
    expect(container.querySelector('.switch-track')!.getAttribute('aria-checked')).toBe('false');
  });

  it('track has aria-checked="true" when checked', () => {
    const { container } = render(Switch, { props: { checked: true } });
    expect(container.querySelector('.switch-track')!.getAttribute('aria-checked')).toBe('true');
  });

  it('renders .switch-thumb by default', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch-thumb')).toBeTruthy();
    expect(container.querySelector('.switch-spinner')).toBeFalsy();
  });
});

describe('Switch — toggle', () => {
  it('clicking calls onchange(true) when starting unchecked', async () => {
    const onchange = vi.fn();
    const { container } = render(Switch, { props: { checked: false, onchange } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(onchange).toHaveBeenCalledWith(true);
  });

  it('clicking calls onchange(false) when starting checked', async () => {
    const onchange = vi.fn();
    const { container } = render(Switch, { props: { checked: true, onchange } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(onchange).toHaveBeenCalledWith(false);
  });

  it('aria-checked updates after click', async () => {
    const { container } = render(Switch, { props: { checked: false } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(container.querySelector('.switch-track')!.getAttribute('aria-checked')).toBe('true');
  });
});

describe('Switch — disabled', () => {
  it('does not have .is-disabled by default', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch.is-disabled')).toBeFalsy();
  });

  it('has .is-disabled when disabled=true', () => {
    const { container } = render(Switch, { props: { disabled: true } });
    expect(container.querySelector('.switch.is-disabled')).toBeTruthy();
  });

  it('track button is disabled when disabled=true', () => {
    const { container } = render(Switch, { props: { disabled: true } });
    expect((container.querySelector('.switch-track') as HTMLButtonElement).disabled).toBe(true);
  });

  it('clicking disabled switch does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(Switch, { props: { disabled: true, onchange } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('Switch — loading', () => {
  it('has .is-loading when loading=true', () => {
    const { container } = render(Switch, { props: { loading: true } });
    expect(container.querySelector('.switch.is-loading')).toBeTruthy();
  });

  it('still renders .switch-thumb when loading (pulsing animation, no separate spinner)', () => {
    const { container } = render(Switch, { props: { loading: true } });
    expect(container.querySelector('.switch-thumb')).toBeTruthy();
    expect(container.querySelector('.switch-spinner')).toBeFalsy();
  });

  it('track has aria-disabled when loading', () => {
    const { container } = render(Switch, { props: { loading: true } });
    expect(container.querySelector('.switch-track')!.getAttribute('aria-disabled')).toBe('true');
  });

  it('clicking loading switch does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(Switch, { props: { loading: true, onchange } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('Switch — readonly', () => {
  it('has .is-readonly when readonly=true', () => {
    const { container } = render(Switch, { props: { readonly: true } });
    expect(container.querySelector('.switch.is-readonly')).toBeTruthy();
  });

  it('clicking readonly switch does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(Switch, { props: { readonly: true, onchange } });
    await fireEvent.click(container.querySelector('.switch-track')!);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('readonly track is not natively disabled (still focusable)', () => {
    const { container } = render(Switch, { props: { readonly: true } });
    expect((container.querySelector('.switch-track') as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('Switch — sizes', () => {
  it('has .size-md by default', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch.size-md')).toBeTruthy();
  });

  it('has .size-sm when size="sm"', () => {
    const { container } = render(Switch, { props: { size: 'sm' } });
    expect(container.querySelector('.switch.size-sm')).toBeTruthy();
  });

  it('has .size-xs when size="xs"', () => {
    const { container } = render(Switch, { props: { size: 'xs' } });
    expect(container.querySelector('.switch.size-xs')).toBeTruthy();
  });
});

describe('Switch — form integration', () => {
  it('renders no hidden input when name is not provided', () => {
    const { container } = render(Switch);
    expect(container.querySelector('input[type="checkbox"]')).toBeFalsy();
  });

  it('renders a hidden checkbox when name is provided', () => {
    const { container } = render(Switch, { props: { name: 'feature' } });
    expect(container.querySelector('input[type="checkbox"]')).toBeTruthy();
  });

  it('hidden input has the correct name', () => {
    const { container } = render(Switch, { props: { name: 'feature' } });
    expect(
      (container.querySelector('input[type="checkbox"]') as HTMLInputElement).name,
    ).toBe('feature');
  });

  it('hidden input has value="on" by default', () => {
    const { container } = render(Switch, { props: { name: 'feature' } });
    expect(
      (container.querySelector('input[type="checkbox"]') as HTMLInputElement).value,
    ).toBe('on');
  });

  it('hidden input is checked when checked=true', () => {
    const { container } = render(Switch, { props: { name: 'feature', checked: true } });
    expect(
      (container.querySelector('input[type="checkbox"]') as HTMLInputElement).checked,
    ).toBe(true);
  });
});

describe('Switch — status labels', () => {
  it('renders no .switch-status when no labels are provided', () => {
    const { container } = render(Switch);
    expect(container.querySelector('.switch-status')).toBeFalsy();
  });

  it('renders .switch-status with labelOn text when checked', () => {
    const { container } = render(Switch, {
      props: { checked: true, labelOn: 'Enabled', labelOff: 'Disabled' },
    });
    expect(container.querySelector('.switch-status')!.textContent).toBe('Enabled');
  });

  it('renders .switch-status with labelOff text when unchecked', () => {
    const { container } = render(Switch, {
      props: { checked: false, labelOn: 'Enabled', labelOff: 'Disabled' },
    });
    expect(container.querySelector('.switch-status')!.textContent).toBe('Disabled');
  });

  it('renders no .switch-status when checked and only labelOff is set', () => {
    const { container } = render(Switch, {
      props: { checked: true, labelOff: 'Off' },
    });
    expect(container.querySelector('.switch-status')).toBeFalsy();
  });
});
