export interface ComponentEntry {
  slug: string;
  label: string;
}

export const components: ComponentEntry[] = [
  { slug: 'button', label: 'Button' },
  { slug: 'range-slider', label: 'Range Slider' },
  { slug: 'dropdown-select', label: 'Dropdown Select' },
  { slug: 'toggle-button', label: 'Toggle Button' },
  { slug: 'collapsible-section', label: 'Collapsible Section' },
  { slug: 'number-input', label: 'Number Input' },
  { slug: 'color-selector', label: 'Color Selector' },
];
