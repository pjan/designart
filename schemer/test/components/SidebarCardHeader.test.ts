import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import SidebarCardHeader from '../../src/lib/components/primitives/SidebarCardHeader.svelte';

describe('SidebarCardHeader', () => {
  it('renders a name input with the provided name', () => {
    const { container } = render(SidebarCardHeader, { props: { name: 'Blue' } });
    const input = container.querySelector('.hue-name-input') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.value).toBe('Blue');
  });

  it('renders a color dot when color is provided', () => {
    const { container } = render(SidebarCardHeader, { props: { color: '#3b82f6', name: 'Blue' } });
    const dot = container.querySelector('.sidebar-card-dot') as HTMLElement;
    expect(dot).toBeTruthy();
    // jsdom normalizes hex to rgb()
    expect(dot.style.background).toContain('rgb(59, 130, 246)');
  });

  it('does not render a color dot when color is null', () => {
    const { container } = render(SidebarCardHeader, { props: { name: 'Test' } });
    expect(container.querySelector('.sidebar-card-dot')).toBeFalsy();
  });

  it('renders a remove button when onremove is provided', () => {
    const { container } = render(SidebarCardHeader, {
      props: { name: 'Test', onremove: () => {} },
    });
    expect(container.querySelector('.remove-btn')).toBeTruthy();
  });

  it('does not render a remove button when onremove is null', () => {
    const { container } = render(SidebarCardHeader, { props: { name: 'Test' } });
    expect(container.querySelector('.remove-btn')).toBeFalsy();
  });

  it('calls onremove when remove button is clicked', async () => {
    const handler = vi.fn();
    const { container } = render(SidebarCardHeader, { props: { name: 'Test', onremove: handler } });
    await fireEvent.click(container.querySelector('.remove-btn')!);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
