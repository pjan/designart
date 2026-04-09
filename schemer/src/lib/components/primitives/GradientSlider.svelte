<script lang="ts">
  /**
   * Custom slider with a CSS gradient track, positioned thumb, and numeric input.
   * No native range input — fully custom pointer event handling.
   *
   * @component
   * @example
   * <GradientSlider label="Lightness" min={0} max={100} bind:value step={0.5}
   *   gradient="linear-gradient(to right, black, white)" thumbColor="#808080" />
   */

  import {
    clamp,
    autoDecimals,
    thumbPosition,
    pointerToValue,
  } from '../../gradient-slider-logic.js';

  let {
    label = '',
    min = 0,
    max = 1,
    step = 0.01,
    value = $bindable(0),
    gradient = '',
    thumbColor = '',
    decimals = null as number | null,
    onchange = null as ((v: number) => void) | null,
    onrelease = null as ((v: number) => void) | null,
  }: {
    label?: string;
    min?: number;
    max?: number;
    step?: number;
    value?: number;
    gradient?: string;
    thumbColor?: string;
    decimals?: number | null;
    onchange?: ((v: number) => void) | null;
    onrelease?: ((v: number) => void) | null;
  } = $props();

  let resolvedDecimals = $derived(decimals ?? autoDecimals(step));
  let clampedValue = $derived(clamp(value, min, max));
  let thumbLeft = $derived(thumbPosition(clampedValue, min, max));
  let displayValue = $derived(clampedValue.toFixed(resolvedDecimals));

  let trackEl = $state<HTMLDivElement | null>(null);
  let dragging = $state(false);

  function handlePointerDown(e: PointerEvent) {
    e.preventDefault();
    trackEl!.setPointerCapture(e.pointerId);
    dragging = true;
    updateFromPointer(e);
  }

  function handlePointerMove(e: PointerEvent) {
    if (!dragging) return;
    updateFromPointer(e);
  }

  function handlePointerUp() {
    if (!dragging) return;
    dragging = false;
    onrelease?.(value);
  }

  function handleLostCapture() {
    if (dragging) {
      dragging = false;
      onrelease?.(value);
    }
  }

  function updateFromPointer(e: PointerEvent) {
    const rect = trackEl!.getBoundingClientRect();
    const newVal = pointerToValue(e.clientX, rect.left, rect.width, min, max, step);
    if (newVal !== value) {
      value = newVal;
      onchange?.(value);
    }
  }

  function handleInputInput(e: Event) {
    const v = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(v)) {
      value = clamp(v, min, max);
      onchange?.(value);
    }
  }

  function handleInputChange(e: Event) {
    const v = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(v)) {
      value = clamp(v, min, max);
      onrelease?.(value);
    }
  }
</script>

<div class="gradient-slider">
  <div class="header">
    <span class="label">{label}</span>
    <input
      class="value-input"
      type="number"
      {min}
      {max}
      {step}
      value={displayValue}
      oninput={handleInputInput}
      onchange={handleInputChange}
    />
  </div>
  <div
    class="track"
    style:background-image={gradient}
    bind:this={trackEl}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onlostpointercapture={handleLostCapture}
    role="slider"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={clampedValue}
    tabindex="0"
  >
    <div class="thumb" style="left: {thumbLeft}">
      <div class="thumb-dot" style:background-color={thumbColor}></div>
    </div>
  </div>
</div>

<style>
  .gradient-slider {
    margin-bottom: 10px;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .label {
    font-size: 12px;
    font-weight: 500;
    color: var(--text);
  }

  .value-input {
    width: 64px;
    padding: 3px 6px;
    border: 1px solid var(--border-control);
    border-radius: 4px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
    text-align: right;
    background: var(--bg);
    outline: none;
    appearance: textfield;
    -moz-appearance: textfield;
  }

  .value-input::-webkit-inner-spin-button,
  .value-input::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .value-input:focus {
    border-color: var(--accent);
  }

  .track {
    position: relative;
    height: 20px;
    border-radius: 10px;
    cursor: pointer;
    background-color: var(--border-light);
    background-origin: border-box;
    background-clip: border-box;
    touch-action: none;
    border: 1px solid color-mix(in srgb, var(--gray-900) 8%, transparent);
  }

  .thumb {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 18px;
    height: 18px;
    pointer-events: none;
  }

  .thumb-dot {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 1px 3px color-mix(in srgb, var(--gray-900) 12%, transparent);
    background: var(--gray-400);
  }
</style>
