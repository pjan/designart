import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ToggleButton from '../../src/lib/components/primitives/ToggleButton.svelte';

describe('ToggleButton', () => {
  it('renders a button', () => {
    const { container } = render(ToggleButton, { props: { label: 'Vision' } });
    expect(container.querySelector('button')).toBeTruthy();
  });

  it('renders the label text', () => {
    const { container } = render(ToggleButton, { props: { label: 'Vision' } });
    expect(container.querySelector('.toggle-button')?.textContent).toContain('Vision');
  });

  it('does not have "is-active" class when inactive', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: false } });
    expect(container.querySelector('.toggle-button')?.classList.contains('is-active')).toBe(false);
  });

  it('has "is-active" class when active', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    expect(container.querySelector('.toggle-button')?.classList.contains('is-active')).toBe(true);
  });

  it('clicking toggles from inactive to active', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: false } });
    const button = container.querySelector('.toggle-button') as HTMLButtonElement;
    await fireEvent.click(button);
    expect(button.classList.contains('is-active')).toBe(true);
  });

  it('clicking toggles from active to inactive', async () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    const button = container.querySelector('.toggle-button') as HTMLButtonElement;
    await fireEvent.click(button);
    expect(button.classList.contains('is-active')).toBe(false);
  });

  it('shows expanded panel and Off button when active', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: true } });
    expect(container.querySelector('.expanded-panel')).toBeTruthy();
    expect(container.querySelector('.collapse-button')?.textContent).toBe('Off');
  });

  it('hides expanded panel when inactive', () => {
    const { container } = render(ToggleButton, { props: { label: 'Test', active: false } });
    expect(container.querySelector('.expanded-panel')).toBeNull();
  });
});
