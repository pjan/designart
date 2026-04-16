import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Input from '../../src/lib/components/primitives/Input.svelte';
import InputSnippetHarness from './InputSnippetHarness.svelte';

describe('Input — structure', () => {
  it('renders an .input-shell wrapper', () => {
    const { container } = render(Input);
    expect(container.querySelector('.input-shell')).toBeTruthy();
  });

  it('renders an input with type="text" by default', () => {
    const { container } = render(Input);
    const input = container.querySelector('.input-element') as HTMLInputElement;
    expect(input.type).toBe('text');
  });

  it('renders the initial value', () => {
    const { container } = render(Input, { props: { value: 'alpha' } });
    const input = container.querySelector('.input-element') as HTMLInputElement;
    expect(input.value).toBe('alpha');
  });
});

describe('Input — callbacks', () => {
  it('fires oninput with the current value', async () => {
    const oninput = vi.fn();
    const { container } = render(Input, { props: { oninput } });
    const input = container.querySelector('.input-element') as HTMLInputElement;

    await fireEvent.input(input, { target: { value: 'search term' } });

    expect(oninput).toHaveBeenCalledWith('search term');
  });

  it('fires onchange with the current value', async () => {
    const onchange = vi.fn();
    const { container } = render(Input, { props: { onchange } });
    const input = container.querySelector('.input-element') as HTMLInputElement;

    await fireEvent.change(input, { target: { value: 'search term' } });

    expect(onchange).toHaveBeenCalledWith('search term');
  });
});

describe('Input — states and attributes', () => {
  it('adds .is-disabled when disabled=true', () => {
    const { container } = render(Input, { props: { disabled: true } });
    expect(container.querySelector('.input-shell.is-disabled')).toBeTruthy();
  });

  it('marks the input disabled when disabled=true', () => {
    const { container } = render(Input, { props: { disabled: true } });
    const input = container.querySelector('.input-element') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('adds .is-readonly when readonly=true', () => {
    const { container } = render(Input, { props: { readonly: true } });
    expect(container.querySelector('.input-shell.is-readonly')).toBeTruthy();
  });

  it('adds .is-invalid when invalid=true', () => {
    const { container } = render(Input, { props: { invalid: true } });
    expect(container.querySelector('.input-shell.is-invalid')).toBeTruthy();
  });

  it('forwards autocomplete and maxlength', () => {
    const { container } = render(Input, {
      props: { autocomplete: 'email', maxlength: 32 },
    });
    const input = container.querySelector('.input-element') as HTMLInputElement;

    expect(input.getAttribute('autocomplete')).toBe('email');
    expect(input.getAttribute('maxlength')).toBe('32');
  });

  it('shows a loading spinner and disables the input when loading=true', () => {
    const { container } = render(Input, { props: { loading: true } });
    expect(container.querySelector('.input-shell.is-loading')).toBeTruthy();
    expect(container.querySelector('.input-spinner')).toBeTruthy();
    expect((container.querySelector('.input-element') as HTMLInputElement).disabled).toBe(true);
  });

  it('forwards external aria-describedby', () => {
    const { container } = render(Input, {
      props: { 'aria-describedby': 'field-help' },
    });
    const input = container.querySelector('.input-element') as HTMLInputElement;
    expect(input.getAttribute('aria-describedby')).toBe('field-help');
  });
});

describe('Input — compound content', () => {
  it('renders prefixText and suffixText', () => {
    const { container } = render(Input, {
      props: { prefixText: 'https://', suffixText: '.com' },
    });

    expect(container.querySelector('.input-prefix')?.textContent).toBe('https://');
    expect(container.querySelector('.input-suffix')?.textContent).toBe('.com');
  });

  it('renders leading and trailing snippets', () => {
    const { container } = render(InputSnippetHarness);

    expect(container.querySelector('[data-testid="leading"]')).toBeTruthy();
    expect(container.querySelector('[data-testid="trailing"]')).toBeTruthy();
  });
});

describe('Input — clearable', () => {
  it('renders a clear button for eligible types when value is present', () => {
    const { container } = render(Input, {
      props: { type: 'search', value: 'noise', clearable: true },
    });

    expect(container.querySelector('.input-clear')).toBeTruthy();
  });

  it('clicking the clear button clears the value and fires onclear', async () => {
    const onclear = vi.fn();
    const oninput = vi.fn();
    const onchange = vi.fn();
    const { container } = render(Input, {
      props: { type: 'search', value: 'noise', clearable: true, onclear, oninput, onchange },
    });

    const clearButton = container.querySelector('.input-clear');
    expect(clearButton).toBeTruthy();
    await fireEvent.click(clearButton as HTMLElement);

    const input = container.querySelector('.input-element') as HTMLInputElement;
    expect(input.value).toBe('');
    expect(onclear).toHaveBeenCalledTimes(1);
    expect(oninput).toHaveBeenCalledWith('');
    expect(onchange).toHaveBeenCalledWith('');
  });

  it('supports the remaining text-like native types', () => {
    expect(
      (render(Input, { props: { type: 'email' } }).container.querySelector(
        '.input-element',
      ) as HTMLInputElement).type,
    ).toBe('email');
    expect(
      (render(Input, { props: { type: 'url' } }).container.querySelector(
        '.input-element',
      ) as HTMLInputElement).type,
    ).toBe('url');
    expect(
      (render(Input, { props: { type: 'tel' } }).container.querySelector(
        '.input-element',
      ) as HTMLInputElement).type,
    ).toBe('tel');
  });
});
