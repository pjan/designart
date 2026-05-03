<script lang="ts">
  /**
   * Fully custom slider with filled track, range mode, marks, vertical orientation,
   * and optional Shift+drag precision mode.
   *
   * Native-range-compatible API: min/max/step/value/oninput/onchange.
   * All new props are optional with sensible defaults.
   *
   * @component
   * @example
   * <!-- Single -->
   * <Slider bind:value={v} min={0} max={100} step={1} />
   *
   * <!-- Range -->
   * <Slider range bind:valueLow={lo} bind:valueHigh={hi} min={0} max={100} />
   *
   * <!-- Track variant (like GradientSlider) with gradient -->
   * <Slider bind:value={v} variant="track" gradient={gradientCss} />
   */

  import {
    clamp,
    autoDecimals,
    pointerToValue,
    fillPercent,
    trackFillStyle,
  } from './slider-logic.js';
  import NumberInput from './NumberInput.svelte';

  interface Mark {
    value: number;
    label?: string;
  }

  let {
    // ── Core native-range-compatible API ────────────────────────────────────
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    oninput = null as ((v: number) => void) | null,
    onchange = null as ((v: number) => void) | null,
    // ── Range mode ──────────────────────────────────────────────────────────
    range = false,
    valueLow = $bindable(0),
    valueHigh = $bindable(100),
    oninputRange = null as ((low: number, high: number) => void) | null,
    onchangeRange = null as ((low: number, high: number) => void) | null,
    // ── Appearance ──────────────────────────────────────────────────────────
    variant = 'line' as 'line' | 'track',
    gradient = '',
    // ── Layout ──────────────────────────────────────────────────────────────
    orientation = 'horizontal' as 'horizontal' | 'vertical',
    // ── Interaction ─────────────────────────────────────────────────────────
    disabled = false,
    precision = false,
    numericInput = false,
    origin = 'start' as 'start' | 'center' | 'end',
    invalid = false,
    // ── Marks ───────────────────────────────────────────────────────────────
    marks = undefined as Mark[] | undefined,
    // ── Size ────────────────────────────────────────────────────────────────
    thumbSize = 18,
    trackSize = undefined as number | undefined,
    ...rest
  }: {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    oninput?: ((v: number) => void) | null;
    onchange?: ((v: number) => void) | null;
    range?: boolean;
    valueLow?: number;
    valueHigh?: number;
    oninputRange?: ((low: number, high: number) => void) | null;
    onchangeRange?: ((low: number, high: number) => void) | null;
    variant?: 'line' | 'track';
    gradient?: string;
    orientation?: 'horizontal' | 'vertical';
    disabled?: boolean;
    precision?: boolean;
    numericInput?: boolean;
    origin?: 'start' | 'center' | 'end';
    invalid?: boolean;
    marks?: Mark[];
    thumbSize?: number;
    trackSize?: number;
    [key: string]: unknown;
  } = $props();

  // ── Computed ───────────────────────────────────────────────────────────────

  const isVertical = $derived(orientation === 'vertical');
  const resolvedDecimals = $derived(autoDecimals(step));
  const showNumericInput = $derived(numericInput && !range && !isVertical);
  // When trackSize is not specified, use the variant-appropriate default.
  const resolvedTrackSize = $derived(trackSize ?? (variant === 'line' ? 2 : 20));

  // Track background (gradient or fill)
  const trackBg = $derived(
    trackFillStyle(range, value, valueLow, valueHigh, min, max, gradient, orientation, origin),
  );

  // Thumb position — uses thumbSize so the calc() offset stays correct when size changes.
  function pos(v: number): string {
    const ratio = max === min ? 0 : (v - min) / (max - min);
    const r = thumbSize / 2;
    return `calc(${r}px + ${ratio} * (100% - ${thumbSize}px))`;
  }

  const singlePos = $derived(isVertical ? pos(max + min - value) : pos(value));
  const lowPos = $derived(isVertical ? pos(max + min - valueLow) : pos(valueLow));
  const highPos = $derived(isVertical ? pos(max + min - valueHigh) : pos(valueHigh));

  // Mark positions
  function markPos(markValue: number): string {
    const pct = fillPercent(markValue, min, max);
    return isVertical ? `${100 - pct}%` : `${pct}%`;
  }

  // ── Numeric input mode ────────────────────────────────────────────────────

  const defaultValue = value;
  let isNumericMode = $state(false);

  function emitSingle(next: number) {
    value = clamp(next, min, max);
    oninput?.(value);
    onchange?.(value);
  }

  function resetToDefault() {
    if (disabled || range) return;
    emitSingle(defaultValue);
  }

  function enterNumericMode() {
    if (disabled || !showNumericInput) return;
    isNumericMode = true;
  }

  function exitNumericMode() {
    isNumericMode = false;
  }

  // ── Pointer handling ───────────────────────────────────────────────────────

  let trackEl = $state<HTMLDivElement | null>(null);
  let dragging = $state(false);
  let activeDrag = $state<'single' | 'low' | 'high'>('single');
  let prevCoord = $state(0);

  function coord(e: PointerEvent): number {
    return isVertical ? e.clientY : e.clientX;
  }

  function valueFromPointer(e: PointerEvent): number {
    if (!trackEl) return value;
    const rect = trackEl.getBoundingClientRect();
    if (isVertical) {
      // Invert: top = max, bottom = min
      const inv = rect.top + rect.height - (e.clientY - rect.top);
      return pointerToValue(inv, rect.top, rect.height, min, max, step);
    }
    return pointerToValue(e.clientX, rect.left, rect.width, min, max, step);
  }

  function roundToStep(v: number): number {
    const factor = Math.pow(10, resolvedDecimals);
    return Math.round(v * factor) / factor;
  }

  function applyValue(newVal: number, isRelease: boolean) {
    if (activeDrag === 'low') {
      valueLow = clamp(newVal, min, valueHigh);
      if (isRelease) onchangeRange?.(valueLow, valueHigh);
      else oninputRange?.(valueLow, valueHigh);
    } else if (activeDrag === 'high') {
      valueHigh = clamp(newVal, valueLow, max);
      if (isRelease) onchangeRange?.(valueLow, valueHigh);
      else oninputRange?.(valueLow, valueHigh);
    } else {
      value = clamp(newVal, min, max);
      if (isRelease) onchange?.(value);
      else oninput?.(value);
    }
  }

  function handlePointerDown(e: PointerEvent) {
    if (disabled) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    prevCoord = coord(e);

    if (range) {
      const v = valueFromPointer(e);
      const dLow = Math.abs(v - valueLow);
      const dHigh = Math.abs(v - valueHigh);
      activeDrag = dLow <= dHigh ? 'low' : 'high';
    } else {
      activeDrag = 'single';
    }

    if (!precision || !e.shiftKey) {
      applyValue(valueFromPointer(e), false);
    }
  }

  function handlePointerMove(e: PointerEvent) {
    if (!dragging) return;

    if (precision && e.shiftKey) {
      const c = coord(e);
      const delta = c - prevCoord;
      prevCoord = c;
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      const size = isVertical ? rect.height : rect.width;
      const raw = (delta / size) * (max - min);
      const scaled = (isVertical ? -raw : raw) / 10;
      const current =
        activeDrag === 'low' ? valueLow : activeDrag === 'high' ? valueHigh : value;
      applyValue(roundToStep(current + scaled), false);
    } else {
      prevCoord = coord(e);
      applyValue(valueFromPointer(e), false);
    }
  }

  function handlePointerUp() {
    if (!dragging) return;
    dragging = false;
    const current =
      activeDrag === 'low' ? valueLow : activeDrag === 'high' ? valueHigh : value;
    applyValue(current, true);
  }

  function handleLostCapture() {
    dragging = false;
  }

  // ── Keyboard handling (single mode — on track) ────────────────────────────

  function handleTrackKeyDown(e: KeyboardEvent) {
    if (disabled || range) return;
    const s = step * (e.shiftKey ? 10 : 1);
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      value = clamp(roundToStep(value + s), min, max);
      oninput?.(value);
      onchange?.(value);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      value = clamp(roundToStep(value - s), min, max);
      oninput?.(value);
      onchange?.(value);
    }
  }

  function handleTrackDoubleClick(e: MouseEvent) {
    if (disabled || range) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest('.slider-thumb')) return;
    resetToDefault();
  }

  // ── Keyboard handling (range mode — on each thumb) ────────────────────────

  function handleThumbKeyDown(e: KeyboardEvent, thumb: 'low' | 'high') {
    if (disabled) return;
    const s = step * (e.shiftKey ? 10 : 1);
    const isInc = e.key === 'ArrowRight' || e.key === 'ArrowUp';
    const isDec = e.key === 'ArrowLeft' || e.key === 'ArrowDown';
    if (!isInc && !isDec) return;
    e.preventDefault();
    const dir = isInc ? 1 : -1;
    if (thumb === 'low') {
      valueLow = clamp(roundToStep(valueLow + dir * s), min, valueHigh);
    } else {
      valueHigh = clamp(roundToStep(valueHigh + dir * s), valueLow, max);
    }
    oninputRange?.(valueLow, valueHigh);
    onchangeRange?.(valueLow, valueHigh);
  }
</script>

<div
  class="slider"
  class:is-line={variant === 'line'}
  class:is-track={variant === 'track'}
  class:is-range={range}
  class:is-vertical={isVertical}
  class:is-disabled={disabled}
  class:is-invalid={invalid}
  style:--thumb-size="{thumbSize / 10}rem"
  style:--track-size="{resolvedTrackSize / 10}rem"
>
  {#if showNumericInput && isNumericMode}
    <div class="slider-numeric-row">
      <NumberInput
        bind:value
        {min}
        {max}
        {step}
        fixedDecimals={false}
        showSteppers={false}
        disabled={disabled || undefined}
        aria-invalid={invalid || undefined}
        {oninput}
        {onchange}
        {...rest}
      />
      <button
        type="button"
        class="slider-mode-button slider-input-toggle"
        aria-label="Show slider input"
        disabled={disabled}
        onclick={exitNumericMode}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M16 6h-3.6c-.7-1.2-2-2-3.4-2s-2.8.8-3.4 2H0v4h5.6c.7 1.2 2 2 3.4 2s2.8-.8 3.4-2H16V6zM1 9V7h4.1C5 7.3 5 7.7 5 8s0 .7.1 1H1zm8 2c-1.7 0-3-1.3-3-3s1.3-3 3-3 3 1.3 3 3c0 1.7-1.3 3-3 3z" />
        </svg>
      </button>
    </div>
  {:else}
    <div class="slider-control-row">
      <!-- ── Track ──────────────────────────────────────────────────────────── -->
      <div
        class="slider-track"
        bind:this={trackEl}
        style:background-image={variant === 'track' ? trackBg : 'none'}
        style:--track-bg={variant === 'line' ? trackBg : 'none'}
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onlostpointercapture={handleLostCapture}
        onkeydown={handleTrackKeyDown}
        ondblclick={handleTrackDoubleClick}
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={range ? valueLow : value}
        aria-orientation={orientation}
        aria-disabled={disabled || undefined}
        aria-invalid={invalid || undefined}
        tabindex={disabled || range ? -1 : 0}
        {...rest}
      >
        {#if range}
          <!-- Low thumb -->
          <div
            class="slider-thumb thumb-low"
            style:left={isVertical ? '50%' : lowPos}
            style:top={isVertical ? lowPos : '50%'}
            role="slider"
            aria-label="Minimum"
            aria-valuemin={min}
            aria-valuemax={valueHigh}
            aria-valuenow={valueLow}
            aria-orientation={orientation}
            tabindex={disabled ? -1 : 0}
            onkeydown={(e) => handleThumbKeyDown(e, 'low')}
          >
            <div class="slider-thumb-dot"></div>
          </div>

          <!-- High thumb -->
          <div
            class="slider-thumb thumb-high"
            style:left={isVertical ? '50%' : highPos}
            style:top={isVertical ? highPos : '50%'}
            role="slider"
            aria-label="Maximum"
            aria-valuemin={valueLow}
            aria-valuemax={max}
            aria-valuenow={valueHigh}
            aria-orientation={orientation}
            tabindex={disabled ? -1 : 0}
            onkeydown={(e) => handleThumbKeyDown(e, 'high')}
          >
            <div class="slider-thumb-dot"></div>
          </div>
        {:else}
          <!-- Single thumb -->
          <div
            class="slider-thumb"
            style:left={isVertical ? '50%' : singlePos}
            style:top={isVertical ? singlePos : '50%'}
          >
            <div class="slider-thumb-dot"></div>
          </div>
        {/if}
      </div>

      {#if showNumericInput}
        <button
          type="button"
          class="slider-mode-button slider-numeric-toggle"
          aria-label="Edit value as number"
          disabled={disabled}
          onclick={enterNumericMode}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7v5h1.5a.5.5 0 0 1 0 1h-4a.5.5 0 0 1 0-1H6V7H4v.5a.5.5 0 0 1-1 0v-1a.5.5 0 0 1 .5-.5h6a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-1 0V7H7zm5.5 0a.5.5 0 0 1 0-1h6A2.5 2.5 0 0 1 21 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-12A2.5 2.5 0 0 1 4 16.5v-1a.5.5 0 0 1 1 0v1A1.5 1.5 0 0 0 6.5 18h12a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 7h-6z" />
          </svg>
        </button>
      {/if}
    </div>
  {/if}

  <!-- ── Marks ──────────────────────────────────────────────────────────── -->
  {#if !isNumericMode && marks && marks.length > 0}
    <div class="slider-marks">
      {#each marks as mark (mark.value)}
        <div
          class="slider-mark"
          style:left={isVertical ? undefined : markPos(mark.value)}
          style:top={isVertical ? markPos(mark.value) : undefined}
        >
          <div class="mark-dot"></div>
          {#if mark.label}
            <span class="mark-label">{mark.label}</span>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .slider {
    display: flex;
    flex-direction: column;
    gap: 0;
    width: 100%;
    position: relative;
  }

  .slider.is-vertical {
    flex-direction: row;
    width: auto;
    height: 100%;
    align-items: stretch;
  }

  .slider-control-row,
  .slider-numeric-row {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 3rem;
  }

  .is-vertical .slider-control-row {
    width: auto;
    height: 100%;
  }

  .slider-control-row .slider-track {
    flex: 1 1 auto;
    min-width: 0;
  }

  .is-vertical .slider-control-row .slider-track {
    flex: 0 0 auto;
  }

  .slider-mode-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 2.4rem;
    height: 2.4rem;
    padding: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--text-muted);
    cursor: pointer;
    transition:
      background 0.15s,
      border-color 0.15s,
      color 0.15s;
  }

  .slider-mode-button:hover {
    background: var(--bg-hover);
    border-color: var(--text-subtle);
    color: var(--text);
  }

  .slider-mode-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .slider-mode-button svg {
    display: block;
    width: 1.4rem;
    height: 1.4rem;
    fill: currentColor;
  }

  .slider-numeric-row :global(.number-input) {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* ── Track ──────────────────────────────────────────────────────────────── */

  .slider-track {
    position: relative;
    cursor: pointer;
    touch-action: none;
    background-origin: border-box;
    background-clip: border-box;
    outline: none;
  }

  /* Line variant (default) — track div is thumb-height for a full hit area;
     the visual line is drawn by ::before using CSS custom properties. */
  .is-line .slider-track {
    height: var(--thumb-size);
    background: transparent;
  }

  .is-line .slider-track::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: var(--track-size);
    transform: translateY(-50%);
    border-radius: calc(var(--track-size) / 2);
    background-image: var(--track-bg);
    pointer-events: none;
  }

  .is-line.is-vertical .slider-track {
    width: var(--thumb-size);
    height: 100%;
    background: transparent;
  }

  .is-line.is-vertical .slider-track::before {
    top: 0;
    bottom: 0;
    left: 50%;
    right: auto;
    width: var(--track-size);
    height: auto;
    transform: translateX(-50%);
  }

  /* Track variant */
  .is-track .slider-track {
    height: var(--track-size);
    border-radius: calc(var(--track-size) / 2);
    border: 1px solid color-mix(in srgb, var(--gray-900) 8%, transparent);
    background-color: var(--border-light);
  }

  .is-track.is-vertical .slider-track {
    width: var(--track-size);
    height: 100%;
  }

  .slider.is-disabled .slider-track {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .slider.is-invalid .slider-track {
    box-shadow: 0 0 0 1px var(--color-error);
  }

  /* ── Thumb ──────────────────────────────────────────────────────────────── */

  .slider-thumb {
    position: absolute;
    transform: translate(-50%, -50%);
    width: var(--thumb-size);
    height: var(--thumb-size);
    pointer-events: auto;
    cursor: pointer;
  }

  /* Range mode: thumbs are focusable — restore pointer events for keyboard */
  .is-range .slider-thumb {
    pointer-events: auto;
    cursor: grab;
    outline: none;
  }

  .is-range .slider-thumb:focus-visible .slider-thumb-dot {
    box-shadow:
      0 0 0 0.2rem var(--bg),
      0 0 0 0.4rem var(--accent);
  }

  /* Line variant thumb: hollow circle with accent border */
  .is-line .slider-thumb-dot {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: var(--bg);
    border: 2px solid var(--accent);
    box-shadow:
      0 0 0 0.1rem color-mix(in srgb, var(--gray-900) 15%, transparent),
      0 0.1rem 0.3rem color-mix(in srgb, var(--gray-900) 12%, transparent);
  }

  /* Track variant thumb: solid dot (GradientSlider style) */
  .is-track .slider-thumb-dot {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    background: var(--gray-400);
    border: 2.5px solid white;
    box-shadow:
      0 0 0 0.1rem color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 0.1rem 0.3rem color-mix(in srgb, var(--gray-900) 12%, transparent);
  }

  /* Focus ring for single-mode track keyboard navigation */
  .slider-track:focus-visible {
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--accent);
    border-radius: 0.2rem;
  }

  /* ── Marks ──────────────────────────────────────────────────────────────── */

  .slider-marks {
    position: relative;
    height: 1.6rem;
    margin-top: 0.4rem;
  }

  .is-vertical .slider-marks {
    width: 1.6rem;
    height: 100%;
    margin-top: 0;
    margin-left: 0.4rem;
  }

  .slider-mark {
    position: absolute;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
  }

  .is-vertical .slider-mark {
    transform: translateY(-50%);
    flex-direction: row;
    left: 0;
  }

  .mark-dot {
    width: 0.3rem;
    height: 0.3rem;
    border-radius: 50%;
    background: var(--border-control);
    flex-shrink: 0;
  }

  .mark-label {
    font-size: 0.9rem;
    font-family: var(--font-sans);
    color: var(--text-muted);
    white-space: nowrap;
    line-height: 1;
  }
</style>
