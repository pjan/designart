import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ColorInput from '../../src/lib/components/primitives/ColorInput.svelte';

describe('ColorInput', () => {
  it('does not render the popover by default (closed state)', () => {
    const { container } = render(ColorInput, { props: { hex: '#3b82f6' } });
    // Portal moves elements to document.body, but since isOpen=false nothing is rendered
    expect(document.body.querySelector('.color-picker')).toBeFalsy();
    expect(document.body.querySelector('.picker-backdrop')).toBeFalsy();
  });

  it('can be instantiated without errors', () => {
    const { component } = render(ColorInput, { props: { hex: '#3b82f6' } });
    expect(component).toBeTruthy();
  });

  it('accepts a format prop without error', () => {
    const { component } = render(ColorInput, {
      props: { hex: '#3b82f6', format: 'RGB' },
    });
    expect(component).toBeTruthy();
  });

  it('accepts onchange and onclose callbacks', () => {
    const { component } = render(ColorInput, {
      props: {
        hex: '#3b82f6',
        onchange: () => {},
        onclose: () => {},
      },
    });
    expect(component).toBeTruthy();
  });

  // Note: Full open/close testing requires imperative method calls via bind:this.
  // The popover uses a portal (appended to document.body), which works in jsdom
  // but testing pointer events on a canvas (HEX mode 2D picker) requires a real browser.
});
