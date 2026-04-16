<script lang="ts">
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Input from '$lib/components/primitives/Input.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import DemoSection from '../_DemoSection.svelte';

  let width = $state('420');
  let height = $state('594');
  let startLabel = $state('Edition I');
  let endLabel = $state('Edition II');
  let projectName = $state('Spring release');
  let projectSlug = $state('spring-release');
  let ownerEmail = $state('hello@designart.studio');
  let region = $state('eu');
  let search = $state('offset studies');
  let disabledName = $state('Locked project');
  let disabledSlug = $state('locked-project');

  const regionOptions = [
    { value: 'eu', label: 'Europe' },
    { value: 'us', label: 'United States' },
    { value: 'apac', label: 'Asia Pacific' },
  ];
</script>

{#snippet searchIcon()}
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="7" cy="7" r="4.5" />
    <line x1="10.5" y1="10.5" x2="14" y2="14" />
  </svg>
{/snippet}

<DemoSection
  title="Plain group"
  description="FieldGroup is the semantic wrapper for multiple related Field children. The plain variant keeps the structure light: one shared heading, one shared helper or error region, and a vertical stack of fields."
  usage={`<FieldGroup label="Poster dimensions" description="Printed size in millimeters.">
  <Field label="Width">
    {#snippet children(control)}
      <Input bind:value={width} id={control.id} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
  <Field label="Height">
    {#snippet children(control)}
      <Input bind:value={height} id={control.id} aria-describedby={control.describedBy} />
    {/snippet}
  </Field>
</FieldGroup>`}
>
  <FieldGroup label="Poster dimensions" description="Printed size in millimeters.">
    <Field label="Width">
      {#snippet children(control)}
        <Input bind:value={width} id={control.id} aria-describedby={control.describedBy} suffixText="mm" />
      {/snippet}
    </Field>

    <Field label="Height">
      {#snippet children(control)}
        <Input bind:value={height} id={control.id} aria-describedby={control.describedBy} suffixText="mm" />
      {/snippet}
    </Field>
  </FieldGroup>
</DemoSection>

<DemoSection
  title="Shared description and error"
  description="Use the group-level description and error when the validation or helper copy applies to the whole set, not just one child field. Both lines render together below the group."
  usage={`<FieldGroup
  label="Edition labels"
  description="Define the visible labels for this pair."
  error="The second label must sort after the first."
>
  ...
</FieldGroup>`}
>
  <FieldGroup
    label="Edition labels"
    description="Define the visible labels for this pair."
    error="The second label must sort after the first."
  >
    <Field label="First label">
      {#snippet children(control)}
        <Input
          bind:value={startLabel}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>

    <Field label="Second label">
      {#snippet children(control)}
        <Input
          bind:value={endLabel}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>
  </FieldGroup>
</DemoSection>

<DemoSection
  title="Section variant"
  description="variant=section adds padding, radius, and border so the grouped fields read as a small subform section instead of a loose stack."
  usage={`<FieldGroup label="Project details" variant="section">
  ...
</FieldGroup>`}
>
  <FieldGroup label="Project details" variant="section">
    <Field label="Project name" required>
      {#snippet children(control)}
        <Input
          bind:value={projectName}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          required={control.required}
        />
      {/snippet}
    </Field>

    <Field label="Slug" description="Used in the public URL.">
      {#snippet children(control)}
        <Input
          bind:value={projectSlug}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          prefixText="designart/"
        />
      {/snippet}
    </Field>
  </FieldGroup>
</DemoSection>

<DemoSection
  title="Section backgrounds"
  description="background accepts any CSS color value, but it only applies when the group uses variant=section. This keeps structure and fill independent."
  usage={`<FieldGroup variant="section" background="var(--bg-neutral)">
  ...
</FieldGroup>`}
>
  <div class="field-group-stack">
    <FieldGroup
      label="Owner details"
      variant="section"
      background="var(--bg-neutral)"
      description="A neutral section using an existing surface token."
    >
      <Field label="Owner email">
        {#snippet children(control)}
          <Input
            bind:value={ownerEmail}
            type="email"
            autocomplete="email"
            id={control.id}
            aria-describedby={control.describedBy}
          />
        {/snippet}
      </Field>

      <Field label="Region" labelAs="span">
        {#snippet children(control)}
          <Select
            bind:value={region}
            options={regionOptions}
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
          />
        {/snippet}
      </Field>
    </FieldGroup>

    <FieldGroup
      label="Editorial filters"
      variant="section"
      background="color-mix(in srgb, var(--accent) 7%, white)"
      description="A custom fill can make a related subgroup feel more intentional without changing the control styling."
    >
      <Field label="Query">
        {#snippet children(control)}
          <Input
            bind:value={search}
            type="search"
            placeholder="Search notes…"
            id={control.id}
            aria-describedby={control.describedBy}
            leading={searchIcon}
            clearable
          />
        {/snippet}
      </Field>

      <Field label="Region" labelAs="span">
        {#snippet children(control)}
          <Select
            bind:value={region}
            options={regionOptions}
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
          />
        {/snippet}
      </Field>
    </FieldGroup>
  </div>
</DemoSection>

<DemoSection
  title="Disabled and hidden legend"
  description="disabled uses the native fieldset behavior, while labelVisuallyHidden keeps the group name accessible without showing a visible header. This works well when the surrounding UI already establishes the context."
  usage={`<FieldGroup label="Internal metadata" variant="section" disabled>
  ...
</FieldGroup>`}
>
  <div class="field-group-stack">
    <FieldGroup
      label="Internal metadata"
      variant="section"
      disabled
      description="The project is archived, so these fields cannot be edited."
    >
      <Field label="Project name">
        {#snippet children(control)}
          <Input bind:value={disabledName} id={control.id} aria-describedby={control.describedBy} />
        {/snippet}
      </Field>

      <Field label="Slug">
        {#snippet children(control)}
          <Input bind:value={disabledSlug} id={control.id} aria-describedby={control.describedBy} prefixText="designart/" />
        {/snippet}
      </Field>
    </FieldGroup>

    <FieldGroup
      label="Embedded search filters"
      labelVisuallyHidden
      description="The toolbar title already explains the context, so the visible group heading can stay out of the way."
    >
      <Field label="Search query">
        {#snippet children(control)}
          <Input
            bind:value={search}
            type="search"
            placeholder="Search studies…"
            id={control.id}
            aria-describedby={control.describedBy}
            clearable
            leading={searchIcon}
          />
        {/snippet}
      </Field>
    </FieldGroup>
  </div>
</DemoSection>

<style>
  .field-group-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }
</style>
