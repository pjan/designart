export interface SelectorControlGroupContextValue {
  disabled: boolean;
  readonly: boolean;
  orientation: 'horizontal' | 'vertical';
  size: 'sm' | 'md' | 'lg';
  fullWidth: boolean;
}

export const SELECTOR_CONTROL_GROUP_CONTEXT = Symbol('selector-control-group');
