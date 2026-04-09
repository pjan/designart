import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Button from '../../src/lib/components/primitives/Button.svelte';

describe('Button', () => {
  it('renders as a <button> element', () => {
    const { container } = render(Button);
    expect(container.querySelector('button')).toBeTruthy();
  });

  it('has btn class by default', () => {
    const { container } = render(Button);
    expect(container.querySelector('button')!.classList.contains('btn')).toBe(true);
  });

  it('adds btn-full class when variant is full', () => {
    const { container } = render(Button, { props: { variant: 'full' } });
    expect(container.querySelector('button')!.classList.contains('btn-full')).toBe(true);
  });

  it('does not add btn-full class for default variant', () => {
    const { container } = render(Button, { props: { variant: 'default' } });
    expect(container.querySelector('button')!.classList.contains('btn-full')).toBe(false);
  });

  it('calls onclick when clicked', async () => {
    const handler = vi.fn();
    const { container } = render(Button, { props: { onclick: handler } });
    await fireEvent.click(container.querySelector('button')!);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('sets disabled attribute', () => {
    const { container } = render(Button, { props: { disabled: true } });
    expect((container.querySelector('button') as HTMLButtonElement).disabled).toBe(true);
  });

  it('is not interactive when disabled (button has disabled attribute)', () => {
    const { container } = render(Button, { props: { disabled: true } });
    const btn = container.querySelector('button') as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.hasAttribute('disabled')).toBe(true);
  });
});
