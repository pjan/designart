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
    const { container } = render(DropdownSelect, { props: { options: OPTIONS, value: 'a' } });
    expect(container.querySelector('select')).toBeTruthy();
  });

  it('renders all options', () => {
    const { container } = render(DropdownSelect, { props: { options: OPTIONS, value: 'a' } });
    const opts = container.querySelectorAll('option');
    expect(opts.length).toBe(3);
    expect(opts[0]!.textContent).toBe('Option A');
    expect(opts[1]!.textContent).toBe('Option B');
    expect(opts[2]!.textContent).toBe('Option C');
  });

  it('sets initial value correctly', () => {
    const { container } = render(DropdownSelect, { props: { options: OPTIONS, value: 'b' } });
    expect(container.querySelector('select')!.value).toBe('b');
  });

  it('has default variant class (dropdown-select, no compact)', () => {
    const { container } = render(DropdownSelect, { props: { options: OPTIONS, value: 'a' } });
    const select = container.querySelector('select')!;
    expect(select.classList.contains('dropdown-select')).toBe(true);
    expect(select.classList.contains('compact')).toBe(false);
  });

  it('has compact class when variant is compact', () => {
    const { container } = render(DropdownSelect, {
      props: { options: OPTIONS, value: 'a', variant: 'compact' },
    });
    expect(container.querySelector('select')!.classList.contains('compact')).toBe(true);
  });

  it('calls onchange with the new value when selection changes', async () => {
    const handler = vi.fn();
    const { container } = render(DropdownSelect, {
      props: { options: OPTIONS, value: 'a', onchange: handler },
    });
    const select = container.querySelector('select')!;
    await fireEvent.change(select, { target: { value: 'c' } });
    expect(handler).toHaveBeenCalledWith('c');
  });

  it('renders option values as value attributes', () => {
    const { container } = render(DropdownSelect, { props: { options: OPTIONS, value: 'a' } });
    const opts = container.querySelectorAll('option');
    expect(opts[0]!.value).toBe('a');
    expect(opts[1]!.value).toBe('b');
    expect(opts[2]!.value).toBe('c');
  });
});
