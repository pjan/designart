import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import CollapsibleSection from '../../src/lib/components/primitives/CollapsibleSection.svelte';

describe('CollapsibleSection', () => {
  it('renders the title in the header button', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'My Section' } });
    expect(container.querySelector('button')?.textContent).toContain('My Section');
  });

  it('sets aria-expanded="true" when not collapsed', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: false } });
    expect(container.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
  });

  it('sets aria-expanded="false" when collapsed', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: true } });
    expect(container.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('content does not have is-collapsed class when collapsed=false', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: false } });
    expect(container.querySelector('.content')?.classList.contains('is-collapsed')).toBe(false);
  });

  it('content has is-collapsed class when collapsed=true', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: true } });
    expect(container.querySelector('.content')?.classList.contains('is-collapsed')).toBe(true);
  });

  it('clicking the header toggles collapsed state', async () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: false } });
    const button = container.querySelector('button') as HTMLButtonElement;
    await fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});
