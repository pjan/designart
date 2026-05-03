<script lang="ts">
  /**
   * Color swatch + text input row with optional built-in picker and eyedropper buttons.
   *
   * The component manages its own text state internally. The `hex` prop is the
   * canonical color value (always hex). When the user types a color string in
   * any format, `parse` resolves it. On commit (blur/Enter), `onchange` fires
   * with the resolved hex. If `hex` changes externally, text resets to the new hex.
   *
   * In readonly mode, text is a <span> with click-to-copy behaviour.
   *
   * Built-in buttons (opt-in via props):
   *   picker     — sliders icon, opens a ColorInput popover for manual color adjustment
   *   eyedropper — crosshair icon, uses the native EyeDropper API to pick any on-screen color
   *                (renders disabled when the browser does not support EyeDropper)
   *
   * When multiple pickers need to coordinate (only one open at a time), pass a
   * shared coordinator created with createPickerCoordinator() from picker-coordinator.ts.
   *
   * Custom trailing actions can still be added via the `trailing` snippet alongside
   * or instead of the built-in buttons.
   *
   * @component
   * @example
   * <ColorSelector
   *   hex={color} parse={parseColorToHex} onchange={(h) => color = h}
   *   picker eyedropper format="oklch" {coordinator}
   * />
   */

  import { untrack, type Snippet } from 'svelte';
  import { resolveSwatchHex, validateColorInput } from '$color/ui/color-selector-logic.js';
  import ColorInput from './ColorInput.svelte';
  import type { PickerHandle } from './picker-coordinator.js';

  type PickerCoordinator = { register(closeFn: () => void): PickerHandle };

  const COPY_TOAST_MS = 1200;

  let {
    hex,
    parse = null as ((s: string) => string | null) | null,
    onchange = null as ((h: string) => void) | null,
    readonly = false,
    placeholder = '',
    invalid: invalidProp = false,
    inline = false,
    picker = false,
    eyedropper = false,
    format = 'OKLCH',
    coordinator = undefined as PickerCoordinator | undefined,
    leading = null as Snippet | null,
    trailing = null as Snippet | null,
    ...rest
  }: {
    hex: string | null;
    parse?: ((s: string) => string | null) | null;
    onchange?: ((h: string) => void) | null;
    readonly?: boolean;
    placeholder?: string;
    invalid?: boolean;
    inline?: boolean;
    picker?: boolean;
    eyedropper?: boolean;
    format?: string;
    coordinator?: PickerCoordinator;
    leading?: Snippet | null;
    trailing?: Snippet | null;
    [key: string]: unknown;
  } = $props();

  // ── Text / validation state ──────────────────────────────────────────────

  let text = $state('');
  let localInvalid = $state(false);
  let copyFeedback = $state(false);
  let prevHex = $state('');

  $effect(() => {
    if (hex !== prevHex) {
      text = hex ?? '';
      localInvalid = false;
      prevHex = hex ?? '';
    }
  });

  const swatchHex = $derived(resolveSwatchHex(text, hex, parse));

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
    }, COPY_TOAST_MS);
  }

  // ── Picker (overlay) ─────────────────────────────────────────────────────

  let colorInputEl = $state<ColorInput | null>(null);
  let pickerBtnEl = $state<HTMLButtonElement | null>(null);

  // Register with the coordinator using a closure so colorInputEl is resolved
  // at call time (after bind:this has been set). untrack tells Svelte this is
  // an intentional one-time capture — coordinator is not expected to change.
  const pickerHandle: PickerHandle | undefined = untrack(() =>
    coordinator?.register(() => colorInputEl?.close()),
  );

  function openPicker() {
    pickerHandle?.open();
    if (!pickerBtnEl) return;
    colorInputEl?.open(pickerBtnEl);
  }

  // ── Eyedropper ───────────────────────────────────────────────────────────

  // Evaluated at component creation — EyeDropper availability doesn't change mid-session.
  const eyedropperSupported = typeof window !== 'undefined' && 'EyeDropper' in window;

  async function activateEyedropper() {
    if (!eyedropperSupported) return;
    try {
      type EyeDropperAPI = { open(): Promise<{ sRGBHex: string }> };
      const dropper = new (
        window as unknown as { EyeDropper: new () => EyeDropperAPI }
      ).EyeDropper();
      const result = await dropper.open();
      onchange?.(result.sRGBHex);
    } catch {
      // User cancelled or browser denied — no action needed.
    }
  }
</script>

<!-- Internal ColorInput — rendered outside the row so it portals to document.body -->
{#if picker}
  <ColorInput
    bind:this={colorInputEl}
    hex={hex ?? '#808080'}
    {format}
    onchange={(h) => onchange?.(h)}
    onclose={() => pickerHandle?.close()}
  />
{/if}

<div
  class="color-selector"
  class:is-invalid={invalidProp || localInvalid}
  class:is-inline={inline}
  role="group"
  {...rest}
>
  {#if leading}
    {@render leading()}
  {/if}

  <div class="color-swatch" style="background: {swatchHex ?? 'transparent'}"></div>

  {#if readonly}
    <span
      class="color-string"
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
      class="color-string"
      value={text}
      {placeholder}
      oninput={handleInput}
      onchange={handleChange}
    />
  {/if}

  {#if eyedropper}
    <button
      class="btn-eyedropper"
      title="Pick color from screen"
      disabled={!eyedropperSupported}
      onclick={activateEyedropper}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
      >
        <circle cx="8" cy="8" r="3" />
        <line x1="8" y1="1" x2="8" y2="4" />
        <line x1="8" y1="12" x2="8" y2="15" />
        <line x1="1" y1="8" x2="4" y2="8" />
        <line x1="12" y1="8" x2="15" y2="8" />
      </svg>
    </button>
  {/if}

  {#if picker}
    <button
      class="btn-picker"
      title="Open color picker"
      bind:this={pickerBtnEl}
      onclick={openPicker}
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path
          fill-rule="evenodd"
          d="M2.2 3C2.6 1.9 3.7 1 5 1c1.7 0 3 1.3 3 3S6.7 7 5 7c-1.3 0-2.4-.9-2.8-2H1c-.6 0-1-.4-1-1s.4-1 1-1h1.2zM11 3h4c.6 0 1 .4 1 1s-.4 1-1 1h-4c-.6 0-1-.4-1-1s.4-1 1-1zM1 13h4c.6 0 1-.4 1-1s-.4-1-1-1H1c-.6 0-1 .4-1 1s.4 1 1 1zm13-2h1c.6 0 1 .4 1 1s-.4 1-1 1h-1.2c-.4 1.1-1.5 2-2.8 2-1.7 0-3-1.3-3-3s1.3-3 3-3c1.3 0 2.4.8 2.8 2h.2z"
          clip-rule="evenodd"
        />
      </svg>
    </button>
  {/if}

  {#if trailing}
    {@render trailing()}
  {/if}
</div>

<style>
  .color-selector {
    display: flex;
    align-items: stretch;
    height: 3rem;
    gap: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
  }

  .color-selector.is-inline {
    border: none;
    border-radius: 0;
    background: none;
  }

  .color-selector.is-invalid {
    border-color: var(--color-error);
  }

  .color-swatch {
    width: 3rem;
    height: 100%;
    flex-shrink: 0;
    border-right: 1px solid var(--border-control);
  }

  .color-string {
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

  input.color-string:focus {
    background: var(--bg-hover);
  }

  span.color-string {
    cursor: pointer;
  }

  span.color-string:hover {
    color: var(--accent);
  }

  .color-selector.is-invalid .color-string {
    color: var(--color-error);
  }

  .btn-eyedropper,
  .btn-picker {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 3.2rem;
    height: 100%;
    background: none;
    border: none;
    border-left: 1px solid var(--border-control);
    color: var(--text-subtle);
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
  }

  .btn-eyedropper:hover,
  .btn-picker:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  .btn-eyedropper:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .btn-eyedropper:disabled:hover {
    background: none;
    color: var(--text-subtle);
  }
</style>
