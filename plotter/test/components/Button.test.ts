import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Button from '../../src/lib/components/primitives/Button.svelte';

describe('Button', () => {
  it('renders a <button> element', () => {
    const { container } = render(Button);
    expect(container.querySelector('button')).toBeTruthy();
  });

  it('has the "button" class', () => {
    const { container } = render(Button);
    expect(container.querySelector('button')?.classList.contains('button')).toBe(true);
  });

  it('adds "button-full" class when variant is "full"', () => {
    const { container } = render(Button, { props: { variant: 'full' } });
    expect(container.querySelector('button')?.classList.contains('button-full')).toBe(true);
  });

  it('does not add "button-full" class for default variant', () => {
    const { container } = render(Button, { props: { variant: 'default' } });
    expect(container.querySelector('button')?.classList.contains('button-full')).toBe(false);
  });

  it('calls onclick when clicked', async () => {
    const handler = vi.fn();
    const { container } = render(Button, { props: { onclick: handler } });
    const btn = container.querySelector('button');
    if (!btn) throw new Error('button not found');
    await fireEvent.click(btn);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('sets disabled attribute when disabled=true', () => {
    const { container } = render(Button, { props: { disabled: true } });
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('sets aria-disabled when disabled=true', () => {
    const { container } = render(Button, { props: { disabled: true } });
    expect(container.querySelector('button')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('has both disabled attribute and property when disabled', () => {
    const { container } = render(Button, { props: { disabled: true } });
    const btn = container.querySelector('button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.hasAttribute('disabled')).toBe(true);
  });
});
