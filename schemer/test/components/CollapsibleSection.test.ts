import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import CollapsibleSection from '../../src/lib/components/primitives/CollapsibleSection.svelte';

describe('CollapsibleSection', () => {
  it('renders the title text', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Settings' } });
    const header = container.querySelector('.section-header');
    expect(header!.textContent).toContain('Settings');
  });

  it('renders section content visible by default', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test' } });
    const content = container.querySelector('.section-content');
    expect(content!.classList.contains('collapsed')).toBe(false);
  });

  it('renders collapsed when collapsed prop is true', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test', collapsed: true } });
    const content = container.querySelector('.section-content');
    expect(content!.classList.contains('collapsed')).toBe(true);
  });

  it('toggles collapsed state on header click', async () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test' } });
    const header = container.querySelector('.section-header');
    const content = container.querySelector('.section-content');

    expect(content!.classList.contains('collapsed')).toBe(false);
    await fireEvent.click(header!);
    expect(content!.classList.contains('collapsed')).toBe(true);
    await fireEvent.click(header!);
    expect(content!.classList.contains('collapsed')).toBe(false);
  });

  it('toggle arrow rotates when collapsed', async () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test' } });
    const arrow = container.querySelector('.toggle-arrow');
    const header = container.querySelector('.section-header');

    expect(arrow!.classList.contains('collapsed')).toBe(false);
    await fireEvent.click(header!);
    expect(arrow!.classList.contains('collapsed')).toBe(true);
  });

  it('header is a <button> element (accessible)', () => {
    const { container } = render(CollapsibleSection, { props: { title: 'Test' } });
    expect(container.querySelector('button.section-header')).toBeTruthy();
  });
});
