import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ToggleButton from '../../src/lib/components/primitives/ToggleButton.svelte';

describe('ToggleButton', () => {
  it('renders a toggle button with the label', () => {
    const { container } = render(ToggleButton, { props: { label: 'Vision' } });
    const btn = container.querySelector('.tt-btn');
    expect(btn).toBeTruthy();
    expect(btn!.textContent).toContain('Vision');
  });

  it('is inactive by default', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test' } });
    expect(container.querySelector('.tt-btn.active')).toBeFalsy();
    expect(container.querySelector('.tt-expanded')).toBeFalsy();
  });

  it('shows expanded content when active', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    expect(container.querySelector('.tt-btn.active')).toBeTruthy();
    expect(container.querySelector('.tt-expanded')).toBeTruthy();
  });

  it('toggles active state on button click', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test' } });
    const btn = container.querySelector('.tt-btn');
    await fireEvent.click(btn!);
    expect(container.querySelector('.tt-btn.active')).toBeTruthy();
    expect(container.querySelector('.tt-expanded')).toBeTruthy();
  });

  it('shows Off button when active', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    const offBtn = container.querySelector('.tt-off-btn');
    expect(offBtn).toBeTruthy();
    expect(offBtn!.textContent).toBe('Off');
  });

  it('deactivates on Off button click', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    const offBtn = container.querySelector('.tt-off-btn');
    await fireEvent.click(offBtn!);
    expect(container.querySelector('.tt-btn.active')).toBeFalsy();
    expect(container.querySelector('.tt-expanded')).toBeFalsy();
  });

  it('has tt-control container class', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test' } });
    expect(container.querySelector('.tt-control')).toBeTruthy();
  });

  it('renders icon HTML when provided', () => {
    const icon = '<svg><circle r="5"/></svg>';
    const { container } = render(ToggleButton, { props: { label: 'Test', icon } });
    expect(container.querySelector('svg')).toBeTruthy();
  });
});
