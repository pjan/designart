<script lang="ts">
  import FieldGroup from '../../src/lib/components/primitives/FieldGroup.svelte';
  import type { HeaderToggleConfig } from '../../src/lib/components/primitives/field-header-toggle.ts';

  let {
    label = 'Dimensions',
    description = '',
    error = '',
    required = false,
    optionalText = '',
    invalid = false,
    disabled = false,
    variant = 'plain' as 'plain' | 'section',
    background = '',
    labelVisuallyHidden = false,
    headerToggle = undefined as HeaderToggleConfig | undefined,
  }: {
    label?: string;
    description?: string;
    error?: string;
    required?: boolean;
    optionalText?: string;
    invalid?: boolean;
    disabled?: boolean;
    variant?: 'plain' | 'section';
    background?: string;
    labelVisuallyHidden?: boolean;
    headerToggle?: HeaderToggleConfig;
  } = $props();
</script>

<FieldGroup
  {label}
  {description}
  {error}
  {required}
  {optionalText}
  {invalid}
  {disabled}
  {variant}
  {background}
  {labelVisuallyHidden}
  {headerToggle}
>
  <div data-testid="field-group-child">Width field</div>
  <div data-testid="field-group-child-2">Height field</div>
</FieldGroup>
