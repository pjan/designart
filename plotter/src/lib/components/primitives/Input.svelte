<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';

  const CLEARABLE_TYPES = new Set(['text', 'search', 'email', 'url', 'tel']);

  let {
    value = $bindable(''),
    type = 'text' as 'text' | 'search' | 'email' | 'url' | 'tel',
    placeholder = '',
    disabled = false,
    readonly = false,
    invalid = false,
    required = false,
    loading = false,
    clearable = false,
    name = '',
    autocomplete = undefined as HTMLInputAttributes['autocomplete'],
    inputmode = undefined as HTMLInputAttributes['inputmode'],
    maxlength = undefined as number | undefined,
    minlength = undefined as number | undefined,
    pattern = undefined as string | undefined,
    prefixText = '',
    suffixText = '',
    leading = null as Snippet | null,
    trailing = null as Snippet | null,
    oninput = null as ((v: string) => void) | null,
    onchange = null as ((v: string) => void) | null,
    onclear = null as (() => void) | null,
    'aria-describedby': describedBy = undefined as string | undefined,
    ...rest
  }: {
    value?: string;
    type?: 'text' | 'search' | 'email' | 'url' | 'tel';
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    required?: boolean;
    loading?: boolean;
    clearable?: boolean;
    name?: string;
    autocomplete?: HTMLInputAttributes['autocomplete'];
    inputmode?: HTMLInputAttributes['inputmode'];
    maxlength?: number;
    minlength?: number;
    pattern?: string;
    prefixText?: string;
    suffixText?: string;
    leading?: Snippet | null;
    trailing?: Snippet | null;
    oninput?: ((v: string) => void) | null;
    onchange?: ((v: string) => void) | null;
    onclear?: (() => void) | null;
    'aria-describedby'?: string;
    [key: string]: unknown;
  } = $props();

  let inputEl = $state<HTMLInputElement | null>(null);
  let isFocused = $state(false);

  const canClear = $derived(
    clearable &&
      CLEARABLE_TYPES.has(type) &&
      value.length > 0 &&
      !disabled &&
      !readonly &&
      !loading,
  );

  function handleInput(e: Event) {
    value = (e.target as HTMLInputElement).value;
    oninput?.(value);
  }

  function handleChange(e: Event) {
    value = (e.target as HTMLInputElement).value;
    onchange?.(value);
  }

  function handleClear() {
    if (!canClear) return;
    value = '';
    oninput?.(value);
    onchange?.(value);
    onclear?.();
    inputEl?.focus();
  }
</script>

<div class="input-root">
  <div
    class="input-shell"
    class:is-disabled={disabled}
    class:is-readonly={readonly}
    class:is-invalid={invalid}
    class:is-loading={loading}
    class:is-focused={isFocused}
  >
    {#if leading}
      <span class="input-leading">
        {@render leading()}
      </span>
    {/if}

    {#if prefixText}
      <span class="input-prefix">{prefixText}</span>
    {/if}

    <input
      class="input-element"
      bind:this={inputEl}
      bind:value
      {type}
      {placeholder}
      {name}
      {autocomplete}
      {inputmode}
      {maxlength}
      {minlength}
      {pattern}
      disabled={disabled || loading}
      readonly={readonly}
      {required}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
      aria-describedby={describedBy}
      oninput={handleInput}
      onchange={handleChange}
      onfocus={() => (isFocused = true)}
      onblur={() => (isFocused = false)}
      {...rest}
    />

    {#if suffixText}
      <span class="input-suffix">{suffixText}</span>
    {/if}

    <div class="input-actions">
      {#if loading}
        <span class="input-spinner" aria-hidden="true"></span>
      {/if}

      {#if canClear}
        <button
          class="input-action input-clear"
          type="button"
          aria-label="Clear input"
          onclick={handleClear}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
            <line x1="2" y1="2" x2="8" y2="8" />
            <line x1="8" y1="2" x2="2" y2="8" />
          </svg>
        </button>
      {/if}

      {#if trailing}
        <span class="input-trailing">
          {@render trailing()}
        </span>
      {/if}
    </div>
  </div>
</div>

<style>
  .input-root {
    width: 100%;
  }

  .input-shell {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 3rem;
    padding: 0 0.8rem;
    background: var(--bg);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    transition:
      border-color 0.12s ease,
      background 0.12s ease,
      box-shadow 0.12s ease;
    box-sizing: border-box;
  }

  .input-shell.is-focused {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 14%, transparent);
  }

  .input-shell.is-invalid {
    border-color: var(--color-error);
  }

  .input-shell.is-disabled {
    opacity: 0.5;
  }

  .input-shell.is-loading {
    pointer-events: none;
  }

  .input-leading,
  .input-prefix,
  .input-suffix,
  .input-trailing {
    flex-shrink: 0;
  }

  .input-leading,
  .input-prefix,
  .input-suffix,
  .input-trailing {
    color: var(--text-muted);
  }

  .input-prefix,
  .input-suffix {
    font-family: var(--font-sans);
    font-size: 1.05rem;
    white-space: nowrap;
  }

  .input-leading :global(svg),
  .input-trailing :global(svg) {
    display: block;
    width: 1.35rem;
    height: 1.35rem;
  }

  .input-element {
    flex: 1;
    min-width: 0;
    height: calc(3rem - 2px);
    border: none;
    background: transparent;
    padding: 0;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    outline: none;
  }

  .input-element::placeholder {
    color: var(--text-subtle);
  }

  .input-element:disabled {
    cursor: not-allowed;
  }

  .input-actions {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4rem;
    margin-left: auto;
    min-width: fit-content;
  }

  .input-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.9rem;
    height: 1.9rem;
    padding: 0;
    border: none;
    border-radius: 0.5rem;
    background: transparent;
    color: var(--text-subtle);
    cursor: pointer;
    transition:
      background 0.12s ease,
      color 0.12s ease;
  }

  .input-action:hover:not(:disabled) {
    background: var(--bg-hover);
    color: var(--text);
  }

  .input-action:disabled {
    cursor: not-allowed;
  }

  .input-spinner {
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 999px;
    border: 1.5px solid color-mix(in srgb, var(--text-subtle) 28%, transparent);
    border-top-color: var(--accent);
    animation: input-spin 0.8s linear infinite;
    flex-shrink: 0;
  }

  @keyframes input-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
