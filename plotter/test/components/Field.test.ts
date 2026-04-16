import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import FieldInputHarness from './FieldInputHarness.svelte';
import FieldCompositeHarness from './FieldCompositeHarness.svelte';

describe('Field — structure', () => {
  it('renders a .field-root wrapper', () => {
    const { container } = render(FieldInputHarness);
    expect(container.querySelector('.field-root')).toBeTruthy();
  });

  it('renders the label text', () => {
    const { container } = render(FieldInputHarness, { props: { label: 'Email address' } });
    expect(container.querySelector('.field-label')?.textContent).toContain('Email address');
  });
});

describe('Field — label association', () => {
  it('uses a label element by default and associates it with the control id', () => {
    const { container } = render(FieldInputHarness, { props: { label: 'Email' } });
    const label = container.querySelector('label.field-label');
    const input = container.querySelector('[data-testid="field-input"]') as HTMLInputElement;

    expect(label).toBeTruthy();
    expect(label?.getAttribute('for')).toBe(input.id);
  });

  it('honors a provided controlId', () => {
    const { container } = render(FieldInputHarness, {
      props: { label: 'Email', controlId: 'billing-email' },
    });
    const label = container.querySelector('label.field-label');
    const input = container.querySelector('[data-testid="field-input"]') as HTMLInputElement;

    expect(input.id).toBe('billing-email');
    expect(label?.getAttribute('for')).toBe('billing-email');
  });
});

describe('Field — description and error', () => {
  it('renders description and error together and wires both into aria-describedby', () => {
    const { container } = render(FieldInputHarness, {
      props: {
        label: 'Email',
        description: 'Used for receipts',
        error: 'Please enter a valid email address',
      },
    });

    const description = container.querySelector('.field-description');
    const error = container.querySelector('.field-error');
    const input = container.querySelector('[data-testid="field-input"]') as HTMLInputElement;
    const describedBy = input.getAttribute('aria-describedby') ?? '';

    expect(description?.textContent).toBe('Used for receipts');
    expect(error?.textContent).toBe('Please enter a valid email address');
    expect(describedBy).toContain(description?.id ?? '');
    expect(describedBy).toContain(error?.id ?? '');
  });

  it('marks the control invalid when error is present', () => {
    const { container } = render(FieldInputHarness, {
      props: { label: 'Email', error: 'Invalid address' },
    });
    const input = container.querySelector('[data-testid="field-input"]') as HTMLInputElement;
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});

describe('Field — required and optional', () => {
  it('shows a required indicator and forwards required to the control', () => {
    const { container } = render(FieldInputHarness, {
      props: { label: 'Email', required: true },
    });
    const requiredIndicator = container.querySelector('.field-required');
    const input = container.querySelector('[data-testid="field-input"]') as HTMLInputElement;

    expect(requiredIndicator?.textContent).toBe('*');
    expect(input.required).toBe(true);
  });

  it('shows optional text when not required and optionalText is provided', () => {
    const { container } = render(FieldInputHarness, {
      props: { label: 'Company', optionalText: 'Optional' },
    });
    expect(container.querySelector('.field-optional')?.textContent).toBe('Optional');
  });
});

describe('Field — label presentation modes', () => {
  it('supports a visually hidden label', () => {
    const { container } = render(FieldInputHarness, {
      props: { label: 'Search', labelVisuallyHidden: true },
    });
    expect(container.querySelector('.field-label.is-visually-hidden')).toBeTruthy();
  });

  it('supports labelAs="span" for composite controls', () => {
    const { container } = render(FieldCompositeHarness, {
      props: { label: 'Opacity', labelAs: 'span' },
    });
    const label = container.querySelector('span.field-label');
    const control = container.querySelector('[data-testid="field-composite"]');

    expect(label).toBeTruthy();
    expect(control?.getAttribute('aria-labelledby')).toBe(label?.id);
  });

  it('supports labelAs="legend" with a fieldset wrapper', () => {
    const { container } = render(FieldCompositeHarness, {
      props: { label: 'Blend mode', labelAs: 'legend' },
    });
    const fieldset = container.querySelector('fieldset.field-root');
    const legend = container.querySelector('legend.sr-only');
    const visibleLabel = container.querySelector('.field-label');
    const control = container.querySelector('[data-testid="field-composite"]');

    expect(fieldset).toBeTruthy();
    expect(legend?.textContent).toContain('Blend mode');
    expect(visibleLabel?.textContent).toContain('Blend mode');
    expect(control?.getAttribute('aria-labelledby')).toBe(legend?.id);
  });
});

describe('Field — header toggle', () => {
  it('renders a right-aligned header toggle when provided', () => {
    const onChange = vi.fn();
    const { container, getByRole } = render(FieldInputHarness, {
      props: {
        label: 'Palette',
        headerToggle: {
          checked: true,
          onChange,
          ariaLabel: 'Shuffle palette',
        },
      },
    });

    expect(container.querySelector('.field-header-accessories')).toBeTruthy();
    expect(getByRole('switch', { name: 'Shuffle palette' })).toBeTruthy();
  });
});

describe('Field — header value', () => {
  it('renders a right-aligned header value when provided', () => {
    const { container } = render(FieldInputHarness, {
      props: {
        label: 'Canvas width',
        headerValue: {
          value: 1500,
          suffix: ' px',
        },
      },
    });

    expect(container.querySelector('.field-header-accessories')).toBeTruthy();
    expect(container.querySelector('.field-header-value')?.textContent).toBe('1500 px');
  });

  it('formats numeric values with decimals', () => {
    const { container } = render(FieldCompositeHarness, {
      props: {
        label: 'Opacity',
        labelAs: 'span',
        headerValue: {
          value: 0.7234,
          decimals: 2,
        },
      },
    });

    expect(container.querySelector('.field-header-value')?.textContent).toBe('0.72');
  });

  it('lets a custom formatter override decimals and affixes', () => {
    const { container } = render(FieldCompositeHarness, {
      props: {
        label: 'Exposure',
        labelAs: 'span',
        headerValue: {
          value: 1.25,
          decimals: 3,
          prefix: '~',
          suffix: ' EV',
          format: (value) => `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)} EV`,
        },
      },
    });

    expect(container.querySelector('.field-header-value')?.textContent).toBe('+1.3 EV');
  });

  it('does not render a header value for empty values', () => {
    const { container } = render(FieldInputHarness, {
      props: {
        label: 'Canvas width',
        headerValue: {
          value: '',
          suffix: ' px',
        },
      },
    });

    expect(container.querySelector('.field-header-value')).toBeNull();
  });

  it('renders inside legend mode too', () => {
    const { container } = render(FieldCompositeHarness, {
      props: {
        label: 'Blend mode',
        labelAs: 'legend',
        headerValue: {
          value: 3,
          suffix: ' layers',
        },
      },
    });

    expect(container.querySelector('.field-header-value')?.textContent).toBe('3 layers');
  });

  it('warns and prefers headerToggle when both headerToggle and headerValue are provided', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { container, getByRole } = render(FieldInputHarness, {
      props: {
        label: 'Palette',
        headerToggle: {
          checked: true,
          ariaLabel: 'Shuffle palette',
        },
        headerValue: {
          value: 'Luxe',
        },
      },
    });

    expect(getByRole('switch', { name: 'Shuffle palette' })).toBeTruthy();
    expect(container.querySelector('.field-header-value')).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      '[Field] headerToggle and headerValue are mutually exclusive; rendering headerToggle and ignoring headerValue.',
    );

    warn.mockRestore();
  });
});

describe('Field — state payload', () => {
  it('passes disabled and readonly state to the child control api', () => {
    const { container } = render(FieldCompositeHarness, {
      props: { disabled: true, readonly: true, invalid: true, required: true },
    });
    const control = container.querySelector('[data-testid="field-composite"]');

    expect(control?.getAttribute('data-disabled')).toBe('true');
    expect(control?.getAttribute('data-readonly')).toBe('true');
    expect(control?.getAttribute('data-invalid')).toBe('true');
    expect(control?.getAttribute('data-required')).toBe('true');
  });
});
