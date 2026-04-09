<script lang="ts">
  /**
   * Native <input type="range"> with consistent custom thumb/track styling.
   *
   * @component
   * @example
   * <RangeSlider bind:value={hueAngle} min={0} max={360} step={1} />
   * <RangeSlider bind:value={chroma} min={0} max={0.4} step={0.001} orientation="vertical" />
   */

  let {
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    orientation = 'horizontal' as 'horizontal' | 'vertical',
    oninput = null as ((v: number) => void) | null,
    onchange = null as ((v: number) => void) | null,
  }: {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    orientation?: 'horizontal' | 'vertical';
    oninput?: ((v: number) => void) | null;
    onchange?: ((v: number) => void) | null;
  } = $props();

  function handleInput(e: Event) {
    value = parseFloat((e.target as HTMLInputElement).value);
    oninput?.(value);
  }

  function handleChange(e: Event) {
    value = parseFloat((e.target as HTMLInputElement).value);
    onchange?.(value);
  }
</script>

<input
  type="range"
  class="range-slider"
  class:vertical={orientation === 'vertical'}
  {min}
  {max}
  {step}
  {value}
  oninput={handleInput}
  onchange={handleChange}
/>

<style>
  .range-slider {
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    height: 4px;
    background: var(--border);
    border-radius: 2px;
    border: none;
    outline: none;
    flex: 1;
    margin: 0;
    padding: 0;
  }

  /* Webkit: hide the default track so only our background shows */
  .range-slider::-webkit-slider-runnable-track {
    height: 4px;
    background: transparent;
    border: none;
    border-radius: 2px;
  }

  .range-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 14px;
    height: 14px;
    background: var(--accent);
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 1px 3px color-mix(in srgb, var(--gray-900) 12%, transparent);
    cursor: pointer;
    margin-top: -5px; /* center thumb on 4px track */
  }

  /* Firefox: style the track explicitly */
  .range-slider::-moz-range-track {
    height: 4px;
    background: var(--border);
    border: none;
    border-radius: 2px;
  }

  .range-slider::-moz-range-thumb {
    width: 14px;
    height: 14px;
    background: var(--accent);
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 1px 3px color-mix(in srgb, var(--gray-900) 12%, transparent);
    cursor: pointer;
  }

  .range-slider.vertical {
    width: 120px;
    transform: rotate(-90deg);
    transform-origin: center center;
    position: absolute;
    top: 50%;
    left: 50%;
    margin-left: -60px;
    margin-top: -2px;
  }
</style>
