<script lang="ts">
  let {
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    oninput = null as ((v: number) => void) | null,
    onchange = null as ((v: number) => void) | null,
  }: {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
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
    width: 100%;
    height: 4px;
    background: var(--border);
    border-radius: 2px;
    border: none;
    outline: none;
    margin: 0;
    padding: 0;
    display: block;
  }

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
    margin-top: -5px;
  }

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
</style>
