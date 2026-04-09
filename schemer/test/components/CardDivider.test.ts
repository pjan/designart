import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import CardDivider from '../../src/lib/components/primitives/CardDivider.svelte';

describe('CardDivider', () => {
  it('renders a .card-divider element', () => {
    const { container } = render(CardDivider);
    expect(container.querySelector('.card-divider')).toBeTruthy();
  });

  it('is an empty div (no text content)', () => {
    const { container } = render(CardDivider);
    expect(container.querySelector('.card-divider')!.textContent!.trim()).toBe('');
  });
});
