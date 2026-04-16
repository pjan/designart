import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import ShuffleFieldChipHarness from './ShuffleFieldChipHarness.svelte';
import ShuffleFieldSelectHarness from './ShuffleFieldSelectHarness.svelte';

describe('ShuffleField', () => {
  it('shows no selected chip while shuffle is enabled', () => {
    const { container } = render(ShuffleFieldChipHarness, { props: { value: 'b', shuffle: true } });

    expect(container.querySelector('.chip.is-selected')).toBeFalsy();
  });

  it('shows the rendered trait value when shuffle is disabled', () => {
    const { container } = render(ShuffleFieldChipHarness, { props: { value: 'b', shuffle: false } });

    expect(container.querySelector('.chip.is-selected')?.textContent).toContain('Beta');
  });

  it('clicking a chip while shuffle is enabled turns shuffle off and updates the value', async () => {
    const onShuffleChange = vi.fn();
    const onValueChange = vi.fn();
    const { container } = render(ShuffleFieldChipHarness, {
      props: {
        value: 'a',
        shuffle: true,
        onShuffleChange,
        onValueChange,
      },
    });

    await fireEvent.click(container.querySelectorAll('.chip')[1] as HTMLElement);

    expect(onShuffleChange).toHaveBeenCalledWith(false);
    expect(onValueChange).toHaveBeenCalledWith('b');
  });

  it('toggling the header switch delegates the shuffle state change', async () => {
    const onShuffleChange = vi.fn();
    const { getByRole } = render(ShuffleFieldChipHarness, {
      props: {
        value: 'a',
        shuffle: true,
        onShuffleChange,
        toggleAriaLabel: 'Shuffle field type',
      },
    });

    await fireEvent.click(getByRole('switch', { name: 'Shuffle field type' }));

    expect(onShuffleChange).toHaveBeenCalledWith(false);
  });

  it('exposes a shuffling placeholder for select-like controls while shuffle is enabled', () => {
    const { container } = render(ShuffleFieldSelectHarness, {
      props: { value: 'rad', shuffle: true },
    });

    expect(container.querySelector('.select-value.is-placeholder')?.textContent).toContain(
      'Shuffling',
    );
  });
});
