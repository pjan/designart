import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import FieldGroupHarness from './FieldGroupHarness.svelte';
import FieldGroupFieldHarness from './FieldGroupFieldHarness.svelte';

describe('FieldGroup — structure', () => {
  it('renders a fieldset wrapper', () => {
    const { container } = render(FieldGroupHarness);
    expect(container.querySelector('fieldset.field-group-root')).toBeTruthy();
  });

  it('renders the visible header label text', () => {
    const { container } = render(FieldGroupHarness, { props: { label: 'Shipping address' } });
    expect(container.querySelector('.field-group-label')?.textContent).toContain(
      'Shipping address',
    );
  });

  it('renders child content inside the fields container', () => {
    const { container } = render(FieldGroupHarness);
    expect(container.querySelector('.field-group-fields [data-testid="field-group-child"]'))
      .toBeTruthy();
    expect(container.querySelector('.field-group-fields [data-testid="field-group-child-2"]'))
      .toBeTruthy();
  });
});

describe('FieldGroup — semantics and meta', () => {
  it('renders a legend for assistive technologies', () => {
    const { container } = render(FieldGroupHarness, { props: { label: 'Dimensions' } });
    const legend = container.querySelector('legend');
    expect(legend?.textContent).toContain('Dimensions');
  });

  it('renders description and error together and wires both into aria-describedby', () => {
    const { container } = render(FieldGroupHarness, {
      props: {
        description: 'Provide both values in millimeters.',
        error: 'Width and height are required.',
      },
    });

    const fieldset = container.querySelector('fieldset.field-group-root');
    const description = container.querySelector('.field-group-description');
    const error = container.querySelector('.field-group-error');
    const describedBy = fieldset?.getAttribute('aria-describedby') ?? '';

    expect(description?.textContent).toBe('Provide both values in millimeters.');
    expect(error?.textContent).toBe('Width and height are required.');
    expect(describedBy).toContain(description?.id ?? '');
    expect(describedBy).toContain(error?.id ?? '');
  });

  it('marks the group invalid when error is present', () => {
    const { container } = render(FieldGroupHarness, {
      props: { error: 'Invalid group value' },
    });
    expect(container.querySelector('.field-group-root.is-invalid')).toBeTruthy();
  });
});

describe('FieldGroup — states and variants', () => {
  it('shows a required indicator', () => {
    const { container } = render(FieldGroupHarness, { props: { required: true } });
    expect(container.querySelector('.field-group-required')?.textContent).toBe('*');
  });

  it('shows optional text when not required', () => {
    const { container } = render(FieldGroupHarness, {
      props: { optionalText: 'Optional' },
    });
    expect(container.querySelector('.field-group-optional')?.textContent).toBe('Optional');
  });

  it('supports a visually hidden legend with no visible header row', () => {
    const { container } = render(FieldGroupHarness, {
      props: { label: 'Filters', labelVisuallyHidden: true },
    });
    expect(container.querySelector('.field-group-header')).toBeFalsy();
    expect(container.querySelector('legend.sr-only')?.textContent).toContain('Filters');
  });

  it('applies the disabled attribute to the fieldset', () => {
    const { container } = render(FieldGroupHarness, { props: { disabled: true } });
    const fieldset = container.querySelector('fieldset.field-group-root') as HTMLFieldSetElement;
    expect(fieldset.disabled).toBe(true);
  });

  it('propagates disabled state to child fields', () => {
    const { container } = render(FieldGroupFieldHarness, {
      props: { groupDisabled: true },
    });

    const childField = container.querySelector('.field-root.is-disabled');
    const input = container.querySelector('[data-testid="group-field-input"]') as HTMLInputElement;

    expect(childField).toBeTruthy();
    expect(input.disabled).toBe(true);
  });

  it('supports the section variant', () => {
    const { container } = render(FieldGroupHarness, { props: { variant: 'section' } });
    expect(container.querySelector('.field-group-root.is-section')).toBeTruthy();
  });

  it('places the section border surface below the header', () => {
    const { container } = render(FieldGroupHarness, {
      props: { variant: 'section', label: 'Dimensions' },
    });

    const header = container.querySelector('.field-group-header');
    const surface = container.querySelector('.field-group-surface');

    expect(header?.compareDocumentPosition(surface as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('applies the background only for the section variant', () => {
    const section = render(FieldGroupHarness, {
      props: { variant: 'section', background: 'rgb(1, 2, 3)' },
    });
    const plain = render(FieldGroupHarness, {
      props: { variant: 'plain', background: 'rgb(1, 2, 3)' },
    });

    const sectionFieldset = section.container.querySelector(
      'fieldset.field-group-root',
    ) as HTMLElement;
    const plainFieldset = plain.container.querySelector(
      'fieldset.field-group-root',
    ) as HTMLElement;

    expect(sectionFieldset.classList.contains('has-background')).toBe(true);
    expect(sectionFieldset.getAttribute('style')).toContain('--field-group-background: rgb(1, 2, 3);');
    expect(plainFieldset.classList.contains('has-background')).toBe(false);
    expect(plainFieldset.getAttribute('style')).toBeNull();
  });

  it('renders a header toggle when provided', () => {
    const onChange = vi.fn();
    const { container, getByRole } = render(FieldGroupHarness, {
      props: {
        headerToggle: {
          checked: true,
          onChange,
          ariaLabel: 'Shuffle dimensions',
        },
      },
    });

    expect(container.querySelector('.field-group-header-accessories')).toBeTruthy();
    expect(getByRole('switch', { name: 'Shuffle dimensions' })).toBeTruthy();
  });
});
