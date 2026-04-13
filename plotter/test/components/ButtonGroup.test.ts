import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ButtonGroup from '../../src/lib/components/primitives/ButtonGroup.svelte';

describe('ButtonGroup — structure', () => {
  it('renders a .button-group container', () => {
    const { container } = render(ButtonGroup);
    expect(container.querySelector('.button-group')).toBeTruthy();
  });

  it('has .is-connected by default', () => {
    const { container } = render(ButtonGroup);
    expect(container.querySelector('.button-group.is-connected')).toBeTruthy();
  });

  it('has .is-spaced when variant="spaced"', () => {
    const { container } = render(ButtonGroup, { props: { variant: 'spaced' } });
    expect(container.querySelector('.button-group.is-spaced')).toBeTruthy();
    expect(container.querySelector('.button-group.is-connected')).toBeFalsy();
  });

  it('has .is-horizontal by default', () => {
    const { container } = render(ButtonGroup);
    expect(container.querySelector('.button-group.is-horizontal')).toBeTruthy();
  });

  it('has .is-vertical when orientation="vertical"', () => {
    const { container } = render(ButtonGroup, { props: { orientation: 'vertical' } });
    expect(container.querySelector('.button-group.is-vertical')).toBeTruthy();
    expect(container.querySelector('.button-group.is-horizontal')).toBeFalsy();
  });
});

describe('ButtonGroup — fullWidth', () => {
  it('does not have .is-fullwidth by default', () => {
    const { container } = render(ButtonGroup);
    expect(container.querySelector('.button-group.is-fullwidth')).toBeFalsy();
  });

  it('has .is-fullwidth when fullWidth=true', () => {
    const { container } = render(ButtonGroup, { props: { fullWidth: true } });
    expect(container.querySelector('.button-group.is-fullwidth')).toBeTruthy();
  });
});

describe('ButtonGroup — gap (spaced mode)', () => {
  it('sets --bg-gap CSS custom property from gap prop', () => {
    const { container } = render(ButtonGroup, {
      props: { variant: 'spaced', gap: 8 },
    });
    const el = container.querySelector('.button-group') as HTMLElement;
    expect(el.style.getPropertyValue('--bg-gap')).toBe('8px');
  });

  it('defaults --bg-gap to 6px', () => {
    const { container } = render(ButtonGroup, { props: { variant: 'spaced' } });
    const el = container.querySelector('.button-group') as HTMLElement;
    expect(el.style.getPropertyValue('--bg-gap')).toBe('6px');
  });
});

describe('ButtonGroup — disabled', () => {
  it('does not have inert attribute by default', () => {
    const { container } = render(ButtonGroup);
    expect(container.querySelector('.button-group')!.hasAttribute('inert')).toBe(false);
  });

  it('has inert attribute when disabled=true', async () => {
    const { container } = render(ButtonGroup, { props: { disabled: true } });
    // $effect runs after mount — wait a tick
    await new Promise((r) => setTimeout(r, 0));
    expect(container.querySelector('.button-group')!.hasAttribute('inert')).toBe(true);
  });

  it('has .is-disabled class when disabled=true', () => {
    const { container } = render(ButtonGroup, { props: { disabled: true } });
    expect(container.querySelector('.button-group.is-disabled')).toBeTruthy();
  });
});
