<script lang="ts">
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import ColorSelector from '$lib/components/primitives/ColorSelector.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import Input from '$lib/components/primitives/Input.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import TagsInput from '$lib/components/primitives/TagsInput.svelte';
  import DemoSection from '../_DemoSection.svelte';
  import { parseColorToHex } from '$color/convert.js';

  let email = $state('hello@designart.studio');
  let slug = $state('spring-release');
  let search = $state('spiral');
  let fieldType = $state('curl');
  let opacity = $state(0.72);
  let tags = $state(['generative', 'print', 'edition']);
  let accent = $state('#e94560');
  let blendMode = $state('screen');
  let readonlyValue = $state('Generated once and locked');
  let loadingValue = $state('Syncing metadata…');
  let canvasWidth = $state('1500');
  let exposure = $state(1.25);

  const fieldOptions = [
    { value: 'perlin', label: 'Perlin' },
    { value: 'curl', label: 'Curl' },
    { value: 'spiral', label: 'Spiral' },
    { value: 'beltrami', label: 'Beltrami', description: 'Divergence-free field' },
  ];

  const blendOptions = [
    { value: 'screen', label: 'Screen' },
    { value: 'multiply', label: 'Multiply' },
    { value: 'overlay', label: 'Overlay' },
    { value: 'difference', label: 'Difference' },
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

{#snippet shortcutHint()}
  <span class="field-shortcut">
    <kbd class="field-kbd">/</kbd>
  </span>
{/snippet}

<DemoSection
  title="Input field"
  description="The default pattern: Field owns the label, helper text, and error copy, while the wrapped control consumes the generated id and described-by chain. This keeps form structure consistent without pushing wrapper concerns into each primitive."
  usage={`<Field label="Email" description="Used for receipts and release notes.">
  {#snippet children(control)}
    <Input
      bind:value={email}
      id={control.id}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
      required={control.required}
    />
  {/snippet}
</Field>`}
>
  <Field label="Email" description="Used for receipts and release notes.">
    {#snippet children(control)}
      <Input
        bind:value={email}
        type="email"
        autocomplete="email"
        id={control.id}
        aria-describedby={control.describedBy}
        invalid={control.invalid}
        required={control.required}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Required, optional, and errors"
  description="Field handles the copy around validation states. Description and error text render together and both are included in aria-describedby. required and optionalText let the wrapper express form intent consistently above different controls."
  usage={`<Field
  label="Release slug"
  description="Used in the public URL."
  error="Use lowercase letters, numbers, and dashes only."
  required
>
  {#snippet children(control)}
    <Input
      bind:value={slug}
      id={control.id}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
      required={control.required}
    />
  {/snippet}
</Field>`}
>
  <div class="field-stack">
    <Field
      label="Release slug"
      description="Used in the public URL."
      error="Use lowercase letters, numbers, and dashes only."
      required
    >
      {#snippet children(control)}
        <Input
          bind:value={slug}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          required={control.required}
          prefixText="designart/"
        />
      {/snippet}
    </Field>

    <Field
      label="Internal note"
      description="Visible only to your team."
      optionalText="Optional"
    >
      {#snippet children(control)}
        <Input
          value=""
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          required={control.required}
          placeholder="Add context for reviewers…"
        />
      {/snippet}
    </Field>
  </div>
</DemoSection>

<DemoSection
  title="Visually hidden label"
  description="Search fields often rely on surrounding context for the visible label. Field can keep the label accessible while visually hiding it, and the wrapped control still receives helper text and compound input features."
  usage={`<Field
  label="Search algorithms"
  labelVisuallyHidden
  description="Filters the current algorithm catalogue."
>
  {#snippet children(control)}
    <Input
      bind:value={search}
      type="search"
      id={control.id}
      aria-describedby={control.describedBy}
      clearable
      leading={searchIcon}
      trailing={shortcutHint}
    />
  {/snippet}
</Field>`}
>
  <Field
    label="Search algorithms"
    labelVisuallyHidden
    description="Filters the current algorithm catalogue."
  >
    {#snippet children(control)}
      <Input
        bind:value={search}
        type="search"
        placeholder="Search algorithms…"
        id={control.id}
        aria-describedby={control.describedBy}
        clearable
        leading={searchIcon}
        trailing={shortcutHint}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="Header values"
  description="Field can render a muted current value in the label row. This is useful for sliders, dimensions, and other controls where the current state should be visible without turning the header into an action area. headerValue is mutually exclusive with headerToggle."
  usage={`<Field
  label="Opacity"
  labelAs="span"
  description="Controls wash intensity across the print."
  headerValue={{ value: opacity, decimals: 2 }}
>
  {#snippet children(control)}
    <Slider
      bind:value={opacity}
      min={0}
      max={1}
      step={0.01}
      id={control.id}
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
    />
  {/snippet}
</Field>`}
>
  <div class="field-stack">
    <Field
      label="Opacity"
      labelAs="span"
      description="Controls wash intensity across the print."
      headerValue={{ value: opacity, decimals: 2 }}
    >
      {#snippet children(control)}
        <Slider
          bind:value={opacity}
          min={0}
          max={1}
          step={0.01}
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>

    <Field
      label="Canvas width"
      description="Used for export sizing."
      headerValue={{ value: canvasWidth, suffix: ' px' }}
    >
      {#snippet children(control)}
        <Input
          bind:value={canvasWidth}
          type="tel"
          inputmode="numeric"
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          required={control.required}
        />
      {/snippet}
    </Field>

    <Field
      label="Exposure"
      labelAs="span"
      description="Formatted header values can use custom signed output."
      headerValue={{
        value: exposure,
        format: (value) => `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(1)} EV`,
      }}
    >
      {#snippet children(control)}
        <Slider
          bind:value={exposure}
          min={-2}
          max={2}
          step={0.05}
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>
  </div>
</DemoSection>

<DemoSection
  title="Composite controls with span labels"
  description="Composite widgets like Select and Slider should not pretend to be directly labelable native inputs. Use labelAs=span so Field generates a separate label id and the control can reference it through aria-labelledby."
  usage={`<Field label="Field type" labelAs="span" description="Used to seed the initial flow.">
  {#snippet children(control)}
    <Select
      bind:value={fieldType}
      options={fieldOptions}
      id={control.id}
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
    />
  {/snippet}
</Field>`}
>
  <div class="field-stack">
    <Field
      label="Field type"
      labelAs="span"
      description="Used to seed the initial flow."
    >
      {#snippet children(control)}
        <Select
          bind:value={fieldType}
          options={fieldOptions}
          placeholder="Select a field type…"
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>

    <Field
      label="Opacity"
      labelAs="span"
      description="Controls wash intensity across the print."
    >
      {#snippet children(control)}
        <Slider
          bind:value={opacity}
          min={0}
          max={1}
          step={0.01}
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
        />
      {/snippet}
    </Field>
  </div>
</DemoSection>

<DemoSection
  title="Tags and color fields"
  description="The same wrapper contract works with richer custom controls. TagsInput behaves like a grouped text entry field, while ColorSelector uses the wrapper for labeling and helper text without changing its inline editing or picker affordances."
  usage={`<Field label="Keywords" description="Press Enter or comma to commit a tag.">
  {#snippet children(control)}
    <TagsInput
      bind:value={tags}
      id={control.id}
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
      invalid={control.invalid}
      required={control.required}
    />
  {/snippet}
</Field>`}
>
  <div class="field-stack">
    <Field
      label="Keywords"
      description="Press Enter or comma to commit a tag."
      optionalText="Optional"
    >
      {#snippet children(control)}
        <TagsInput
          bind:value={tags}
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          required={control.required}
          placeholder="Add tags…"
        />
      {/snippet}
    </Field>

    <Field
      label="Accent color"
      labelAs="span"
      description="Any CSS color string resolves to the canonical hex value on commit."
    >
      {#snippet children(control)}
        <ColorSelector
          hex={accent}
          parse={parseColorToHex}
          onchange={(value) => (accent = value)}
          id={control.id}
          aria-labelledby={control.labelId}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          picker
          eyedropper
        />
      {/snippet}
    </Field>
  </div>
</DemoSection>

<DemoSection
  title="Legend mode"
  description="When the control behaves like a grouped choice rather than a single labelable input, labelAs=legend makes Field render a fieldset wrapper. ChipGroup can then reference the generated legend id through aria-labelledby."
  usage={`<Field label="Blend mode" labelAs="legend" description="Affects how layers combine.">
  {#snippet children(control)}
    <ChipGroup
      bind:value={blendMode}
      options={blendOptions}
      aria-labelledby={control.labelId}
      aria-describedby={control.describedBy}
    />
  {/snippet}
</Field>`}
>
  <Field
    label="Blend mode"
    labelAs="legend"
    description="Affects how layers combine."
  >
    {#snippet children(control)}
      <ChipGroup
        bind:value={blendMode}
        options={blendOptions}
        chipSize={88}
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
      />
    {/snippet}
  </Field>
</DemoSection>

<DemoSection
  title="State propagation"
  description="Field does not force state management into context yet; instead it hands disabled, readonly, required, and invalid through the control API. That keeps the contract explicit and works with existing primitives immediately."
  usage={`<Field label="Readonly value" readonly>
  {#snippet children(control)}
    <Input
      bind:value={readonlyValue}
      id={control.id}
      aria-describedby={control.describedBy}
      readonly={control.readonly}
    />
  {/snippet}
</Field>`}
>
  <div class="field-stack">
    <Field label="Readonly value" readonly description="Displayed for reference only.">
      {#snippet children(control)}
        <Input
          bind:value={readonlyValue}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          disabled={control.disabled}
          readonly={control.readonly}
          required={control.required}
        />
      {/snippet}
    </Field>

    <Field label="Disabled value" disabled description="Unavailable until the current render finishes.">
      {#snippet children(control)}
        <Input
          value="Waiting for source data…"
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          disabled={control.disabled}
          readonly={control.readonly}
          required={control.required}
        />
      {/snippet}
    </Field>

    <Field label="Loading state" description="Child controls can still layer in their own async affordances.">
      {#snippet children(control)}
        <Input
          bind:value={loadingValue}
          id={control.id}
          aria-describedby={control.describedBy}
          invalid={control.invalid}
          disabled={control.disabled}
          readonly={control.readonly}
          required={control.required}
          loading
        />
      {/snippet}
    </Field>
  </div>
</DemoSection>

<style>
  .field-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }

  .field-kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.6rem;
    height: 1.6rem;
    padding: 0 0.35rem;
    border: 1px solid var(--border-control);
    border-radius: 0.45rem;
    background: var(--bg-neutral);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 0.95rem;
    line-height: 1;
  }

  .field-shortcut {
    display: inline-flex;
    align-items: center;
  }
</style>
