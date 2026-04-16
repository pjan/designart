<script lang="ts">
  import Field from '../../src/lib/components/primitives/Field.svelte';
  import Input from '../../src/lib/components/primitives/Input.svelte';
  import type { HeaderToggleConfig } from '../../src/lib/components/primitives/field-header-toggle.ts';
  import type { HeaderValueConfig } from '../../src/lib/components/primitives/field-header-value.ts';

  let {
    label = 'Email',
    description = '',
    error = '',
    required = false,
    optionalText = '',
    invalid = false,
    disabled = false,
    readonly = false,
    labelAs = 'label' as 'label' | 'span' | 'legend',
    labelVisuallyHidden = false,
    headerToggle = undefined as HeaderToggleConfig | undefined,
    headerValue = undefined as HeaderValueConfig | undefined,
    controlId = '',
    value = '',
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
    value?: string;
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
    <Input
      bind:value
      id={control.id}
      aria-describedby={control.describedBy}
      aria-labelledby={labelAs === 'label' ? undefined : control.labelId}
      invalid={control.invalid}
      disabled={control.disabled}
      readonly={control.readonly}
      required={control.required}
      data-testid="field-input"
    />
  {/snippet}
</Field>
