export interface PropDef {
  name: string;
  type: string;
  default?: string;
  description: string;
  bindable?: boolean;
}

export interface ComponentEntry {
  slug: string;
  label: string;
  description: string;
  props: PropDef[];
}

export const components: ComponentEntry[] = [
  {
    slug: 'button',
    label: 'Button',
    description: 'Clickable action trigger with default and full-width variants.',
    props: [
      { name: 'variant', type: "'default' | 'full'", default: "'default'", description: 'full stretches the button to fill its container.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevents interaction and reduces opacity.' },
      { name: 'onclick', type: '(e: MouseEvent) => void', description: 'Fired on click.' },
      { name: 'children', type: 'Snippet', description: 'Button label content.' },
    ],
  },
  {
    slug: 'slider',
    label: 'Slider',
    description: 'Custom slider with filled track, range mode, marks, vertical orientation, and Shift+drag precision. Replaces RangeSlider.',
    props: [
      { name: 'value', type: 'number', default: '0', bindable: true, description: 'Current value (single-thumb mode).' },
      { name: 'min', type: 'number', default: '0', description: 'Minimum value.' },
      { name: 'max', type: 'number', default: '100', description: 'Maximum value.' },
      { name: 'step', type: 'number', default: '1', description: 'Step increment. Fractional steps set decimal display automatically.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Prevents all pointer and keyboard interaction.' },
      { name: 'variant', type: "'line' | 'track'", default: "'line'", description: 'line: thin 2px filled line. track: thick pill, supports gradient prop.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Vertical mode: top = max, bottom = min. Parent must set explicit height.' },
      { name: 'thumbSize', type: 'number', default: '18', description: 'Thumb diameter in px. Also sets the hit-area height for the line variant.' },
      { name: 'trackSize', type: 'number', default: '2 / 20', description: 'Visual track thickness in px. Defaults: 2 for line, 20 for track.' },
      { name: 'gradient', type: 'string', default: "''", description: 'CSS linear-gradient string applied as the track background (track variant). When provided, overrides the fill colouring.' },
      { name: 'origin', type: "'start' | 'center' | 'end'", default: "'start'", description: "Controls where the fill begins. 'start': from left/bottom toward thumb. 'center': outward from the 50% midpoint, ideal for ±-range offsets. 'end': from thumb toward right/top, useful for remaining-capacity style. Ignored in range mode." },
      { name: 'precision', type: 'boolean', default: 'false', description: 'Enables Shift+drag fine-grain mode (1/10th pointer sensitivity).' },
      { name: 'marks', type: 'Array<{value: number, label?: string}>', description: 'Tick marks rendered below the track. label is optional text under each dot.' },
      { name: 'range', type: 'boolean', default: 'false', description: 'Enables dual-thumb mode. Uses valueLow / valueHigh instead of value.' },
      { name: 'valueLow', type: 'number', default: '0', bindable: true, description: 'Low thumb value (range mode only).' },
      { name: 'valueHigh', type: 'number', default: '100', bindable: true, description: 'High thumb value (range mode only).' },
      { name: 'oninput', type: '(v: number) => void', description: 'Fires continuously while dragging or on every key press.' },
      { name: 'onchange', type: '(v: number) => void', description: 'Fires on pointer release or key commit.' },
      { name: 'oninputRange', type: '(low: number, high: number) => void', description: 'Continuous callback for range mode.' },
      { name: 'onchangeRange', type: '(low: number, high: number) => void', description: 'Commit callback for range mode.' },
    ],
  },
  {
    slug: 'dropdown-select',
    label: 'Dropdown Select',
    description: 'Styled native select with a default full-width variant and a compact borderless variant for inline use.',
    props: [
      { name: 'value', type: 'T extends string', bindable: true, description: 'Currently selected value. Must match one of the option values.' },
      { name: 'options', type: 'Array<{value: T, label: string}>', description: 'Array of selectable options.' },
      { name: 'variant', type: "'default' | 'compact'", default: "'default'", description: 'compact is borderless and sized to content — intended for inline use inside ToggleButton.' },
      { name: 'onchange', type: '(v: T) => void', description: 'Fires when the selected value changes.' },
    ],
  },
  {
    slug: 'toggle-button',
    label: 'Toggle Button',
    description: 'Button that expands horizontally when active to reveal an inline controls slot and an Off button.',
    props: [
      { name: 'active', type: 'boolean', default: 'false', bindable: true, description: 'Expanded/collapsed state.' },
      { name: 'label', type: 'string', default: "''", description: 'Button label text.' },
      { name: 'icon', type: 'string', default: "''", description: 'Raw SVG string rendered before the label.' },
      { name: 'children', type: 'Snippet', description: 'Controls revealed when active. Typically a compact DropdownSelect.' },
    ],
  },
  {
    slug: 'segmented-control',
    label: 'Segmented Control',
    description: 'Mutually exclusive options in a pill-shaped control with an animated sliding indicator. Use for 2–5 options that should all be visible simultaneously.',
    props: [
      { name: 'value', type: 'string', bindable: true, description: 'Value of the currently selected segment.' },
      { name: 'options', type: 'SegmentOption[]', description: 'Array of segments. Each item: { value: string, label?: string, icon?: string, disabled?: boolean }. At least one of label or icon is required per item.' },
      { name: 'onchange', type: '(v: string) => void', description: 'Fires when the selection changes.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the entire control.' },
      { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Stacks segments vertically and slides the indicator vertically.' },
      { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'sm: 24px. md: 28px. lg: 32px. Affects height, horizontal padding, and font size.' },
      { name: 'fullWidth', type: 'boolean', default: 'false', description: 'Each segment takes equal width, filling the container.' },
    ],
  },
  {
    slug: 'collapsible-section',
    label: 'Collapsible Section',
    description: 'Accordion-style section header that shows or hides its content on click.',
    props: [
      { name: 'title', type: 'string', description: 'Section header text.' },
      { name: 'collapsed', type: 'boolean', default: 'false', description: 'Initial collapsed state. Not reactive after mount — controls initial render only.' },
      { name: 'children', type: 'Snippet', description: 'Section content revealed when expanded.' },
    ],
  },
  {
    slug: 'number-input',
    label: 'Number Input',
    description: 'Numeric input with decrement/increment stepper buttons, arrow-key support, and scroll-wheel stepping when focused.',
    props: [
      { name: 'value', type: 'number', default: '0', bindable: true, description: 'Current numeric value.' },
      { name: 'min', type: 'number', default: '-Infinity', description: 'Lower bound. The − button stops at this value.' },
      { name: 'max', type: 'number', default: 'Infinity', description: 'Upper bound. The + button stops at this value.' },
      { name: 'step', type: 'number', default: '1', description: 'Increment per button click, arrow key, or scroll. Fractional values set decimal display automatically.' },
      { name: 'decimals', type: 'number | null', default: 'null', description: 'Override decimal display precision. null auto-detects from step.' },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables all input including keyboard and scroll-wheel.' },
      { name: 'oninput', type: '(v: number) => void', description: 'Fires on every valid keystroke or step.' },
      { name: 'onchange', type: '(v: number) => void', description: 'Fires on commit (blur, Enter, or button click).' },
    ],
  },
  {
    slug: 'color-selector',
    label: 'Color Selector',
    description: 'Swatch + hex text input row with optional overlay color picker and native screen eyedropper.',
    props: [
      { name: 'hex', type: 'string | null', bindable: true, description: 'The canonical hex color value (e.g. #3b82f6).' },
      { name: 'parse', type: '(s: string) => string | null', default: 'null', description: 'Resolves any CSS color string to hex. Pass parseColorToHex for full CSS support.' },
      { name: 'onchange', type: '(h: string) => void', description: 'Fires with the resolved hex on commit (blur or Enter).' },
      { name: 'readonly', type: 'boolean', default: 'false', description: 'Shows value as text. Clicking copies it to the clipboard.' },
      { name: 'placeholder', type: 'string', default: "''", description: 'Placeholder text shown when hex is empty.' },
      { name: 'invalid', type: 'boolean', default: 'false', description: 'Forces the invalid visual state (red border and text).' },
      { name: 'inline', type: 'boolean', default: 'false', description: 'Removes the border and background for use inside other bordered controls.' },
      { name: 'picker', type: 'boolean', default: 'false', description: 'Shows the sliders button that opens a full-format color picker popover.' },
      { name: 'eyedropper', type: 'boolean', default: 'false', description: 'Shows a crosshair button that invokes the native EyeDropper API. Renders disabled when the browser does not support it.' },
      { name: 'format', type: 'string', default: "'OKLCH'", description: "Default format for the picker popover. One of 'OKLCH', 'HEX', 'RGB', 'HSL', 'LCH', 'LAB'." },
      { name: 'coordinator', type: 'PickerCoordinator', description: 'Optional coordinator from createPickerCoordinator(). Ensures only one picker is open at a time when multiple ColorSelectors are on screen.' },
      { name: 'leading', type: 'Snippet', description: 'Custom content rendered before the swatch.' },
      { name: 'trailing', type: 'Snippet', description: 'Custom content rendered after the built-in buttons.' },
    ],
  },
];
