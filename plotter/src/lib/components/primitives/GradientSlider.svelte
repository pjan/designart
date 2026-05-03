<script lang="ts">
  /**
   * Custom slider with a CSS gradient track, positioned thumb, and numeric input.
   * No native range input — fully custom pointer event handling.
   *
   * @component
   * @example
   * <GradientSlider label="Lightness" min={0} max={100} value={50} step={0.5}
   *   gradient="linear-gradient(to right, black, white)" thumbColor="#808080"
   *   onchange={(v) => lightness = v} onrelease={(v) => commit(v)} />
   */

  import {
    clamp,
    autoDecimals,
    thumbPosition,
    pointerToValue,
  } from '$color/ui/gradient-slider-logic.js';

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

  const resolvedDecimals = $derived(decimals ?? autoDecimals(step));
  const clampedValue = $derived(clamp(value, min, max));
  const thumbLeft = $derived(thumbPosition(clampedValue, min, max));
  const displayValue = $derived(clampedValue.toFixed(resolvedDecimals));

  let trackEl = $state<HTMLDivElement | null>(null);
  let dragging = $state(false);

  function handlePointerDown(e: PointerEvent) {
    e.preventDefault();
    if (!trackEl) return;
    trackEl.setPointerCapture(e.pointerId);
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
    if (!trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const newVal = pointerToValue(e.clientX, rect.left, rect.width, min, max, step);
    if (newVal !== value) {
      value = newVal;
      onchange?.(value);
    }
  }

  function handleNumberInput(e: Event) {
    const v = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(v)) {
      value = clamp(v, min, max);
      onchange?.(value);
    }
  }

  function handleNumberChange(e: Event) {
    const v = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(v)) {
      value = clamp(v, min, max);
      onrelease?.(value);
    }
  }
</script>

<div class="gradient-slider">
  <div class="slider-header">
    <span class="slider-label">{label}</span>
    <input
      class="slider-number"
      type="number"
      {min}
      {max}
      {step}
      value={displayValue}
      oninput={handleNumberInput}
      onchange={handleNumberChange}
    />
  </div>
  <div
    class="slider-track"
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
    <div class="slider-thumb" style:left={thumbLeft}>
      <div class="slider-thumb-dot" style:background-color={thumbColor}></div>
    </div>
  </div>
</div>

<style>
  .gradient-slider {
    margin-bottom: 1rem;
  }

  .slider-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.4rem;
  }

  .slider-label {
    font-size: 1.2rem;
    font-weight: 500;
    color: var(--text);
  }

  .slider-number {
    width: 6.4rem;
    padding: 0.3rem 0.6rem;
    border: 1px solid var(--border-control);
    border-radius: 0.4rem;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    text-align: right;
    background: var(--bg);
    outline: none;
    appearance: textfield;
    -moz-appearance: textfield;
  }

  .slider-number::-webkit-inner-spin-button,
  .slider-number::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .slider-number:focus {
    border-color: var(--accent);
  }

  .slider-track {
    position: relative;
    height: 2rem;
    border-radius: 1rem;
    cursor: pointer;
    background-color: var(--border-light);
    background-origin: border-box;
    background-clip: border-box;
    touch-action: none;
    border: 1px solid color-mix(in srgb, var(--gray-900) 8%, transparent);
  }

  .slider-thumb {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 1.8rem;
    height: 1.8rem;
    pointer-events: none;
  }

  .slider-thumb-dot {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow:
      0 0 0 0.1rem color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 0.1rem 0.3rem color-mix(in srgb, var(--gray-900) 12%, transparent);
    background: var(--gray-400);
  }
</style>
