<script lang="ts">
  /**
   * Password input with show/hide toggle and optional length-based strength meter.
   *
   * @component
   * @example
   * <!-- Basic -->
   * <PasswordInput bind:value={pwd} autocomplete="new-password" />
   *
   * <!-- With strength meter -->
   * <PasswordInput bind:value={pwd} strength autocomplete="new-password" />
   *
   * <!-- API key — suppress password managers -->
   * <PasswordInput bind:value={apiKey} ignorePasswordManagers autocomplete="off" />
   */

  export interface StrengthLevel {
    minLength: number;
    label: string;
    color: string;
  }

  const DEFAULT_LEVELS: StrengthLevel[] = [
    { minLength: 0, label: 'Weak', color: 'var(--red-500)' },
    { minLength: 8, label: 'Fair', color: 'var(--yellow-300)' },
    { minLength: 12, label: 'Good', color: 'var(--green-300)' },
    { minLength: 16, label: 'Strong', color: 'var(--green-500)' },
  ];
  const FALLBACK_LEVEL: StrengthLevel = DEFAULT_LEVELS[0] ?? {
    minLength: 0,
    label: 'Weak',
    color: 'var(--red-500)',
  };

  // Unique ID per instance for aria-describedby wiring.
  const meterId = `pw-strength-${Math.random().toString(36).slice(2, 8)}`;

  let {
    value = $bindable(''),
    placeholder = '',
    disabled = false,
    readonly = false,
    invalid = false,
    required = false,
    strength = false,
    strengthLevels = undefined as StrengthLevel[] | undefined,
    ignorePasswordManagers = false,
    autocomplete = 'current-password' as 'current-password' | 'new-password' | 'off',
    oninput = null as ((v: string) => void) | null,
    onchange = null as ((v: string) => void) | null,
    'aria-describedby': describedBy = undefined as string | undefined,
    ...rest
  }: {
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    required?: boolean;
    strength?: boolean;
    strengthLevels?: StrengthLevel[];
    ignorePasswordManagers?: boolean;
    autocomplete?: 'current-password' | 'new-password' | 'off';
    oninput?: ((v: string) => void) | null;
    onchange?: ((v: string) => void) | null;
    'aria-describedby'?: string;
    [key: string]: unknown;
  } = $props();

  // ── State ─────────────────────────────────────────────────────────────────

  let visible = $state(false);
  let isFocused = $state(false);

  // ── Strength ──────────────────────────────────────────────────────────────

  const resolvedLevels = $derived(
    [...(strengthLevels ?? DEFAULT_LEVELS)].sort((a, b) => a.minLength - b.minLength),
  );

  // Index into resolvedLevels for the current value length.
  const currentStrengthIdx = $derived(
    (() => {
      let idx = 0;
      for (let i = 0; i < resolvedLevels.length; i++) {
        const level = resolvedLevels[i];
        if (level && value.length >= level.minLength) idx = i;
      }
      return idx;
    })(),
  );

  const currentLevel = $derived(resolvedLevels[currentStrengthIdx] ?? resolvedLevels[0] ?? FALLBACK_LEVEL);
  const mergedDescribedBy = $derived(
    [describedBy, strength ? meterId : undefined]
      .filter((value): value is string => Boolean(value))
      .join(' ') || undefined,
  );

  // ── Handlers ──────────────────────────────────────────────────────────────

  function handleInput(e: Event) {
    value = (e.target as HTMLInputElement).value;
    oninput?.(value);
  }

  function handleChange(e: Event) {
    value = (e.target as HTMLInputElement).value;
    onchange?.(value);
  }

  // ── Password-manager suppression attributes ────────────────────────────────

  const pmAttrs = $derived(
    ignorePasswordManagers
      ? {
          'data-1p-ignore': 'true',
          'data-lpignore': 'true',
          'data-bwignore': 'true',
          'data-form-type': 'other',
        }
      : {},
  );
</script>

<div
  class="password-input"
  class:is-disabled={disabled}
  class:is-readonly={readonly}
>
  <!-- ── Input field ──────────────────────────────────────────────────────── -->
  <div
    class="password-field"
    class:is-invalid={invalid}
    class:is-focused={isFocused}
  >
    <input
      class="password-value"
      type={visible ? 'text' : 'password'}
      {value}
      {placeholder}
      {disabled}
      readonly={readonly}
      {required}
      {autocomplete}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
      aria-describedby={mergedDescribedBy}
      {...pmAttrs}
      {...rest}
      oninput={handleInput}
      onchange={handleChange}
      onfocus={() => (isFocused = true)}
      onblur={() => (isFocused = false)}
    />

    <button
      class="toggle-btn"
      type="button"
      aria-label={visible ? 'Hide password' : 'Show password'}
      {disabled}
      onclick={() => (visible = !visible)}
      tabindex={disabled ? -1 : 0}
    >
      {#if visible}
        <!-- Eye-off: password is currently visible, click to hide -->
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="2" y1="2" x2="14" y2="14" />
          <path d="M6.5 6.7A2 2 0 0 0 6 8a2 2 0 0 0 2 2c.5 0 1-.2 1.3-.5" />
          <path d="M4.6 4.6C3 5.5 1.8 6.7 1 8c1.7 2.7 4.2 4.5 7 4.5 1.2 0 2.3-.3 3.3-.8" />
          <path d="M10.7 10.5c1.2-.8 2.2-1.9 2.9-3C12 5.8 10.1 4.5 8 4.5c-.6 0-1.2.1-1.7.3" />
        </svg>
      {:else}
        <!-- Eye: password is hidden, click to show -->
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M1 8C2.7 5.3 5.2 3.5 8 3.5S13.3 5.3 15 8c-1.7 2.7-4.2 4.5-7 4.5S2.7 10.7 1 8z" />
          <circle cx="8" cy="8" r="2" />
        </svg>
      {/if}
    </button>
  </div>

  <!-- ── Strength meter ───────────────────────────────────────────────────── -->
  {#if strength}
    <div
      id={meterId}
      class="strength-bar"
      role="meter"
      aria-label="Password strength"
      aria-valuemin={0}
      aria-valuemax={resolvedLevels.length - 1}
      aria-valuenow={currentStrengthIdx}
      aria-valuetext={currentLevel.label}
    >
      <div class="strength-segments">
        {#each resolvedLevels as _, i (i)}
          <div
            class="strength-segment"
            class:is-filled={i <= currentStrengthIdx}
            style:background={i <= currentStrengthIdx ? currentLevel.color : undefined}
          ></div>
        {/each}
      </div>
      <span class="strength-label" style:color={currentLevel.color}>
        {currentLevel.label}
      </span>
    </div>
  {/if}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .password-input {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    width: 100%;
  }

  /* ── Input field ────────────────────────────────────────────────────────── */

  .password-field {
    display: flex;
    align-items: stretch;
    height: 3rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
    transition: border-color 0.1s;
  }

  .password-field.is-focused {
    border-color: var(--accent);
  }

  .password-field.is-invalid {
    border-color: var(--color-error);
  }

  .is-disabled .password-field {
    opacity: 0.5;
  }

  .password-value {
    flex: 1;
    min-width: 0;
    border: none;
    background: none;
    padding: 0.5rem 0.8rem;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    outline: none;
  }

  .password-value:disabled {
    cursor: not-allowed;
  }

  /* ── Toggle button ──────────────────────────────────────────────────────── */

  .toggle-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3rem;
    height: 100%;
    background: none;
    border: none;
    border-left: 1px solid var(--border-control);
    color: var(--text-subtle);
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
  }

  .toggle-btn:hover:not(:disabled) {
    background: var(--bg-hover);
    color: var(--text);
  }

  .toggle-btn:disabled {
    cursor: not-allowed;
  }

  /* ── Strength meter ─────────────────────────────────────────────────────── */

  .strength-bar {
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }

  .strength-segments {
    display: flex;
    flex: 1;
    gap: 0.3rem;
  }

  .strength-segment {
    flex: 1;
    height: 0.3rem;
    border-radius: 0.2rem;
    background: var(--border-light);
    transition: background 0.2s ease;
  }

  .strength-label {
    font-size: 1rem;
    font-family: var(--font-sans);
    white-space: nowrap;
    min-width: 3.8rem;
    text-align: right;
    line-height: 1;
    transition: color 0.2s ease;
  }
</style>
