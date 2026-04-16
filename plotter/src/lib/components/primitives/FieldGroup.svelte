<script lang="ts">
  import { setContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import FieldHeaderToggle from './FieldHeaderToggle.svelte';
  import { FIELD_GROUP_CONTEXT, type FieldGroupContextValue } from './field-group-context.ts';
  import type { HeaderToggleConfig } from './field-header-toggle.ts';

  const fieldGroupBaseId = `field-group-${Math.random().toString(36).slice(2, 8)}`;

  let {
    label = '',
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
    children = null as Snippet | null,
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
    children?: Snippet | null;
  } = $props();

  const resolvedInvalid = $derived(invalid || error.length > 0);
  const descriptionId = $derived(description ? `${fieldGroupBaseId}-description` : undefined);
  const errorId = $derived(error ? `${fieldGroupBaseId}-error` : undefined);
  const describedBy = $derived(
    [descriptionId, errorId].filter((value): value is string => Boolean(value)).join(' ') ||
      undefined,
  );
  const showHeader = $derived(
    !labelVisuallyHidden && (label || (!required && optionalText) || description || Boolean(headerToggle)),
  );
  const sectionBackground = $derived(variant === 'section' && background ? background : undefined);
  const resolvedHeaderToggleDisabled = $derived(disabled || headerToggle?.disabled || false);

  setContext<FieldGroupContextValue>(FIELD_GROUP_CONTEXT, {
    get disabled() {
      return disabled;
    },
  });
</script>

<fieldset
  class="field-group-root"
  class:is-section={variant === 'section'}
  class:is-invalid={resolvedInvalid}
  class:is-disabled={disabled}
  class:has-background={Boolean(sectionBackground)}
  disabled={disabled || undefined}
  aria-describedby={describedBy}
  style:--field-group-background={sectionBackground}
>
  {#if label}
    <legend class="sr-only">
      {label}{required ? ' required' : ''}
    </legend>
  {/if}

  {#if showHeader}
    <div class="field-group-header">
      {#if label || (!required && optionalText) || headerToggle}
        <div class="field-group-label-row">
          {#if label}
            <span class="field-group-label" aria-hidden="true">
              <span class="field-group-label-text">{label}</span>
              {#if required}
                <span class="field-group-required">*</span>
              {/if}
            </span>
          {/if}

          {#if !required && optionalText}
            <span class="field-group-optional" aria-hidden="true">{optionalText}</span>
          {/if}

          {#if headerToggle}
            <div class="field-group-header-accessories">
              <FieldHeaderToggle
                checked={headerToggle.checked}
                onChange={headerToggle.onChange}
                ariaLabel={headerToggle.ariaLabel}
                disabled={resolvedHeaderToggleDisabled}
                icon={headerToggle.icon}
              />
            </div>
          {/if}
        </div>
      {/if}

      {#if description}
        <p id={descriptionId} class="field-group-description">{description}</p>
      {/if}
    </div>
  {/if}

  <div class="field-group-surface">
    <div class="field-group-fields">
      {@render children?.()}
    </div>
  </div>

  {#if error}
    <div class="field-group-meta">
      {#if error}
        <p id={errorId} class="field-group-error">{error}</p>
      {/if}
    </div>
  {/if}
</fieldset>

<style>
  .field-group-root {
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .field-group-surface {
    width: 100%;
    min-width: 0;
  }

  .field-group-root.is-section .field-group-surface {
    padding: 1.4rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--field-group-background, transparent);
  }

  .field-group-root.is-section.is-invalid .field-group-surface {
    border-color: var(--color-error);
  }

  .field-group-root.is-section.is-disabled .field-group-surface {
    border-color: var(--border-light);
  }

  .field-group-header {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .field-group-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
  }

  .field-group-label {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    min-width: 0;
    font-family: var(--font-sans);
    font-size: 1.2rem;
    font-weight: 500;
    line-height: 1.4;
    color: var(--text);
  }

  .field-group-label-text {
    min-width: 0;
  }

  .field-group-required {
    color: var(--color-error);
    font-weight: 600;
  }

  .field-group-optional {
    font-size: 1rem;
    color: var(--text-subtle);
    font-family: var(--font-sans);
    white-space: nowrap;
  }

  .field-group-header-accessories {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    margin-left: auto;
    flex-shrink: 0;
  }

  .field-group-fields {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
    width: 100%;
    min-width: 0;
  }

  .field-group-header + .field-group-surface {
    margin-top: 0.6rem;
  }

  .field-group-meta {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    align-items: flex-end;
    text-align: right;
    margin-top: 0.4rem;
  }

  .field-group-description,
  .field-group-error {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    line-height: 1.45;
  }

  .field-group-description {
    color: var(--text-muted);
    max-width: 52rem;
  }

  .field-group-error {
    color: var(--color-error);
  }

  .field-group-root.is-disabled .field-group-label,
  .field-group-root.is-disabled .field-group-optional,
  .field-group-root.is-disabled .field-group-description {
    color: var(--text-subtle);
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
