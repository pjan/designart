import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ControlGroup from '../../src/lib/components/primitives/ControlGroup.svelte';

describe('ControlGroup', () => {
  it('renders a .control-group container', () => {
    const { container } = render(ControlGroup, { props: { label: 'Test' } });
    expect(container.querySelector('.control-group')).toBeTruthy();
  });

  it('renders the label text', () => {
    const { container } = render(ControlGroup, { props: { label: 'Gray tint' } });
    const label = container.querySelector('.sidebar-label');
    expect(label).toBeTruthy();
    expect(label!.textContent).toBe('Gray tint');
  });

  it('label is a <span> not a <label> (no implicit form association)', () => {
    const { container } = render(ControlGroup, { props: { label: 'Test' } });
    expect(container.querySelector('span.sidebar-label')).toBeTruthy();
    expect(container.querySelector('label')).toBeFalsy();
  });
});
