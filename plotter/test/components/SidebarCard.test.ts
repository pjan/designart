import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import SidebarCard from '../../src/lib/components/primitives/SidebarCard.svelte';

describe('SidebarCard', () => {
  it('renders the sidebar-card wrapper', () => {
    const { container } = render(SidebarCard);
    expect(container.querySelector('.sidebar-card')).toBeTruthy();
  });
});
