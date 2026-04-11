import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import DropdownSelect from '../../src/lib/components/primitives/DropdownSelect.svelte';

const OPTIONS = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
  { value: 'c', label: 'Option C' },
];

describe('DropdownSelect', () => {
  it('renders a <select> element', () => {
    const { container } = render(DropdownSelect, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('select')).toBeTruthy();
  });

  it('renders the correct number of options', () => {
    const { container } = render(DropdownSelect, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelectorAll('option').length).toBe(3);
  });

  it('renders option labels correctly', () => {
    const { container } = render(DropdownSelect, { props: { value: 'a', options: OPTIONS } });
    const labels = Array.from(container.querySelectorAll('option')).map((o) => o.textContent);
    expect(labels).toEqual(['Option A', 'Option B', 'Option C']);
  });

  it('has "compact" class when variant is "compact"', () => {
    const { container } = render(DropdownSelect, {
      props: { value: 'a', options: OPTIONS, variant: 'compact' },
    });
    expect(container.querySelector('select')?.classList.contains('compact')).toBe(true);
  });

  it('does not have "compact" class for default variant', () => {
    const { container } = render(DropdownSelect, {
      props: { value: 'a', options: OPTIONS, variant: 'default' },
    });
    expect(container.querySelector('select')?.classList.contains('compact')).toBe(false);
  });

  it('calls onchange with the selected value', async () => {
    const handler = vi.fn();
    const { container } = render(DropdownSelect, {
      props: { value: 'a', options: OPTIONS, onchange: handler },
    });
    const select = container.querySelector('select') as HTMLSelectElement;
    await fireEvent.change(select, { target: { value: 'b' } });
    expect(handler).toHaveBeenCalledWith('b');
  });
});
