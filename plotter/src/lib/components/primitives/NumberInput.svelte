<script lang="ts">
  /**
   * Numeric input with increment/decrement stepper buttons.
   *
   * Accepts free-text entry — commits on blur or Enter, reverts on invalid input.
   * Arrow keys and scroll wheel (when focused) also step the value.
   *
   * @component
   * @example
   * <NumberInput bind:value={count} min={0} max={100} step={1} />
   */

  import { untrack } from 'svelte';
  import { clamp, autoDecimals, applyStep, parseInput, formatValue } from './number-input-logic.js';

  let {
    value = $bindable(0),
    min = -Infinity,
    max = Infinity,
    step = 1,
    decimals = null as number | null,
    fixedDecimals = true,
    showSteppers = true,
    disabled = false,
    oninput = null as ((v: number) => void) | null,
    onchange = null as ((v: number) => void) | null,
    ...rest
  }: {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    decimals?: number | null;
    fixedDecimals?: boolean;
    showSteppers?: boolean;
    disabled?: boolean;
    oninput?: ((v: number) => void) | null;
    onchange?: ((v: number) => void) | null;
    [key: string]: unknown;
  } = $props();

  const resolvedDecimals = $derived(decimals ?? autoDecimals(step));

  function formatDisplay(v: number): string {
    return fixedDecimals ? formatValue(v, resolvedDecimals) : String(v);
  }

  // ── Display text ──────────────────────────────────────────────────────────
  // Tracks what's shown in the input. Stays in sync with `value` when the
  // input is not focused; user edits are kept while typing.

  let displayText = $state(untrack(() => formatDisplay(value)));
  let isFocused = $state(false);
  let prevValue = $state(value);
  let inputEl = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (value !== prevValue) {
      if (!isFocused) displayText = formatDisplay(value);
      prevValue = value;
    }
  });

  // ── Step actions ─────────────────────────────────────────────────────────

  function step_up() {
    value = applyStep(value, step, 1, min, max);
    displayText = formatDisplay(value);
    oninput?.(value);
    onchange?.(value);
    inputEl?.focus();
  }

  function step_down() {
    value = applyStep(value, step, -1, min, max);
    displayText = formatDisplay(value);
    oninput?.(value);
    onchange?.(value);
    inputEl?.focus();
  }

  // ── Text input handlers ───────────────────────────────────────────────────

  function handleInput(e: Event) {
    displayText = (e.target as HTMLInputElement).value;
    const parsed = parseInput(displayText);
    if (parsed !== null) {
      value = clamp(parsed, min, max);
      oninput?.(value);
    }
  }

  function handleChange(e: Event) {
    const text = (e.target as HTMLInputElement).value;
    const parsed = parseInput(text);
    if (parsed !== null) {
      value = clamp(parsed, min, max);
      displayText = formatDisplay(value);
      onchange?.(value);
    } else {
      displayText = formatDisplay(value);
    }
    (e.target as HTMLInputElement).value = displayText;
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      step_up();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      step_down();
    } else if (e.key === 'Enter') {
      handleChange(e);
      (e.target as HTMLInputElement).blur();
    }
  }

  function handleWheel(e: WheelEvent) {
    if (!isFocused) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      step_up();
    } else {
      step_down();
    }
  }
</script>

<div class="number-input" class:is-disabled={disabled}>
  {#if showSteppers}
    <button
      class="stepper-btn decrement"
      tabindex="-1"
      {disabled}
      onclick={step_down}
      aria-label="Decrement"
    >
      <svg width="10" height="10" viewBox="0 0 10 2" fill="currentColor" aria-hidden="true">
        <rect x="0" y="0.5" width="10" height="1" rx="0.5" />
      </svg>
    </button>
  {/if}

  <input
    class="number-value"
    type="text"
    inputmode="decimal"
    value={displayText}
    {disabled}
    bind:this={inputEl}
    oninput={handleInput}
    onchange={handleChange}
    onkeydown={handleKeyDown}
    onwheel={handleWheel}
    onfocus={() => (isFocused = true)}
    onblur={() => (isFocused = false)}
    {...rest}
  />

  {#if showSteppers}
    <button
      class="stepper-btn increment"
      tabindex="-1"
      {disabled}
      onclick={step_up}
      aria-label="Increment"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
        <rect x="4.5" y="0" width="1" height="10" rx="0.5" />
        <rect x="0" y="4.5" width="10" height="1" rx="0.5" />
      </svg>
    </button>
  {/if}
</div>

<style>
  .number-input {
    display: flex;
    align-items: stretch;
    height: 3rem;
    width: 100%;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
  }

  .number-input.is-disabled {
    opacity: 0.5;
  }

  .stepper-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3rem;
    height: 100%;
    background: none;
    border: none;
    color: var(--text-subtle);
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    user-select: none;
  }

  .stepper-btn:hover:not(:disabled) {
    background: var(--bg-hover);
    color: var(--text);
  }

  .stepper-btn:disabled {
    cursor: not-allowed;
  }

  .decrement {
    border-right: 1px solid var(--border-control);
  }

  .increment {
    border-left: 1px solid var(--border-control);
  }

  .number-value {
    flex: 1;
    min-width: 0;
    border: none;
    background: none;
    padding: 0.5rem 0.8rem;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    text-align: right;
    outline: none;
  }

  .number-value:focus {
    background: var(--bg-hover);
  }

  .number-value:disabled {
    cursor: not-allowed;
  }
</style>
