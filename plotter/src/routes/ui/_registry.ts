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
    slug: 'shuffle-field',
    label: 'Shuffle Field',
    description:
      'Generic wrapper for selection-style controls with a standardized shuffle toggle in the label row. Supports conceal and show-current display behaviors, so the same pattern can drive ChipGroup, Select, SegmentedControl, or Slider-based controls.',
    props: [
      { name: 'label', type: 'string', default: "''", description: 'Visible field label.' },
      {
        name: 'description',
        type: 'string',
        default: "''",
        description: 'Helper text shown under the label.',
      },
      {
        name: 'error',
        type: 'string',
        default: "''",
        description: 'Validation text shown below the wrapped control.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Marks the wrapped field invalid.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description:
          'Disables both the wrapped control and the header toggle while keeping the toggle visible.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Passes readonly state through the child control API.',
      },
      {
        name: 'labelAs',
        type: "'span' | 'legend'",
        default: "'legend'",
        description:
          'How the wrapper label should be rendered. Use span for single composite controls like Select and legend for grouped controls like ChipGroup.',
      },
      {
        name: 'value',
        type: 'string | number',
        default: "''",
        description:
          'Current rendered value. This still exists even when conceal mode hides the visible selection.',
      },
      {
        name: 'shuffle',
        type: 'boolean',
        default: 'true',
        description: 'Controls whether the wrapper is in shuffle/auto mode.',
      },
      {
        name: 'selectionBehavior',
        type: "'conceal' | 'show-current'",
        default: "'conceal'",
        description:
          'conceal hides the visible selection while shuffle is on and exposes a placeholder. show-current keeps the rendered value visible while still turning shuffle off on manual changes.',
      },
      {
        name: 'shufflingPlaceholder',
        type: 'string',
        default: "'Shuffling'",
        description: 'Placeholder exposed to child controls while shuffle is on in conceal mode.',
      },
      {
        name: 'onValueChange',
        type: '(value: string | number) => void',
        description:
          'Called when the user commits a manual selection. If shuffle is currently on, the component first requests onShuffleChange(false).',
      },
      {
        name: 'onShuffleChange',
        type: '(shuffle: boolean) => void',
        description: 'Called when the header toggle changes state.',
      },
      {
        name: 'toggleAriaLabel',
        type: 'string',
        default: "'Shuffle field'",
        description: 'Accessible name for the header toggle.',
      },
      {
        name: 'toggleIcon',
        type: 'Snippet',
        description: 'Optional decorative icon rendered left of the xs toggle.',
      },
      {
        name: 'children',
        type: 'Snippet<[ShuffleFieldApi]>',
        description:
          'Child snippet that receives { id, labelId, descriptionId, errorId, describedBy, invalid, disabled, readonly, value, displayValue, shuffle, placeholder, commitManual } so any selection-style control can integrate with the wrapper.',
      },
    ],
  },
  {
    slug: 'field-group',
    label: 'Field Group',
    description:
      'Semantic fieldset wrapper for multiple related Field children. Supports shared label, description, error, required or optional messaging, and an optional section variant with configurable background fill.',
    props: [
      {
        name: 'label',
        type: 'string',
        default: "''",
        description:
          'Accessible group label. Rendered visually unless labelVisuallyHidden is true.',
      },
      {
        name: 'description',
        type: 'string',
        default: "''",
        description:
          'Shared helper text rendered below the group label. Included in aria-describedby on the fieldset.',
      },
      {
        name: 'error',
        type: 'string',
        default: "''",
        description:
          'Shared group-level validation text rendered below the grouped fields. Also included in aria-describedby.',
      },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description:
          'Shows the required marker in the visible group heading and appends "required" to the hidden legend text.',
      },
      {
        name: 'optionalText',
        type: 'string',
        default: "''",
        description:
          'Optional companion text shown beside the visible group label when the group is not required.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description:
          'Marks the group invalid even when no error string is present. error also implies invalid.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description:
          'Applies the native disabled attribute to the fieldset and softens the group chrome.',
      },
      {
        name: 'variant',
        type: "'plain' | 'section'",
        default: "'plain'",
        description:
          'plain: semantic grouping with no outer chrome. section: adds padding, radius, and border so the group reads as a subform section.',
      },
      {
        name: 'background',
        type: 'string',
        default: "''",
        description:
          'Optional CSS color value used as the section fill. Only applies when variant="section".',
      },
      {
        name: 'labelVisuallyHidden',
        type: 'boolean',
        default: 'false',
        description: 'Keeps the legend accessible while omitting the visible group heading.',
      },
      {
        name: 'headerToggle',
        type: 'HeaderToggleConfig',
        description:
          'Optional right-aligned label-row accessory using the standardized xs toggle pattern. Supports checked, onChange, ariaLabel, disabled, and an optional decorative icon snippet.',
      },
      { name: 'children', type: 'Snippet', description: 'Usually a stack of Field children.' },
    ],
  },
  {
    slug: 'field',
    label: 'Field',
    description:
      'Semantic wrapper for one logical control. Handles label, description, error, required or optional messaging, and the ARIA wiring needed to connect those pieces to both native and composite controls.',
    props: [
      {
        name: 'label',
        type: 'string',
        default: "''",
        description:
          'Visible field label text. When omitted, the field can still provide description and error messaging, but most controls should have a label.',
      },
      {
        name: 'description',
        type: 'string',
        default: "''",
        description:
          'Supporting helper text rendered below the label. Included in aria-describedby.',
      },
      {
        name: 'error',
        type: 'string',
        default: "''",
        description:
          'Validation or error text rendered below the control. Also included in aria-describedby.',
      },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description: 'Shows the required marker and exposes required in the child control API.',
      },
      {
        name: 'optionalText',
        type: 'string',
        default: "''",
        description:
          'Optional companion text rendered beside the label when the field is not required.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description:
          'Marks the field invalid even when no error string is present. error also implies invalid automatically.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description:
          'Passes disabled state through the child control API so the wrapped control can block interaction.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Passes readonly state through the child control API.',
      },
      {
        name: 'labelAs',
        type: "'label' | 'span' | 'legend'",
        default: "'label'",
        description:
          'How the label element should be rendered. Use label for native-ish single controls, span for composite controls, and legend when the field should render a fieldset wrapper.',
      },
      {
        name: 'labelVisuallyHidden',
        type: 'boolean',
        default: 'false',
        description: 'Keeps the label accessible while visually hiding it.',
      },
      {
        name: 'controlId',
        type: 'string',
        default: "''",
        description: 'Optional override for the generated control id.',
      },
      {
        name: 'headerToggle',
        type: 'HeaderToggleConfig',
        description:
          'Optional right-aligned label-row accessory using the standardized xs toggle pattern. Supports checked, onChange, ariaLabel, disabled, and an optional decorative icon snippet.',
      },
      {
        name: 'headerValue',
        type: 'HeaderValueConfig',
        description:
          'Optional right-aligned label-row value display. Supports value plus optional decimals, prefix, suffix, or a custom format function. Mutually exclusive with headerToggle.',
      },
      {
        name: 'children',
        type: 'Snippet<[FieldControlApi]>',
        description:
          'Child snippet that receives the generated ids and field states: { id, labelId, descriptionId, errorId, describedBy, invalid, required, disabled, readonly }.',
      },
    ],
  },
  {
    slug: 'button-group',
    label: 'Button Group',
    description:
      'Layout container for related action controls. Connected mode collapses shared borders into a flush strip; spaced mode adds a gap. Works with any child element — Buttons, Selects, icon buttons, or arbitrary HTML.',
    props: [
      {
        name: 'variant',
        type: "'connected' | 'spaced'",
        default: "'connected'",
        description:
          'connected: flush borders, shared inner edges. spaced: gap between discrete children.',
      },
      {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        default: "'horizontal'",
        description: 'Vertical stacks children and applies radius to the top and bottom ends.',
      },
      {
        name: 'fullWidth',
        type: 'boolean',
        default: 'false',
        description: 'Group fills available width; each child shares it equally via flex: 1.',
      },
      {
        name: 'gap',
        type: 'number',
        default: '6',
        description: 'Gap in px between children. Only applies when variant="spaced".',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description:
          'Applies the HTML inert attribute to block all children simultaneously — no pointer events, no focus, removed from the accessibility tree.',
      },
      {
        name: 'children',
        type: 'Snippet',
        description:
          'Any child elements. Typically Button, but Select, icon buttons, and other controls all work.',
      },
    ],
  },
  {
    slug: 'button',
    label: 'Button',
    description:
      'Clickable action trigger with default and full-width variants. Supports decorative SVG icons before or after the label, plus icon-only buttons.',
    props: [
      {
        name: 'variant',
        type: "'default' | 'full'",
        default: "'default'",
        description: 'full stretches the button to fill its container.',
      },
      {
        name: 'icon',
        type: 'Snippet',
        description:
          'Optional SVG/icon snippet rendered inside the button. Icons inherit currentColor and are treated as decorative.',
      },
      {
        name: 'iconPosition',
        type: "'before' | 'after'",
        default: "'before'",
        description: 'Controls whether the icon renders before or after the label.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Prevents interaction and reduces opacity.',
      },
      { name: 'onclick', type: '(e: MouseEvent) => void', description: 'Fired on click.' },
      {
        name: 'children',
        type: 'Snippet',
        description:
          'Button label content. Omit only for icon-only buttons, and provide aria-label or another accessible name.',
      },
    ],
  },
  {
    slug: 'input',
    label: 'Input',
    description:
      'Compound single-line input primitive for generic text entry. Supports text-like types, prefix/suffix text, leading/trailing snippets, clear button, and loading state.',
    props: [
      {
        name: 'value',
        type: 'string',
        default: "''",
        bindable: true,
        description: 'Current input value.',
      },
      {
        name: 'type',
        type: "'text' | 'search' | 'email' | 'url' | 'tel'",
        default: "'text'",
        description: 'Native text-like input type.',
      },
      {
        name: 'placeholder',
        type: 'string',
        default: "''",
        description: 'Placeholder text shown when the value is empty.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables the input and all built-in actions.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows the value but prevents editing.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Applies the invalid/error visual state and sets aria-invalid.',
      },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description: 'Sets required and aria-required on the native input.',
      },
      {
        name: 'loading',
        type: 'boolean',
        default: 'false',
        description: 'Blocks interaction and shows a spinner in the trailing action area.',
      },
      {
        name: 'clearable',
        type: 'boolean',
        default: 'false',
        description:
          'Adds a clear button for text-like types when the field currently has a value.',
      },
      { name: 'name', type: 'string', default: "''", description: 'Native form field name.' },
      {
        name: 'autocomplete',
        type: 'string',
        description: 'Native autocomplete hint, e.g. email, organization, username.',
      },
      {
        name: 'inputmode',
        type: 'string',
        description: 'Native inputmode hint for mobile keyboards.',
      },
      { name: 'maxlength', type: 'number', description: 'Native maximum character count.' },
      { name: 'minlength', type: 'number', description: 'Native minimum character count.' },
      { name: 'pattern', type: 'string', description: 'Native regex pattern for validation.' },
      {
        name: 'prefixText',
        type: 'string',
        default: "''",
        description: 'Muted inline text rendered before the editable value region.',
      },
      {
        name: 'suffixText',
        type: 'string',
        default: "''",
        description: 'Muted inline text rendered after the editable value region.',
      },
      {
        name: 'leading',
        type: 'Snippet',
        description:
          'Custom content rendered at the leading edge inside the shell. Ideal for icons.',
      },
      {
        name: 'trailing',
        type: 'Snippet',
        description:
          'Custom content rendered after built-in actions at the trailing edge inside the shell.',
      },
      { name: 'oninput', type: '(v: string) => void', description: 'Fires on every input event.' },
      {
        name: 'onchange',
        type: '(v: string) => void',
        description:
          'Fires on the native change event and when the built-in clear action commits an empty value.',
      },
      {
        name: 'onclear',
        type: '() => void',
        description: 'Fires when the built-in clear button is clicked.',
      },
    ],
  },
  {
    slug: 'slider',
    label: 'Slider',
    description:
      'Custom slider with filled track, range mode, marks, vertical orientation, and Shift+drag precision.',
    props: [
      {
        name: 'value',
        type: 'number',
        default: '0',
        bindable: true,
        description: 'Current value (single-thumb mode).',
      },
      { name: 'min', type: 'number', default: '0', description: 'Minimum value.' },
      { name: 'max', type: 'number', default: '100', description: 'Maximum value.' },
      {
        name: 'step',
        type: 'number',
        default: '1',
        description: 'Step increment. Fractional steps set decimal display automatically.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Prevents all pointer and keyboard interaction.',
      },
      {
        name: 'variant',
        type: "'line' | 'track'",
        default: "'line'",
        description: 'line: thin 2px filled line. track: thick pill, supports gradient prop.',
      },
      {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        default: "'horizontal'",
        description: 'Vertical mode: top = max, bottom = min. Parent must set explicit height.',
      },
      {
        name: 'thumbSize',
        type: 'number',
        default: '18',
        description: 'Thumb diameter in px. Also sets the hit-area height for the line variant.',
      },
      {
        name: 'trackSize',
        type: 'number',
        default: '2 / 20',
        description: 'Visual track thickness in px. Defaults: 2 for line, 20 for track.',
      },
      {
        name: 'gradient',
        type: 'string',
        default: "''",
        description:
          'CSS linear-gradient string applied as the track background (track variant). When provided, overrides the fill colouring.',
      },
      {
        name: 'origin',
        type: "'start' | 'center' | 'end'",
        default: "'start'",
        description:
          "Controls where the fill begins. 'start': from left/bottom toward thumb. 'center': outward from the 50% midpoint, ideal for ±-range offsets. 'end': from thumb toward right/top, useful for remaining-capacity style. Ignored in range mode.",
      },
      {
        name: 'precision',
        type: 'boolean',
        default: 'false',
        description: 'Enables Shift+drag fine-grain mode (1/10th pointer sensitivity).',
      },
      {
        name: 'numericInput',
        type: 'boolean',
        default: 'false',
        description:
          'Single horizontal sliders only: shows a toggle for exact number entry. Press Enter to commit typed values; double-click the thumb to reset to the initial value.',
      },
      {
        name: 'marks',
        type: 'Array<{value: number, label?: string}>',
        description: 'Tick marks rendered below the track. label is optional text under each dot.',
      },
      {
        name: 'range',
        type: 'boolean',
        default: 'false',
        description: 'Enables dual-thumb mode. Uses valueLow / valueHigh instead of value.',
      },
      {
        name: 'valueLow',
        type: 'number',
        default: '0',
        bindable: true,
        description: 'Low thumb value (range mode only).',
      },
      {
        name: 'valueHigh',
        type: 'number',
        default: '100',
        bindable: true,
        description: 'High thumb value (range mode only).',
      },
      {
        name: 'oninput',
        type: '(v: number) => void',
        description: 'Fires continuously while dragging or on every key press.',
      },
      {
        name: 'onchange',
        type: '(v: number) => void',
        description: 'Fires on pointer release or key commit.',
      },
      {
        name: 'oninputRange',
        type: '(low: number, high: number) => void',
        description: 'Continuous callback for range mode.',
      },
      {
        name: 'onchangeRange',
        type: '(low: number, high: number) => void',
        description: 'Commit callback for range mode.',
      },
    ],
  },
  {
    slug: 'select',
    label: 'Select',
    description:
      'Full-featured custom dropdown with rich option content (leadingVisual, description), option groups, search/filter, and all standard control states.',
    props: [
      {
        name: 'value',
        type: 'T extends string',
        bindable: true,
        description: 'Currently selected value.',
      },
      {
        name: 'options',
        type: 'SelectItem<T>[]',
        description:
          'Flat or grouped options. Each item is either a SelectOption or a SelectGroup. See the SelectOption fields below.',
      },
      {
        name: 'SelectOption.value',
        type: 'T',
        description: 'Unique string identifier for the option.',
      },
      {
        name: 'SelectOption.label',
        type: 'string',
        description: 'Display text shown in the trigger and option row.',
      },
      {
        name: 'SelectOption.description',
        type: 'string',
        description: 'Optional subtitle rendered below the label in the option row.',
      },
      {
        name: 'SelectOption.leadingVisual',
        type: 'string',
        description:
          'SVG string rendered left of the label — in both the trigger (when selected) and each option row. Use for icons, pattern previews, or colour indicators.',
      },
      {
        name: 'SelectOption.trailingVisual',
        type: 'string',
        description:
          'SVG string rendered right-aligned after the label. Ideal for palette swatches or supplementary visuals that should not clutter the trigger.',
      },
      {
        name: 'SelectOption.disabled',
        type: 'boolean',
        description:
          'Prevents selecting this individual option. The option is still visible but greyed out.',
      },
      {
        name: 'SelectGroup.label',
        type: 'string',
        description: "Section header text. Rendered above the group's options in uppercase.",
      },
      {
        name: 'SelectGroup.options',
        type: 'SelectOption<T>[]',
        description:
          'Options belonging to this group. Hidden when all options are filtered out during search.',
      },
      {
        name: 'onchange',
        type: '(v: T) => void',
        description: 'Fires when the selection changes.',
      },
      {
        name: 'placeholder',
        type: 'string',
        default: "''",
        description: 'Shown in the trigger when no value is selected.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Blocks all interaction.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows the value but prevents changes.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Red border, error state.',
      },
      {
        name: 'loading',
        type: 'boolean',
        default: 'false',
        description: 'Shows a spinner in the trigger and blocks interaction.',
      },
      {
        name: 'searchable',
        type: 'boolean',
        default: 'false',
        description:
          'Adds a filter input at the top of the menu. Filters on label and description. Empty groups are hidden.',
      },
      {
        name: 'variant',
        type: "'default' | 'compact'",
        default: "'default'",
        description:
          'compact is borderless for inline use inside ToggleButton and other compound controls.',
      },
      {
        name: 'menuWidth',
        type: 'number | string',
        description: 'Explicit menu width. When omitted the menu matches the trigger width.',
      },
    ],
  },
  {
    slug: 'selector-control',
    label: 'Selector Control',
    description:
      'Independent binary selectors with the same segmented-pill visual language as SegmentedControl. Use standalone for one on/off option or group multiple selectors into one segmented shell.',
    props: [
      {
        name: 'SelectorControl.checked',
        type: 'boolean',
        default: 'false',
        bindable: true,
        description: 'On/off state for this individual selector.',
      },
      {
        name: 'SelectorControl.label',
        type: 'string',
        default: "''",
        description: 'Visible button label. Omit when supplying custom children.',
      },
      {
        name: 'SelectorControl.icon',
        type: 'string',
        default: "''",
        description: 'Raw SVG string rendered before the label.',
      },
      {
        name: 'SelectorControl.onchange',
        type: '(v: boolean) => void',
        description: 'Fires after this selector toggles.',
      },
      {
        name: 'SelectorControl.disabled',
        type: 'boolean',
        default: 'false',
        description: 'Prevents interaction and reduces opacity for this selector.',
      },
      {
        name: 'SelectorControl.readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows state but prevents changes. The control remains focusable.',
      },
      {
        name: 'SelectorControl.size',
        type: "'sm' | 'md' | 'lg'",
        default: "'md'",
        description: 'Standalone size. In a group, size is controlled by SelectorControlGroup.',
      },
      {
        name: 'SelectorControl.name',
        type: 'string',
        default: "''",
        description: 'When set, renders a hidden checkbox for native form submission.',
      },
      {
        name: 'SelectorControl.value',
        type: 'string',
        default: "'on'",
        description: 'Value submitted with the hidden checkbox when checked.',
      },
      {
        name: 'SelectorControl.children',
        type: 'Snippet',
        description: 'Optional custom label content rendered inside the selector button.',
      },
      {
        name: 'SelectorControlGroup.disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables all selectors in the group.',
      },
      {
        name: 'SelectorControlGroup.readonly',
        type: 'boolean',
        default: 'false',
        description: 'Makes all selectors readonly while preserving focusability.',
      },
      {
        name: 'SelectorControlGroup.orientation',
        type: "'horizontal' | 'vertical'",
        default: "'horizontal'",
        description: 'Lays out grouped selectors in a row or column.',
      },
      {
        name: 'SelectorControlGroup.size',
        type: "'sm' | 'md' | 'lg'",
        default: "'md'",
        description: 'Shared height, padding, and font-size for all children.',
      },
      {
        name: 'SelectorControlGroup.fullWidth',
        type: 'boolean',
        default: 'false',
        description: 'Group fills available width; children share it equally.',
      },
      {
        name: 'SelectorControlGroup.children',
        type: 'Snippet',
        description: 'SelectorControl children.',
      },
    ],
  },
  {
    slug: 'toggle-switch',
    label: 'Toggle Switch',
    description:
      'Rectangular toggle switch with a sliding thumb, loading/pending state, optional status labels, and form integration via a hidden checkbox.',
    props: [
      {
        name: 'checked',
        type: 'boolean',
        default: 'false',
        bindable: true,
        description: 'On/off state.',
      },
      {
        name: 'onchange',
        type: '(v: boolean) => void',
        description: 'Fires when the switch is toggled.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Prevents interaction and reduces opacity.',
      },
      {
        name: 'loading',
        type: 'boolean',
        default: 'false',
        description:
          'Shows a spinner and blocks interaction — use while an async operation triggered by the last toggle is in flight.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows state but prevents changes. The control remains focusable.',
      },
      {
        name: 'size',
        type: "'xs' | 'sm' | 'md'",
        default: "'md'",
        description:
          'md: 40×24px, matches button height. sm: 30×18px, matches text line-height. xs: 24×14px, for dense/inline use.',
      },
      {
        name: 'labelOn',
        type: 'string',
        default: "''",
        description: "Status text shown beside the track when on (e.g. 'On', 'Enabled').",
      },
      {
        name: 'labelOff',
        type: 'string',
        default: "''",
        description: "Status text shown beside the track when off (e.g. 'Off', 'Disabled').",
      },
      {
        name: 'name',
        type: 'string',
        default: "''",
        description: 'When set, renders a hidden <input type="checkbox"> for form submission.',
      },
      {
        name: 'value',
        type: 'string',
        default: "'on'",
        description: 'Value submitted with the form when checked.',
      },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description: 'Sets required on the hidden form input.',
      },
    ],
  },
  {
    slug: 'toggle-button',
    label: 'Toggle Button',
    description:
      'Button that expands horizontally when active to reveal an inline controls slot and an Off button.',
    props: [
      {
        name: 'active',
        type: 'boolean',
        default: 'false',
        bindable: true,
        description: 'Expanded/collapsed state.',
      },
      { name: 'label', type: 'string', default: "''", description: 'Button label text.' },
      {
        name: 'icon',
        type: 'string',
        default: "''",
        description: 'Raw SVG string rendered before the label.',
      },
      {
        name: 'children',
        type: 'Snippet',
        description: 'Controls revealed when active. Typically a compact Select.',
      },
    ],
  },
  {
    slug: 'chip-group',
    label: 'Chip Group',
    description:
      'Single-select grid of chips. Options render as square icon tiles or compact text chips depending on content. Designed for trait selection in the Explore panel and general filter chips in the sidebar.',
    props: [
      {
        name: 'value',
        type: 'string',
        bindable: true,
        description: 'Currently selected option value. Clicking the selected chip is a no-op.',
      },
      {
        name: 'options',
        type: 'ChipOption[]',
        description:
          'Array of options. Each: { value, label?, icon?, disabled?, badge? }. At least one of label or icon is required per option.',
      },
      {
        name: 'onchange',
        type: '(v: string) => void',
        description: 'Fires when selection changes.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables the entire group.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows selection but prevents changes.',
      },
      {
        name: 'chipSize',
        type: 'number',
        default: '64',
        description:
          'Minimum chip width in px, used for auto-fill column calculation. Icon-only chips are also this tall (aspect-ratio: 1). Text chips have content-driven height.',
      },
      {
        name: 'columns',
        type: 'number',
        description:
          'Forces a fixed number of equal-width columns. When omitted, uses auto-fill based on chipSize.',
      },
      { name: 'gap', type: 'number', default: '6', description: 'Gap between chips in px.' },
    ],
  },
  {
    slug: 'chip-selector-control',
    label: 'Chip Selector Control',
    description:
      'Independent binary selectors with the same chip visual language as ChipGroup. Use standalone for one on/off option or group multiple selectors into a wrapping chip grid.',
    props: [
      {
        name: 'ChipSelectorControl.checked',
        type: 'boolean',
        default: 'false',
        bindable: true,
        description: 'On/off state for this individual chip selector.',
      },
      {
        name: 'ChipSelectorControl.label',
        type: 'string',
        default: "''",
        description: 'Visible chip label. Omit for icon-only tiles or when supplying children.',
      },
      {
        name: 'ChipSelectorControl.icon',
        type: 'string',
        default: "''",
        description: 'Raw SVG string rendered as the chip icon.',
      },
      {
        name: 'ChipSelectorControl.badge',
        type: 'string',
        default: "''",
        description: 'Short badge text overlaid top-right.',
      },
      {
        name: 'ChipSelectorControl.onchange',
        type: '(v: boolean) => void',
        description: 'Fires after this chip selector toggles.',
      },
      {
        name: 'ChipSelectorControl.disabled',
        type: 'boolean',
        default: 'false',
        description: 'Prevents interaction and reduces opacity for this selector.',
      },
      {
        name: 'ChipSelectorControl.readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows state but prevents changes. The control remains focusable.',
      },
      {
        name: 'ChipSelectorControl.chipSize',
        type: 'number',
        default: '64',
        description: 'Standalone icon-only tile width in px.',
      },
      {
        name: 'ChipSelectorControl.name',
        type: 'string',
        default: "''",
        description: 'When set, renders a hidden checkbox for native form submission.',
      },
      {
        name: 'ChipSelectorControl.value',
        type: 'string',
        default: "'on'",
        description: 'Value submitted with the hidden checkbox when checked.',
      },
      {
        name: 'ChipSelectorControl.children',
        type: 'Snippet',
        description: 'Optional custom chip content.',
      },
      {
        name: 'ChipSelectorControlGroup.disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables all chip selectors in the group.',
      },
      {
        name: 'ChipSelectorControlGroup.readonly',
        type: 'boolean',
        default: 'false',
        description: 'Makes all chip selectors readonly while preserving focusability.',
      },
      {
        name: 'ChipSelectorControlGroup.chipSize',
        type: 'number',
        default: '64',
        description: 'Minimum chip width in px, used for auto-fill column calculation.',
      },
      {
        name: 'ChipSelectorControlGroup.columns',
        type: 'number',
        description:
          'Forces a fixed number of equal-width columns. When omitted, uses auto-fill based on chipSize.',
      },
      {
        name: 'ChipSelectorControlGroup.gap',
        type: 'number',
        default: '6',
        description: 'Gap between chips in px.',
      },
      {
        name: 'ChipSelectorControlGroup.children',
        type: 'Snippet',
        description: 'ChipSelectorControl children.',
      },
    ],
  },
  {
    slug: 'segmented-control',
    label: 'Segmented Control',
    description:
      'Mutually exclusive options in a pill-shaped control with an animated sliding indicator. Use for 2–5 options that should all be visible simultaneously.',
    props: [
      {
        name: 'value',
        type: 'string',
        bindable: true,
        description: 'Value of the currently selected segment.',
      },
      {
        name: 'options',
        type: 'SegmentOption[]',
        description:
          'Array of segments. Each item: { value: string, label?: string, icon?: string, disabled?: boolean }. At least one of label or icon is required per item.',
      },
      {
        name: 'onchange',
        type: '(v: string) => void',
        description: 'Fires when the selection changes.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables the entire control.',
      },
      {
        name: 'orientation',
        type: "'horizontal' | 'vertical'",
        default: "'horizontal'",
        description: 'Stacks segments vertically and slides the indicator vertically.',
      },
      {
        name: 'size',
        type: "'sm' | 'md' | 'lg'",
        default: "'md'",
        description:
          'sm: 24px. md: 28px. lg: 32px. Affects height, horizontal padding, and font size.',
      },
      {
        name: 'fullWidth',
        type: 'boolean',
        default: 'false',
        description: 'Each segment takes equal width, filling the container.',
      },
    ],
  },
  {
    slug: 'collapsible-section',
    label: 'Collapsible Section',
    description: 'Accordion-style section header that shows or hides its content on click.',
    props: [
      { name: 'title', type: 'string', description: 'Section header text.' },
      {
        name: 'collapsed',
        type: 'boolean',
        default: 'false',
        description:
          'Initial collapsed state. Not reactive after mount — controls initial render only.',
      },
      { name: 'children', type: 'Snippet', description: 'Section content revealed when expanded.' },
    ],
  },
  {
    slug: 'tags-input',
    label: 'Tags Input',
    description:
      'Free-form tag creation. Type and press Enter or comma (configurable delimiter) to add tags. Backspace removes the last tag. Paste splits comma-separated text into multiple tags.',
    props: [
      {
        name: 'value',
        type: 'string[]',
        default: '[]',
        bindable: true,
        description: 'Array of current tags.',
      },
      {
        name: 'placeholder',
        type: 'string',
        default: "''",
        description: 'Shown when the field is empty.',
      },
      {
        name: 'delimiter',
        type: 'string | string[]',
        default: "','",
        description:
          'Character(s) that auto-commit a tag. Enter always commits regardless of this setting.',
      },
      {
        name: 'max',
        type: 'number',
        description: 'Maximum number of tags. Further additions are blocked and fire oninvalid.',
      },
      {
        name: 'allowDuplicates',
        type: 'boolean',
        default: 'false',
        description: 'When false, duplicate values are silently rejected and fire oninvalid.',
      },
      {
        name: 'validate',
        type: '(tag: string, existing: string[]) => boolean',
        description: 'Custom acceptance function. Return false to reject the tag.',
      },
      {
        name: 'addOnBlur',
        type: 'boolean',
        default: 'false',
        description: 'Commits pending input text as a tag when focus leaves the field.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables all interaction.',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows tags without X buttons, blocks input.',
      },
      { name: 'invalid', type: 'boolean', default: 'false', description: 'Red border.' },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description: 'Sets required on the text input.',
      },
      {
        name: 'name',
        type: 'string',
        default: "''",
        description:
          'When set, renders a hidden input with a comma-joined value for native form submission.',
      },
      {
        name: 'onchange',
        type: '(tags: string[]) => void',
        description: 'Fires on any change to the tag list.',
      },
      {
        name: 'onadd',
        type: '(tag: string) => void',
        description: 'Fires when a tag is successfully added.',
      },
      {
        name: 'onremove',
        type: '(tag: string, idx: number) => void',
        description: 'Fires when a tag is removed.',
      },
      {
        name: 'oninvalid',
        type: '(tag: string) => void',
        description:
          'Fires when a tag is rejected (duplicate, max reached, validate returned false).',
      },
    ],
  },
  {
    slug: 'pin-input',
    label: 'PIN Input',
    description:
      'Row of individual character slots for PIN and OTP entry. Auto-advance on input, Backspace moves to previous, paste distributes across slots. Supports grouping with separators, masking, OTP autocomplete, and type restriction.',
    props: [
      {
        name: 'value',
        type: 'string',
        default: "''",
        bindable: true,
        description: 'Concatenated value across all slots.',
      },
      { name: 'length', type: 'number', default: '6', description: 'Number of slots.' },
      {
        name: 'type',
        type: "'numeric' | 'alphanumeric'",
        default: "'numeric'",
        description: 'Character restriction preset. Override with pattern for custom rules.',
      },
      {
        name: 'pattern',
        type: 'string',
        description:
          'Regex string tested against each character. Takes precedence over type when set.',
      },
      {
        name: 'placeholder',
        type: 'string',
        default: "'○'",
        description: 'Placeholder character shown in empty slots.',
      },
      {
        name: 'mask',
        type: 'boolean',
        default: 'false',
        description:
          'Renders entered characters as dots (type="password" per slot). Use for PIN entry.',
      },
      {
        name: 'otp',
        type: 'boolean',
        default: 'false',
        description:
          'Sets autocomplete="one-time-code" on all slots, enabling browser/iOS SMS code autofill.',
      },
      {
        name: 'groups',
        type: 'number[]',
        description:
          'Group sizes for visual separation. Must sum to length. e.g. [3,3] for 123—456.',
      },
      {
        name: 'separator',
        type: 'string',
        default: "'—'",
        description: 'Character rendered between groups (only used when groups is set).',
      },
      { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables all slots.' },
      { name: 'readonly', type: 'boolean', default: 'false', description: 'Read-only state.' },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Red border on all slots + aria-invalid.',
      },
      {
        name: 'autoFocus',
        type: 'boolean',
        default: 'false',
        description: 'Focuses the first slot on mount.',
      },
      { name: 'onchange', type: '(v: string) => void', description: 'Fires on any change.' },
      {
        name: 'onComplete',
        type: '(v: string) => void',
        description: 'Fires when all slots are filled with valid characters.',
      },
      {
        name: 'oninvalid',
        type: '(char: string, idx: number) => void',
        description: 'Fires when a character is rejected by the type/pattern constraint.',
      },
    ],
  },
  {
    slug: 'password-input',
    label: 'Password Input',
    description:
      'Password text input with show/hide toggle and an optional length-based strength meter. Supports autocomplete typing, password manager suppression, and all standard input states.',
    props: [
      {
        name: 'value',
        type: 'string',
        default: "''",
        bindable: true,
        description: 'Current password value.',
      },
      { name: 'placeholder', type: 'string', default: "''", description: 'Placeholder text.' },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables the input and toggle button.',
      },
      { name: 'readonly', type: 'boolean', default: 'false', description: 'Read-only state.' },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Red border error state.',
      },
      {
        name: 'required',
        type: 'boolean',
        default: 'false',
        description: 'Sets aria-required on the input.',
      },
      {
        name: 'strength',
        type: 'boolean',
        default: 'false',
        description: 'Shows a length-based strength meter below the input.',
      },
      {
        name: 'strengthLevels',
        type: 'StrengthLevel[]',
        description:
          'Custom thresholds. Each: { minLength, label, color }. Defaults: Weak (0+), Fair (8+), Good (12+), Strong (16+).',
      },
      {
        name: 'ignorePasswordManagers',
        type: 'boolean',
        default: 'false',
        description:
          'Adds data attributes suppressing 1Password, LastPass, Bitwarden, Dashlane. Use for API keys and PINs.',
      },
      {
        name: 'autocomplete',
        type: "'current-password' | 'new-password' | 'off'",
        default: "'current-password'",
        description:
          'current-password for login; new-password for registration; off for non-credential fields.',
      },
      { name: 'oninput', type: '(v: string) => void', description: 'Fires on every keystroke.' },
      { name: 'onchange', type: '(v: string) => void', description: 'Fires on commit (blur).' },
    ],
  },
  {
    slug: 'number-input',
    label: 'Number Input',
    description:
      'Numeric input with decrement/increment stepper buttons, arrow-key support, and scroll-wheel stepping when focused.',
    props: [
      {
        name: 'value',
        type: 'number',
        default: '0',
        bindable: true,
        description: 'Current numeric value.',
      },
      {
        name: 'min',
        type: 'number',
        default: '-Infinity',
        description: 'Lower bound. The − button stops at this value.',
      },
      {
        name: 'max',
        type: 'number',
        default: 'Infinity',
        description: 'Upper bound. The + button stops at this value.',
      },
      {
        name: 'step',
        type: 'number',
        default: '1',
        description:
          'Increment per button click, arrow key, or scroll. Fractional values set decimal display automatically.',
      },
      {
        name: 'decimals',
        type: 'number | null',
        default: 'null',
        description: 'Override decimal display precision. null auto-detects from step.',
      },
      {
        name: 'disabled',
        type: 'boolean',
        default: 'false',
        description: 'Disables all input including keyboard and scroll-wheel.',
      },
      {
        name: 'oninput',
        type: '(v: number) => void',
        description: 'Fires on every valid keystroke or step.',
      },
      {
        name: 'onchange',
        type: '(v: number) => void',
        description: 'Fires on commit (blur, Enter, or button click).',
      },
    ],
  },
  {
    slug: 'color-selector',
    label: 'Color Selector',
    description:
      'Swatch + hex text input row with optional overlay color picker and native screen eyedropper.',
    props: [
      {
        name: 'hex',
        type: 'string | null',
        bindable: true,
        description: 'The canonical hex color value (e.g. #3b82f6).',
      },
      {
        name: 'parse',
        type: '(s: string) => string | null',
        default: 'null',
        description:
          'Resolves any CSS color string to hex. Pass parseColorToHex for full CSS support.',
      },
      {
        name: 'onchange',
        type: '(h: string) => void',
        description: 'Fires with the resolved hex on commit (blur or Enter).',
      },
      {
        name: 'readonly',
        type: 'boolean',
        default: 'false',
        description: 'Shows value as text. Clicking copies it to the clipboard.',
      },
      {
        name: 'placeholder',
        type: 'string',
        default: "''",
        description: 'Placeholder text shown when hex is empty.',
      },
      {
        name: 'invalid',
        type: 'boolean',
        default: 'false',
        description: 'Forces the invalid visual state (red border and text).',
      },
      {
        name: 'inline',
        type: 'boolean',
        default: 'false',
        description: 'Removes the border and background for use inside other bordered controls.',
      },
      {
        name: 'picker',
        type: 'boolean',
        default: 'false',
        description: 'Shows the sliders button that opens a full-format color picker popover.',
      },
      {
        name: 'eyedropper',
        type: 'boolean',
        default: 'false',
        description:
          'Shows a crosshair button that invokes the native EyeDropper API. Renders disabled when the browser does not support it.',
      },
      {
        name: 'format',
        type: 'string',
        default: "'OKLCH'",
        description:
          "Default format for the picker popover. One of 'OKLCH', 'HEX', 'RGB', 'HSL', 'LCH', 'LAB'.",
      },
      {
        name: 'coordinator',
        type: 'PickerCoordinator',
        description:
          'Optional coordinator from createPickerCoordinator(). Ensures only one picker is open at a time when multiple ColorSelectors are on screen.',
      },
      {
        name: 'leading',
        type: 'Snippet',
        description: 'Custom content rendered before the swatch.',
      },
      {
        name: 'trailing',
        type: 'Snippet',
        description: 'Custom content rendered after the built-in buttons.',
      },
    ],
  },
];
