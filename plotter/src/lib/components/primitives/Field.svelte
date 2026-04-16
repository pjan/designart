<script lang="ts">
  import { getContext } from 'svelte';
  import type { Snippet } from 'svelte';
  import FieldHeaderToggle from './FieldHeaderToggle.svelte';
  import {
    FIELD_GROUP_CONTEXT,
    type FieldGroupContextValue,
  } from './field-group-context.ts';
  import type { HeaderToggleConfig } from './field-header-toggle.ts';
  import type { HeaderValueConfig } from './field-header-value.ts';

  export interface FieldControlApi {
    id: string;
    labelId?: string;
    descriptionId?: string;
    errorId?: string;
    describedBy?: string;
    invalid: boolean;
    required: boolean;
    disabled: boolean;
    readonly: boolean;
  }

  const fieldBaseId = `field-${Math.random().toString(36).slice(2, 8)}`;

  const formatHeaderValue = (config: HeaderValueConfig | undefined): string => {
    if (!config) {
      return '';
    }

    const { value, decimals, prefix = '', suffix = '', format } = config;

    if (value === null || value === undefined || value === '') {
      return '';
    }

    if (format) {
      return format(value);
    }

    const formattedValue =
      typeof value === 'number' && Number.isFinite(value) && decimals !== undefined
        ? value.toFixed(decimals)
        : String(value);

    return `${prefix}${formattedValue}${suffix}`;
  };

  let {
    label = '',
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
    children = null as Snippet<[FieldControlApi]> | null,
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
    children?: Snippet<[FieldControlApi]> | null;
  } = $props();

  const fieldGroupContext = getContext<FieldGroupContextValue | undefined>(FIELD_GROUP_CONTEXT);
  const resolvedDisabled = $derived(disabled || fieldGroupContext?.disabled || false);
  const resolvedInvalid = $derived(invalid || error.length > 0);
  const resolvedControlId = $derived(controlId || `${fieldBaseId}-control`);
  const labelId = $derived(label ? `${fieldBaseId}-label` : undefined);
  const descriptionId = $derived(description ? `${fieldBaseId}-description` : undefined);
  const errorId = $derived(error ? `${fieldBaseId}-error` : undefined);
  const describedBy = $derived(
    [descriptionId, errorId].filter((v): v is string => Boolean(v)).join(' ') || undefined,
  );
  const formattedHeaderValue = $derived(formatHeaderValue(headerValue));
  const headerAccessoryMode = $derived(
    headerToggle ? 'toggle' : formattedHeaderValue ? 'value' : null,
  );
  const showHeader = $derived(
    label || (!required && optionalText) || description || Boolean(headerAccessoryMode),
  );
  const resolvedHeaderToggleDisabled = $derived(
    resolvedDisabled || headerToggle?.disabled || false,
  );
  const control = $derived<FieldControlApi>({
    id: resolvedControlId,
    labelId,
    descriptionId,
    errorId,
    describedBy,
    invalid: resolvedInvalid,
    required,
    disabled: resolvedDisabled,
    readonly,
  });

  $effect(() => {
    if (headerToggle && headerValue) {
      console.warn(
        '[Field] headerToggle and headerValue are mutually exclusive; rendering headerToggle and ignoring headerValue.',
      );
    }
  });
</script>

{#if labelAs === 'legend'}
  <fieldset
    class="field-root"
    class:is-invalid={resolvedInvalid}
    class:is-disabled={resolvedDisabled}
    class:is-readonly={readonly}
  >
    {#if label}
      <legend id={labelId} class="sr-only">
        {label}{required ? ' required' : ''}
      </legend>
    {/if}

    {#if showHeader && !labelVisuallyHidden}
      <div class="field-header">
        {#if label || (!required && optionalText) || headerToggle}
          <div class="field-label-row">
            {#if label}
              <span class="field-label" aria-hidden="true">
                <span class="field-label-text">{label}</span>
                {#if required}
                  <span class="field-required">*</span>
                {/if}
              </span>
            {/if}

            {#if !required && optionalText}
              <span class="field-optional" aria-hidden="true">{optionalText}</span>
            {/if}

            {#if headerAccessoryMode}
              <div class="field-header-accessories">
                {#if headerAccessoryMode === 'toggle' && headerToggle}
                  <FieldHeaderToggle
                    checked={headerToggle.checked}
                    onChange={headerToggle.onChange}
                    ariaLabel={headerToggle.ariaLabel}
                    disabled={resolvedHeaderToggleDisabled}
                    icon={headerToggle.icon}
                  />
                {:else if headerAccessoryMode === 'value'}
                  <span class="field-header-value">{formattedHeaderValue}</span>
                {/if}
              </div>
            {/if}
          </div>
        {/if}

        {#if description}
          <p id={descriptionId} class="field-description">{description}</p>
        {/if}
      </div>
    {/if}

    <div class="field-control">
      {@render children?.(control)}
    </div>

    {#if error}
      <div class="field-meta">
        {#if error}
          <p id={errorId} class="field-error">{error}</p>
        {/if}
      </div>
    {/if}
  </fieldset>
{:else}
  <div
    class="field-root"
    class:is-invalid={resolvedInvalid}
    class:is-disabled={resolvedDisabled}
    class:is-readonly={readonly}
  >
    {#if showHeader}
      <div class="field-header">
        {#if label || (!required && optionalText) || headerToggle}
          <div class="field-label-row">
            {#if label}
              <svelte:element
                this={labelAs}
                id={labelId}
                class="field-label"
                class:is-visually-hidden={labelVisuallyHidden}
                for={labelAs === 'label' ? resolvedControlId : undefined}
              >
                <span class="field-label-text">{label}</span>
                {#if required}
                  <span class="field-required" aria-hidden="true">*</span>
                  <span class="sr-only">required</span>
                {/if}
              </svelte:element>
            {/if}

            {#if !required && optionalText}
              <span class="field-optional">{optionalText}</span>
            {/if}

            {#if headerAccessoryMode}
              <div class="field-header-accessories">
                {#if headerAccessoryMode === 'toggle' && headerToggle}
                  <FieldHeaderToggle
                    checked={headerToggle.checked}
                    onChange={headerToggle.onChange}
                    ariaLabel={headerToggle.ariaLabel}
                    disabled={resolvedHeaderToggleDisabled}
                    icon={headerToggle.icon}
                  />
                {:else if headerAccessoryMode === 'value'}
                  <span class="field-header-value">{formattedHeaderValue}</span>
                {/if}
              </div>
            {/if}
          </div>
        {/if}

        {#if description}
          <p id={descriptionId} class="field-description">{description}</p>
        {/if}
      </div>
    {/if}

    <div class="field-control">
      {@render children?.(control)}
    </div>

    {#if error}
      <div class="field-meta">
        {#if error}
          <p id={errorId} class="field-error">{error}</p>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .field-root {
    display: flex;
    flex-direction: column;
    gap: 0;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  fieldset.field-root {
    min-inline-size: 0;
  }

  .field-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
  }

  .field-header {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .field-root > .field-control:not(:first-child) {
    margin-top: 0.6rem;
  }

  .field-label {
    display: inline-flex;
    align-items: baseline;
    gap: 0.3rem;
    font-size: 1.2rem;
    font-weight: 500;
    font-family: var(--font-sans);
    color: var(--text);
    line-height: 1.4;
  }

  .field-label.is-visually-hidden {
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

  .field-label-text {
    min-width: 0;
  }

  .field-required {
    color: var(--color-error);
    font-weight: 600;
  }

  .field-optional {
    font-size: 1rem;
    color: var(--text-subtle);
    font-family: var(--font-sans);
    white-space: nowrap;
  }

  .field-header-accessories {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    margin-left: auto;
    flex-shrink: 0;
  }

  .field-control {
    width: 100%;
    min-width: 0;
  }

  .field-header-value {
    color: var(--text-subtle);
    font-family: var(--font-sans);
    font-size: 1.05rem;
    font-variant-numeric: tabular-nums;
    line-height: 1.4;
    text-align: right;
    white-space: nowrap;
  }

  .field-description,
  .field-error {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    line-height: 1.45;
  }

  .field-description {
    color: var(--text-muted);
    max-width: 52rem;
  }

  .field-meta {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    align-items: flex-end;
    text-align: right;
    margin-top: 0.4rem;
  }

  .field-error {
    color: var(--color-error);
  }

  .field-root.is-disabled .field-label,
  .field-root.is-disabled .field-optional,
  .field-root.is-disabled .field-description,
  .field-root.is-disabled .field-header-value {
    color: var(--text-subtle);
  }

  .is-disabled {
    opacity: 0.7;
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
