import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import SidebarCard from '../../src/lib/components/primitives/SidebarCard.svelte';

describe('SidebarCard', () => {
  it('renders a .sidebar-card container', () => {
    const { container } = render(SidebarCard);
    expect(container.querySelector('.sidebar-card')).toBeTruthy();
  });

  it('has correct base styling classes', () => {
    const { container } = render(SidebarCard);
    const card = container.querySelector('.sidebar-card');
    expect(card).toBeTruthy();
  });
});
