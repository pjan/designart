import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ColorSelector from '../../src/lib/components/primitives/ColorSelector.svelte';

function hexParse(text: string): string | null {
  const m = text.match(/^#?([0-9a-fA-F]{6})$/);
  return m ? `#${m[1]!.toLowerCase()}` : null;
}

describe('ColorSelector', () => {
  it('renders a .color-selector container', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.color-selector')).toBeTruthy();
  });

  it('renders a .color-swatch with the hex background', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    const swatch = container.querySelector('.color-swatch') as HTMLElement;
    expect(swatch).toBeTruthy();
    // jsdom normalizes hex to rgb()
    expect(swatch.style.background).toContain('rgb(59, 130, 246)');
  });

  it('renders a text input .color-string in editable mode', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('input.color-string')).toBeTruthy();
    expect(container.querySelector('span.color-string')).toBeFalsy();
  });

  it('renders a span .color-string in readonly mode', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', readonly: true } });
    expect(container.querySelector('span.color-string')).toBeTruthy();
    expect(container.querySelector('input.color-string')).toBeFalsy();
  });

  it('shows hex value in readonly span', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', readonly: true } });
    expect(container.querySelector('span.color-string')!.textContent).toBe('#3b82f6');
  });

  it('text input shows the hex value initially', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    const input = container.querySelector('input.color-string') as HTMLInputElement;
    expect(input.value).toBe('#3b82f6');
  });

  it('adds .is-invalid class when invalid prop is true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', invalid: true } });
    expect(container.querySelector('.color-selector.is-invalid')).toBeTruthy();
  });

  it('adds .is-inline class when inline prop is true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', inline: true } });
    expect(container.querySelector('.color-selector.is-inline')).toBeTruthy();
  });

  it('does not have .is-inline class by default', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.color-selector.is-inline')).toBeFalsy();
  });

  it('shows .is-invalid when typing an unparseable value', async () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', parse: hexParse } });
    const input = container.querySelector('input.color-string')!;
    await fireEvent.input(input, { target: { value: 'notacolor' } });
    expect(container.querySelector('.color-selector.is-invalid')).toBeTruthy();
  });

  it('clears .is-invalid when typing a valid value', async () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', parse: hexParse } });
    const input = container.querySelector('input.color-string')!;
    await fireEvent.input(input, { target: { value: 'notacolor' } });
    expect(container.querySelector('.color-selector.is-invalid')).toBeTruthy();
    await fireEvent.input(input, { target: { value: '#ef4444' } });
    expect(container.querySelector('.color-selector.is-invalid')).toBeFalsy();
  });

  it('calls onchange with resolved hex on commit', async () => {
    const handler = vi.fn();
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', parse: hexParse, onchange: handler },
    });
    await fireEvent.change(container.querySelector('input.color-string')!, {
      target: { value: '#ef4444' },
    });
    expect(handler).toHaveBeenCalledWith('#ef4444');
  });

  it('does not call onchange for invalid input on commit', async () => {
    const handler = vi.fn();
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', parse: hexParse, onchange: handler },
    });
    await fireEvent.change(container.querySelector('input.color-string')!, {
      target: { value: 'notacolor' },
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it('sets placeholder on the input', () => {
    const { container } = render(ColorSelector, {
      props: { hex: '', placeholder: 'Pick a color…' },
    });
    expect(
      (container.querySelector('input.color-string') as HTMLInputElement).placeholder,
    ).toBe('Pick a color…');
  });

  it('readonly span has role=button for accessibility', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', readonly: true } });
    expect(container.querySelector('span.color-string')!.getAttribute('role')).toBe('button');
  });
});

describe('ColorSelector — built-in buttons', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not render .btn-picker when picker prop is absent', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.btn-picker')).toBeFalsy();
  });

  it('renders .btn-picker when picker=true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', picker: true } });
    expect(container.querySelector('.btn-picker')).toBeTruthy();
  });

  it('.btn-picker contains an svg', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', picker: true } });
    expect(container.querySelector('.btn-picker svg')).toBeTruthy();
  });

  it('does not render .btn-eyedropper when eyedropper prop is absent', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.btn-eyedropper')).toBeFalsy();
  });

  it('renders .btn-eyedropper when eyedropper=true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', eyedropper: true } });
    expect(container.querySelector('.btn-eyedropper')).toBeTruthy();
  });

  it('.btn-eyedropper is disabled when EyeDropper API is unavailable', () => {
    // jsdom does not have EyeDropper — button should be disabled
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', eyedropper: true } });
    const btn = container.querySelector('.btn-eyedropper') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });

  it('.btn-eyedropper is enabled when EyeDropper API is available', () => {
    vi.stubGlobal('EyeDropper', class {
      open() { return Promise.resolve({ sRGBHex: '#ff0000' }); }
    });
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', eyedropper: true } });
    const btn = container.querySelector('.btn-eyedropper') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
  });

  it('.btn-eyedropper calls onchange with the picked hex on success', async () => {
    vi.stubGlobal('EyeDropper', class {
      open() { return Promise.resolve({ sRGBHex: '#cafe00' }); }
    });
    const handler = vi.fn();
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', eyedropper: true, onchange: handler },
    });
    await fireEvent.click(container.querySelector('.btn-eyedropper')!);
    // EyeDropper.open is async — wait a tick
    await new Promise((r) => setTimeout(r, 0));
    expect(handler).toHaveBeenCalledWith('#cafe00');
  });

  it('renders both .btn-eyedropper and .btn-picker when both props are true', () => {
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', picker: true, eyedropper: true },
    });
    expect(container.querySelector('.btn-eyedropper')).toBeTruthy();
    expect(container.querySelector('.btn-picker')).toBeTruthy();
  });

  it('eyedropper button appears before picker button in DOM order', () => {
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', picker: true, eyedropper: true },
    });
    const buttons = container.querySelectorAll('.btn-eyedropper, .btn-picker');
    expect(buttons[0]!.classList.contains('btn-eyedropper')).toBe(true);
    expect(buttons[1]!.classList.contains('btn-picker')).toBe(true);
  });
});
