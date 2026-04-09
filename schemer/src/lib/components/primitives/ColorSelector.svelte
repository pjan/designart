<script lang="ts">
  /**
   * Color swatch + text input row with optional leading/trailing actions.
   *
   * The component manages its own text state internally. The `hex` prop is the
   * canonical color value (always hex). When the user types a color string in
   * any format, `parse` resolves it. On commit (blur/Enter), `onchange` fires
   * with the resolved hex. If `hex` changes externally, text resets to the new hex.
   *
   * In readonly mode, text is a <span> with click-to-copy behaviour.
   *
   * @component
   * @example
   * <ColorSelector hex={bgLight} parse={parseColorToHex} onchange={(h) => bgLight = h}>
   *   {#snippet trailing()}
   *     <button class="picker-btn" onclick={openPicker}>...</button>
   *   {/snippet}
   * </ColorSelector>
   */

  import type { Snippet } from 'svelte';
  import { COPY_TOAST_DURATION_MS } from '$constants';
  import { resolveSwatchHex, validateColorInput } from '../../color-selector-logic.js';

  let {
    hex,
    parse = null as ((s: string) => string | null) | null,
    onchange = null as ((h: string) => void) | null,
    readonly = false,
    placeholder = '',
    invalid: invalidProp = false,
    inline = false,
    leading = null as Snippet | null,
    trailing = null as Snippet | null,
  }: {
    hex: string | null;
    parse?: ((s: string) => string | null) | null;
    onchange?: ((h: string) => void) | null;
    readonly?: boolean;
    placeholder?: string;
    invalid?: boolean;
    inline?: boolean;
    leading?: Snippet | null;
    trailing?: Snippet | null;
  } = $props();

  // Internal text state — tracks what the user has typed.
  let text = $state('');
  let localInvalid = $state(false);
  let copyFeedback = $state(false);
  let prevHex = $state('');

  // When hex changes externally (including first render), reset text.
  $effect(() => {
    if (hex !== prevHex) {
      text = hex ?? '';
      localInvalid = false;
      prevHex = hex ?? '';
    }
  });

  let swatchHex = $derived(resolveSwatchHex(text, hex, parse));

  function handleInput(e: Event) {
    text = (e.target as HTMLInputElement).value;
    const result = validateColorInput(text, parse);
    localInvalid = result.invalid;
  }

  function handleChange(e: Event) {
    text = (e.target as HTMLInputElement).value;
    const result = validateColorInput(text, parse);
    localInvalid = result.invalid;
    if (result.resolvedHex) {
      onchange?.(result.resolvedHex);
    }
  }

  async function copyToClipboard() {
    if (!hex) return;
    await navigator.clipboard.writeText(hex);
    copyFeedback = true;
    setTimeout(() => {
      copyFeedback = false;
    }, COPY_TOAST_DURATION_MS);
  }
</script>

<div class="color-selector" class:inline class:is-invalid={invalidProp || localInvalid}>
  {#if leading}
    {@render leading()}
  {/if}
  <div class="swatch" style="background: {swatchHex ?? 'transparent'}"></div>
  {#if readonly}
    <span
      class="value-input is-readonly"
      onclick={copyToClipboard}
      role="button"
      tabindex="0"
      onkeydown={(e) => e.key === 'Enter' && copyToClipboard()}
    >
      {copyFeedback ? 'copied!' : hex}
    </span>
  {:else}
    <input
      type="text"
      class="value-input"
      value={text}
      {placeholder}
      oninput={handleInput}
      onchange={handleChange}
    />
  {/if}
  {#if trailing}
    {@render trailing()}
  {/if}
</div>

<style>
  .color-selector {
    display: flex;
    align-items: center;
    gap: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
  }

  .color-selector.inline {
    border: none;
    border-radius: 0;
    background: none;
  }

  .color-selector.is-invalid {
    border-color: var(--color-error);
  }

  .swatch {
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    border-right: 1px solid var(--border-control);
  }

  .value-input {
    flex: 1;
    min-width: 0;
    border: none;
    background: none;
    padding: 5px 8px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
    outline: none;
  }

  input.value-input:focus {
    background: var(--bg-hover);
  }

  .value-input.is-readonly {
    cursor: pointer;
  }

  .value-input.is-readonly:hover {
    color: var(--accent);
  }

  .color-selector.is-invalid .value-input {
    color: var(--color-error);
  }
</style>
