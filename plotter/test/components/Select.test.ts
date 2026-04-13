import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Select from '../../src/lib/components/primitives/Select.svelte';

const OPTIONS = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];

const OPTIONS_WITH_DISABLED = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];

const GROUPED_OPTIONS = [
  {
    label: 'Group 1',
    options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
    ],
  },
  {
    label: 'Group 2',
    options: [
      { value: 'c', label: 'Gamma' },
      { value: 'd', label: 'Delta' },
    ],
  },
];

// Clean up portaled menu after each test
afterEach(() => {
  document.querySelectorAll('.select-menu').forEach((el) => el.remove());
});

// ── Structure ──────────────────────────────────────────────────────────────

describe('Select — structure', () => {
  it('renders a .select-trigger button', () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    expect(container.querySelector('.select-trigger')).toBeTruthy();
  });

  it('does not render the menu by default', () => {
    render(Select, { props: { value: '', options: OPTIONS } });
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });

  it('trigger has aria-haspopup="listbox"', () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    expect(container.querySelector('.select-trigger')!.getAttribute('aria-haspopup')).toBe(
      'listbox',
    );
  });

  it('trigger has aria-expanded="false" when closed', () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    expect(container.querySelector('.select-trigger')!.getAttribute('aria-expanded')).toBe(
      'false',
    );
  });
});

// ── Value display ──────────────────────────────────────────────────────────

describe('Select — value display', () => {
  it('shows the label of the selected option', () => {
    const { container } = render(Select, { props: { value: 'b', options: OPTIONS } });
    expect(container.querySelector('.select-value')!.textContent).toBe('Beta');
  });

  it('shows the placeholder when no value is selected', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, placeholder: 'Pick one…' },
    });
    expect(container.querySelector('.select-value')!.textContent).toBe('Pick one…');
  });

  it('value span has .is-placeholder when no value', () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    expect(container.querySelector('.select-value.is-placeholder')).toBeTruthy();
  });

  it('shows leadingVisual in trigger for the selected option', () => {
    const opts = [{ value: 'a', label: 'Alpha', leadingVisual: '<svg></svg>' }];
    const { container } = render(Select, { props: { value: 'a', options: opts } });
    expect(container.querySelector('.select-visual')).toBeTruthy();
  });

  it('does not show .select-visual when selected option has no leadingVisual', () => {
    const { container } = render(Select, { props: { value: 'a', options: OPTIONS } });
    expect(container.querySelector('.select-visual')).toBeFalsy();
  });
});

// ── Open / close ───────────────────────────────────────────────────────────

describe('Select — open / close', () => {
  it('clicking the trigger opens the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-menu')).toBeTruthy();
  });

  it('trigger has aria-expanded="true" when open', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(container.querySelector('.select-trigger')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('clicking the trigger again closes the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    const trigger = container.querySelector('.select-trigger')!;
    await fireEvent.click(trigger);
    await fireEvent.click(trigger);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });

  it('clicking outside closes the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-menu')).toBeTruthy();
    await fireEvent.mouseDown(document.body);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });

  it('the open menu renders the correct number of options', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelectorAll('.select-option').length).toBe(3);
  });
});

// ── Selection ──────────────────────────────────────────────────────────────

describe('Select — selection', () => {
  it('clicking an option calls onchange with its value', async () => {
    const onchange = vi.fn();
    const { container } = render(Select, { props: { value: '', options: OPTIONS, onchange } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    await fireEvent.click(document.querySelectorAll('.select-option')[1]!);
    expect(onchange).toHaveBeenCalledWith('b');
  });

  it('clicking an option closes the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    await fireEvent.click(document.querySelectorAll('.select-option')[0]!);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });

  it('selected option has .is-selected class', async () => {
    const { container } = render(Select, { props: { value: 'b', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    const opts = document.querySelectorAll('.select-option');
    expect(opts[1]!.classList.contains('is-selected')).toBe(true);
    expect(opts[0]!.classList.contains('is-selected')).toBe(false);
  });
});

// ── Keyboard ───────────────────────────────────────────────────────────────

describe('Select — keyboard', () => {
  it('ArrowDown on trigger opens the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.keyDown(container.querySelector('.select-trigger')!, { key: 'ArrowDown' });
    expect(document.querySelector('.select-menu')).toBeTruthy();
  });

  it('Escape closes the menu', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    const trigger = container.querySelector('.select-trigger')!;
    await fireEvent.click(trigger);
    await fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });

  it('Enter selects the highlighted option', async () => {
    const onchange = vi.fn();
    const { container } = render(Select, { props: { value: '', options: OPTIONS, onchange } });
    const trigger = container.querySelector('.select-trigger')!;
    await fireEvent.keyDown(trigger, { key: 'ArrowDown' }); // open + highlight first
    await fireEvent.keyDown(trigger, { key: 'Enter' }); // select it
    expect(onchange).toHaveBeenCalledWith('a');
  });
});

// ── Disabled ───────────────────────────────────────────────────────────────

describe('Select — disabled', () => {
  it('has .is-disabled when disabled=true', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, disabled: true },
    });
    expect(container.querySelector('.select-trigger.is-disabled')).toBeTruthy();
  });

  it('trigger button is natively disabled', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, disabled: true },
    });
    expect((container.querySelector('.select-trigger') as HTMLButtonElement).disabled).toBe(true);
  });

  it('does not open when disabled', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, disabled: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });
});

// ── Per-option disabled ────────────────────────────────────────────────────

describe('Select — per-option disabled', () => {
  it('disabled option has .is-disabled class', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS_WITH_DISABLED },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    const opts = document.querySelectorAll('.select-option');
    expect(opts[1]!.classList.contains('is-disabled')).toBe(true);
  });

  it('clicking a disabled option does not call onchange', async () => {
    const onchange = vi.fn();
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS_WITH_DISABLED, onchange },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    await fireEvent.click(document.querySelectorAll('.select-option')[1]!);
    expect(onchange).not.toHaveBeenCalled();
  });
});

// ── Readonly ───────────────────────────────────────────────────────────────

describe('Select — readonly', () => {
  it('has .is-readonly when readonly=true', () => {
    const { container } = render(Select, {
      props: { value: 'a', options: OPTIONS, readonly: true },
    });
    expect(container.querySelector('.select-trigger.is-readonly')).toBeTruthy();
  });

  it('does not open when readonly', async () => {
    const { container } = render(Select, {
      props: { value: 'a', options: OPTIONS, readonly: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });
});

// ── Invalid ────────────────────────────────────────────────────────────────

describe('Select — invalid', () => {
  it('has .is-invalid when invalid=true', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, invalid: true },
    });
    expect(container.querySelector('.select-trigger.is-invalid')).toBeTruthy();
  });
});

// ── Loading ────────────────────────────────────────────────────────────────

describe('Select — loading', () => {
  it('has .is-loading when loading=true', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, loading: true },
    });
    expect(container.querySelector('.select-trigger.is-loading')).toBeTruthy();
  });

  it('renders .select-spinner when loading', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, loading: true },
    });
    expect(container.querySelector('.select-spinner')).toBeTruthy();
  });

  it('does not render .select-arrow when loading', () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, loading: true },
    });
    expect(container.querySelector('.select-arrow')).toBeFalsy();
  });

  it('does not open when loading', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, loading: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-menu')).toBeFalsy();
  });
});

// ── Groups ─────────────────────────────────────────────────────────────────

describe('Select — groups', () => {
  it('renders group headers when options are grouped', async () => {
    const { container } = render(Select, { props: { value: '', options: GROUPED_OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelectorAll('.select-group-header').length).toBe(2);
  });

  it('renders all grouped options', async () => {
    const { container } = render(Select, { props: { value: '', options: GROUPED_OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelectorAll('.select-option').length).toBe(4);
  });

  it('renders group header text', async () => {
    const { container } = render(Select, { props: { value: '', options: GROUPED_OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    const headers = document.querySelectorAll('.select-group-header');
    expect(headers[0]!.textContent).toBe('Group 1');
    expect(headers[1]!.textContent).toBe('Group 2');
  });
});

// ── Searchable ─────────────────────────────────────────────────────────────

describe('Select — searchable', () => {
  it('shows no search input when searchable=false (default)', async () => {
    const { container } = render(Select, { props: { value: '', options: OPTIONS } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-search-input')).toBeFalsy();
  });

  it('renders a search input when searchable=true', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, searchable: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-search-input')).toBeTruthy();
  });

  it('filters options based on search input', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, searchable: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    const input = document.querySelector('.select-search-input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'bet' } });
    expect(document.querySelectorAll('.select-option').length).toBe(1);
    expect(document.querySelector('.select-option')!.textContent).toContain('Beta');
  });

  it('shows empty state when no options match', async () => {
    const { container } = render(Select, {
      props: { value: '', options: OPTIONS, searchable: true },
    });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    const input = document.querySelector('.select-search-input') as HTMLInputElement;
    await fireEvent.input(input, { target: { value: 'zzz' } });
    expect(document.querySelector('.select-empty')).toBeTruthy();
    expect(document.querySelectorAll('.select-option').length).toBe(0);
  });
});

// ── LeadingVisual in options ───────────────────────────────────────────────

describe('Select — option content', () => {
  it('renders .select-option-visual when option has leadingVisual', async () => {
    const opts = [{ value: 'a', label: 'A', leadingVisual: '<svg></svg>' }];
    const { container } = render(Select, { props: { value: '', options: opts } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-option-visual')).toBeTruthy();
  });

  it('renders .select-option-desc when option has description', async () => {
    const opts = [{ value: 'a', label: 'A', description: 'A description' }];
    const { container } = render(Select, { props: { value: '', options: opts } });
    await fireEvent.click(container.querySelector('.select-trigger')!);
    expect(document.querySelector('.select-option-desc')!.textContent).toBe('A description');
  });
});
