import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import CompoundSelector from '../../src/lib/components/primitives/CompoundSelector.svelte';

const MODES = [
  { value: 'hue', label: 'hue' },
  { value: 'key', label: 'key' },
];

describe('CompoundSelector', () => {
  it('renders a .compound-selector container', () => {
    const { container } = render(CompoundSelector, { props: { mode: 'hue', modes: MODES } });
    expect(container.querySelector('.compound-selector')).toBeTruthy();
  });

  it('renders a mode select with all options', () => {
    const { container } = render(CompoundSelector, { props: { mode: 'hue', modes: MODES } });
    const select = container.querySelector('.mode-select');
    expect(select).toBeTruthy();
    const opts = select!.querySelectorAll('option');
    expect(opts.length).toBe(2);
    expect(opts[0]!.value).toBe('hue');
    expect(opts[1]!.value).toBe('key');
  });

  it('sets initial mode value on the select', () => {
    const { container } = render(CompoundSelector, { props: { mode: 'key', modes: MODES } });
    expect((container.querySelector('.mode-select') as HTMLSelectElement).value).toBe('key');
  });

  it('calls onmodechange when mode selection changes', async () => {
    const handler = vi.fn();
    const { container } = render(CompoundSelector, {
      props: { mode: 'hue', modes: MODES, onmodechange: handler },
    });
    const select = container.querySelector('.mode-select');
    await fireEvent.change(select!, { target: { value: 'key' } });
    expect(handler).toHaveBeenCalledWith('key');
  });

  it('adds invalid class when invalid prop is true', () => {
    const { container } = render(CompoundSelector, {
      props: { mode: 'hue', modes: MODES, invalid: true },
    });
    expect(container.querySelector('.compound-selector.invalid')).toBeTruthy();
  });

  it('does not have invalid class by default', () => {
    const { container } = render(CompoundSelector, { props: { mode: 'hue', modes: MODES } });
    expect(container.querySelector('.compound-selector.invalid')).toBeFalsy();
  });
});
