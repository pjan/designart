<script lang="ts">
  import FieldGroup from '../../src/lib/components/primitives/FieldGroup.svelte';
  import Input from '../../src/lib/components/primitives/Input.svelte';
  import Field from '../../src/lib/components/primitives/Field.svelte';

  let {
    groupDisabled = false,
    fieldDisabled = false,
  }: {
    groupDisabled?: boolean;
    fieldDisabled?: boolean;
  } = $props();
</script>

<FieldGroup label="Dimensions" disabled={groupDisabled}>
  <Field label="Width" disabled={fieldDisabled}>
    {#snippet children(control)}
      <Input
        value="1200"
        id={control.id}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        disabled={control.disabled}
        readonly={control.readonly}
        required={control.required}
        data-testid="group-field-input"
      />
    {/snippet}
  </Field>
</FieldGroup>
