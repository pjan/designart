import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ControlGroup from '../../src/lib/components/primitives/ControlGroup.svelte';

describe('ControlGroup', () => {
  it('renders the label text', () => {
    const { container } = render(ControlGroup, { props: { label: 'Step length' } });
    expect(container.querySelector('.group-label')?.textContent).toBe('Step length');
  });

  it('renders the control-group wrapper', () => {
    const { container } = render(ControlGroup, { props: { label: 'Test' } });
    expect(container.querySelector('.control-group')).toBeTruthy();
  });
});
