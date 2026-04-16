  <script lang="ts">
  import Field from '../../src/lib/components/primitives/Field.svelte';
  import type { HeaderToggleConfig } from '../../src/lib/components/primitives/field-header-toggle.ts';
  import type { HeaderValueConfig } from '../../src/lib/components/primitives/field-header-value.ts';

  let {
    label = 'Opacity',
    description = '',
    error = '',
    required = false,
    optionalText = '',
    invalid = false,
    disabled = false,
    readonly = false,
    labelAs = 'span' as 'label' | 'span' | 'legend',
    labelVisuallyHidden = false,
    headerToggle = undefined as HeaderToggleConfig | undefined,
    headerValue = undefined as HeaderValueConfig | undefined,
    controlId = '',
  }: {
    label?: string;
    description?: string;
    error?: string;
    required?: boolean;
    optionalText?: string;
    invalid?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    labelAs?: 'label' | 'span' | 'legend';
    labelVisuallyHidden?: boolean;
    headerToggle?: HeaderToggleConfig;
    headerValue?: HeaderValueConfig;
    controlId?: string;
  } = $props();
</script>

<Field
  {label}
  {description}
  {error}
  {required}
  {optionalText}
  {invalid}
  {disabled}
  {readonly}
  {labelAs}
  {labelVisuallyHidden}
  {headerToggle}
  {headerValue}
  {controlId}
>
  {#snippet children(control)}
    <div
      id={control.id}
      role="slider"
      data-testid="field-composite"
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="50"
      data-invalid={control.invalid}
      data-disabled={control.disabled}
      data-readonly={control.readonly}
      data-required={control.required}
      tabindex="0"
    >
      Composite
    </div>
  {/snippet}
</Field>
