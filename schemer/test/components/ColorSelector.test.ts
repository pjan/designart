import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ColorSelector from '../../src/lib/components/primitives/ColorSelector.svelte';

function hexParse(text: string) {
  const m = text.match(/^#?([0-9a-fA-F]{6})$/);
  return m ? `#${m[1]!.toLowerCase()}` : null;
}

describe('ColorSelector', () => {
  it('renders a .color-swatch-row container', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.color-swatch-row')).toBeTruthy();
  });

  it('renders a color swatch with the hex background', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    const swatch = container.querySelector('.color-swatch');
    expect(swatch).toBeTruthy();
    // jsdom normalizes hex to rgb()
    expect((swatch as HTMLElement).style.background).toContain('rgb(59, 130, 246)');
  });

  it('renders a text input in editable mode', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('input.color-string')).toBeTruthy();
    expect(container.querySelector('span.color-string')).toBeFalsy();
  });

  it('renders a span in readonly mode', () => {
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

  it('adds invalid class when invalid prop is true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', invalid: true } });
    expect(container.querySelector('.color-swatch-row.invalid')).toBeTruthy();
  });

  it('adds inline class when inline prop is true', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', inline: true } });
    expect(container.querySelector('.color-swatch-row.inline')).toBeTruthy();
  });

  it('does not have inline class by default', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6' } });
    expect(container.querySelector('.color-swatch-row.inline')).toBeFalsy();
  });

  it('shows invalid state when typing an unparseable value', async () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', parse: hexParse } });
    const input = container.querySelector('input.color-string');
    await fireEvent.input(input!, { target: { value: 'notacolor' } });
    expect(container.querySelector('.color-swatch-row.invalid')).toBeTruthy();
  });

  it('clears invalid state when typing a valid value', async () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', parse: hexParse } });
    const input = container.querySelector('input.color-string');
    await fireEvent.input(input!, { target: { value: 'notacolor' } });
    expect(container.querySelector('.color-swatch-row.invalid')).toBeTruthy();
    await fireEvent.input(input!, { target: { value: '#ef4444' } });
    expect(container.querySelector('.color-swatch-row.invalid')).toBeFalsy();
  });

  it('calls onchange with resolved hex on commit', async () => {
    const handler = vi.fn();
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', parse: hexParse, onchange: handler },
    });
    const input = container.querySelector('input.color-string');
    await fireEvent.change(input!, { target: { value: '#ef4444' } });
    expect(handler).toHaveBeenCalledWith('#ef4444');
  });

  it('does not call onchange for invalid input on commit', async () => {
    const handler = vi.fn();
    const { container } = render(ColorSelector, {
      props: { hex: '#3b82f6', parse: hexParse, onchange: handler },
    });
    const input = container.querySelector('input.color-string');
    await fireEvent.change(input!, { target: { value: 'notacolor' } });
    expect(handler).not.toHaveBeenCalled();
  });

  it('sets placeholder on the input', () => {
    const { container } = render(ColorSelector, {
      props: { hex: '', placeholder: 'Pick a color…' },
    });
    expect((container.querySelector('input.color-string') as HTMLInputElement).placeholder).toBe(
      'Pick a color…',
    );
  });

  it('readonly span has role=button for accessibility', () => {
    const { container } = render(ColorSelector, { props: { hex: '#3b82f6', readonly: true } });
    expect(container.querySelector('span.color-string')!.getAttribute('role')).toBe('button');
  });
});
