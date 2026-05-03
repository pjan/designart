<script lang="ts">
  /**
   * Color picker popover with 6 format modes (OKLCH, HEX, RGB, HSL, LCH, LAB).
   *
   * Opens as a fixed-position popover portaled to document.body.
   * Internal state is OKLCH; converts to/from display format on the fly.
   *
   * API:
   *   Props: hex, format, onchange(hex), onclose()
   *   Methods (via bind:this): open(anchorElement), close()
   *
   * When multiple pickers can be open simultaneously, use createPickerCoordinator()
   * from picker-coordinator.ts to ensure only one is visible at a time.
   *
   * @component
   * @example
   * <ColorInput bind:this={picker} hex={color} format="oklch"
   *   onchange={(h) => color = h} onclose={() => handle.close()} />
   * <button bind:this={triggerEl} onclick={() => { handle.open(); picker.open(triggerEl); }}>
   *   Open picker
   * </button>
   */

  import GradientSlider from './GradientSlider.svelte';
  import { portal } from './portal.js';
  import {
    hexToInternal,
    internalToHex,
    internalToSrgb,
    gradientOklch,
    gradientRgb,
    gradientHsl,
    gradientLch,
    gradientLab,
    gradientHueStrip,
    formatFooterText,
    computePopoverPosition,
    srgbToHsl,
    hslToSrgb,
    srgbToLch,
    lchToSrgb,
    srgbToHsv,
    hsvToSrgb,
    srgbToLab,
    labToSrgb,
  } from '$color/convert.js';
  import { parseColorToHex } from '$color/css.js';
  import type { OklchObj, ColorFormat } from '$color/convert.js';
  import { srgbToHex } from '$color/oklch.js';

  const FORMATS: ColorFormat[] = ['OKLCH', 'HEX', 'RGB', 'HSL', 'LCH', 'LAB'];

  interface SliderConfig {
    key: string;
    label: string;
    min: number;
    max: number;
    step: number;
    decimals: number;
    value: number;
    gradient: string;
  }

  let {
    hex = '#808080',
    format: initialFormat = 'OKLCH' as string,
    onchange = null as ((hex: string) => void) | null,
    onclose = null as (() => void) | null,
  }: {
    hex?: string;
    format?: string;
    onchange?: ((hex: string) => void) | null;
    onclose?: (() => void) | null;
  } = $props();

  let isOpen = $state(false);
  let format = $state<ColorFormat>('OKLCH');
  let color = $state<OklchObj>({ l: 0.5, c: 0, h: 0 });
  let menuOpen = $state(false);
  let popoverLeft = $state(0);
  let popoverTop = $state(0);

  // HEX mode HSV state
  let hsv = $state({ h: 0, s: 0, v: 0 });
  let svCanvas = $state<HTMLCanvasElement | null>(null);
  let svDragging = $state(false);

  const srgb = $derived(internalToSrgb(color));
  const currentHex = $derived(internalToHex(color));
  const footerText = $derived(formatFooterText(format, color, srgb));

  // ── Public API ──

  export function open(anchor: HTMLElement) {
    if (isOpen) close();
    format = initialFormat.toUpperCase() as ColorFormat;
    color = hexToInternal(hex);
    const rect = anchor.getBoundingClientRect();
    const pos = computePopoverPosition(rect, window.innerWidth, window.innerHeight);
    popoverLeft = pos.left;
    popoverTop = pos.top;
    isOpen = true;
    if (format === 'HEX') hsv = srgbToHsv(internalToSrgb(color));
  }

  export function close() {
    isOpen = false;
    menuOpen = false;
    onclose?.();
  }

  // ── Format switching ──

  function setFormat(fmt: ColorFormat) {
    format = fmt;
    menuOpen = false;
    if (fmt === 'HEX') hsv = srgbToHsv(internalToSrgb(color));
  }

  // ── Channel change handler ──

  function onChannelChange(key: string, value: number) {
    if (format === 'HEX') {
      if (key === 'hex_h') {
        hsv.h = value;
        color = hexToInternal(srgbToHex(hsvToSrgb(hsv)));
      }
      return;
    }
    if (format === 'OKLCH') {
      if (key === 'l') color = { ...color, l: value / 100 };
      else if (key === 'c') color = { ...color, c: value };
      else if (key === 'h') color = { ...color, h: value };
    } else if (format === 'RGB') {
      const rgb = srgb.map((v) => Math.round(v * 255));
      if (key === 'r') rgb[0] = value;
      else if (key === 'g') rgb[1] = value;
      else if (key === 'b') rgb[2] = value;
      color = hexToInternal(srgbToHex(rgb.map((v) => v / 255) as [number, number, number]));
    } else if (format === 'HSL') {
      const hsl = srgbToHsl(srgb);
      if (key === 'h') hsl.h = value;
      else if (key === 's') hsl.s = value;
      else if (key === 'l') hsl.l = value;
      color = hexToInternal(srgbToHex(hslToSrgb(hsl)));
    } else if (format === 'LCH') {
      const lch = srgbToLch(srgb);
      if (key === 'L') lch.L = value;
      else if (key === 'C') lch.C = value;
      else if (key === 'H') lch.H = value;
      color = hexToInternal(
        srgbToHex(
          lchToSrgb(lch).map((v) => Math.max(0, Math.min(1, v))) as [number, number, number],
        ),
      );
    } else if (format === 'LAB') {
      const lab = srgbToLab(srgb);
      if (key === 'labL') lab.L = value;
      else if (key === 'labA') lab.a = value;
      else if (key === 'labB') lab.b = value;
      color = hexToInternal(
        srgbToHex(
          labToSrgb(lab).map((v) => Math.max(0, Math.min(1, v))) as [number, number, number],
        ),
      );
    }
  }

  function emitChange() {
    onchange?.(currentHex);
  }

  // ── HEX mode 2D picker ──

  function renderSvCanvas() {
    if (!svCanvas || !hsv) return;
    const ctx = svCanvas.getContext('2d');
    if (!ctx) return;
    const w = svCanvas.width,
      h = svCanvas.height;
    ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fillRect(0, 0, w, h);
    const wg = ctx.createLinearGradient(0, 0, w, 0);
    wg.addColorStop(0, 'rgba(255,255,255,1)');
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  $effect(() => {
    if (isOpen && format === 'HEX' && svCanvas) renderSvCanvas();
  });

  function svPointerDown(e: PointerEvent) {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    svDragging = true;
    updateSvFromPointer(e);
  }

  function svPointerMove(e: PointerEvent) {
    if (!svDragging) return;
    updateSvFromPointer(e);
  }

  function svPointerUp() {
    svDragging = false;
    emitChange();
  }

  function svKeyDown(e: KeyboardEvent) {
    const step = e.shiftKey ? 10 : 1;
    let { s, v } = hsv;
    if (e.key === 'ArrowRight') s = Math.min(100, s + step);
    else if (e.key === 'ArrowLeft') s = Math.max(0, s - step);
    else if (e.key === 'ArrowUp') v = Math.min(100, v + step);
    else if (e.key === 'ArrowDown') v = Math.max(0, v - step);
    else return;
    e.preventDefault();
    hsv = { ...hsv, s, v };
    color = hexToInternal(srgbToHex(hsvToSrgb(hsv)));
    emitChange();
  }

  function updateSvFromPointer(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    hsv = { ...hsv, s: x * 100, v: (1 - y) * 100 };
    color = hexToInternal(srgbToHex(hsvToSrgb(hsv)));
  }

  const svThumbX = $derived(format === 'HEX' ? `calc(${hsv.s}% - 0.9rem)` : '0');
  const svThumbY = $derived(format === 'HEX' ? `calc(${100 - hsv.v}% - 0.9rem)` : '0');

  // ── Slider configs per format ──

  function getSliders(): SliderConfig[] {
    const s = srgb;
    if (format === 'OKLCH')
      return [
        {
          key: 'l',
          label: 'Lightness',
          min: 0,
          max: 100,
          step: 0.5,
          decimals: 1,
          value: color.l * 100,
          gradient: gradientOklch('l', color.l, color.c, color.h),
        },
        {
          key: 'c',
          label: 'Chroma',
          min: 0,
          max: 0.4,
          step: 0.001,
          decimals: 4,
          value: color.c,
          gradient: gradientOklch('c', color.l, color.c, color.h),
        },
        {
          key: 'h',
          label: 'Hue',
          min: 0,
          max: 360,
          step: 0.5,
          decimals: 1,
          value: color.h,
          gradient: gradientOklch('h', color.l, color.c, color.h),
        },
      ];
    if (format === 'HEX')
      return [
        {
          key: 'hex_h',
          label: 'Hue',
          min: 0,
          max: 360,
          step: 0.5,
          decimals: 1,
          value: hsv.h,
          gradient: gradientHueStrip(),
        },
      ];
    if (format === 'RGB') {
      const [r, g, b] = s.map((v) => Math.round(v * 255)) as [number, number, number];
      return [
        {
          key: 'r',
          label: 'Red',
          min: 0,
          max: 255,
          step: 1,
          decimals: 0,
          value: r,
          gradient: gradientRgb('r', r, g, b),
        },
        {
          key: 'g',
          label: 'Green',
          min: 0,
          max: 255,
          step: 1,
          decimals: 0,
          value: g,
          gradient: gradientRgb('g', r, g, b),
        },
        {
          key: 'b',
          label: 'Blue',
          min: 0,
          max: 255,
          step: 1,
          decimals: 0,
          value: b,
          gradient: gradientRgb('b', r, g, b),
        },
      ];
    }
    if (format === 'HSL') {
      const hsl = srgbToHsl(s);
      return [
        {
          key: 'h',
          label: 'Hue',
          min: 0,
          max: 360,
          step: 0.5,
          decimals: 1,
          value: hsl.h,
          gradient: gradientHsl('h', hsl),
        },
        {
          key: 's',
          label: 'Saturation',
          min: 0,
          max: 100,
          step: 0.5,
          decimals: 1,
          value: hsl.s,
          gradient: gradientHsl('s', hsl),
        },
        {
          key: 'l',
          label: 'Lightness',
          min: 0,
          max: 100,
          step: 0.5,
          decimals: 1,
          value: hsl.l,
          gradient: gradientHsl('l', hsl),
        },
      ];
    }
    if (format === 'LCH') {
      const lch = srgbToLch(s);
      return [
        {
          key: 'L',
          label: 'Lightness',
          min: 0,
          max: 100,
          step: 0.5,
          decimals: 1,
          value: lch.L,
          gradient: gradientLch('L', lch),
        },
        {
          key: 'C',
          label: 'Chroma',
          min: 0,
          max: 150,
          step: 0.5,
          decimals: 1,
          value: lch.C,
          gradient: gradientLch('C', lch),
        },
        {
          key: 'H',
          label: 'Hue',
          min: 0,
          max: 360,
          step: 0.5,
          decimals: 1,
          value: lch.H,
          gradient: gradientLch('H', lch),
        },
      ];
    }
    if (format === 'LAB') {
      const lab = srgbToLab(s);
      return [
        {
          key: 'labL',
          label: 'Lightness',
          min: 0,
          max: 100,
          step: 0.5,
          decimals: 1,
          value: lab.L,
          gradient: gradientLab('L', lab),
        },
        {
          key: 'labA',
          label: 'a (green–red)',
          min: -128,
          max: 128,
          step: 0.5,
          decimals: 1,
          value: lab.a,
          gradient: gradientLab('a', lab),
        },
        {
          key: 'labB',
          label: 'b (blue–yellow)',
          min: -128,
          max: 128,
          step: 0.5,
          decimals: 1,
          value: lab.b,
          gradient: gradientLab('b', lab),
        },
      ];
    }
    return [];
  }

  const sliders = $derived(getSliders());

  // ── Footer input ──

  function parseFooterInput(val: string) {
    const parsed = parseColorToHex(val);
    if (parsed) {
      color = hexToInternal(parsed);
      if (format === 'HEX') hsv = srgbToHsv(internalToSrgb(color));
      emitChange();
    }
  }
</script>

{#if isOpen}
  <div use:portal>
    <div class="picker-backdrop" role="presentation" onclick={close}></div>
    <div class="color-picker" style="left: {popoverLeft}px; top: {popoverTop}px">
      <!-- Header -->
      <div class="picker-header">
        <button
          class="picker-format-btn"
          class:is-open={menuOpen}
          onclick={() => (menuOpen = !menuOpen)}
        >
          {format}
          <svg viewBox="0 0 12 12" fill="currentColor"
            ><path
              d="M1.2 3.3a1 1 0 011.4-.1L6 6.3l3.3-3.1a1 1 0 111.3 1.5L6.7 8.4a1 1 0 01-1.3 0L1.3 4.8a1 1 0 01-.1-1.4z"
            /></svg
          >
        </button>
        <button class="picker-close-btn" onclick={close}>&times;</button>
      </div>

      <!-- Format dropdown -->
      <div class="picker-format-menu" class:is-open={menuOpen}>
        {#each FORMATS as fmt (fmt)}
          <button
            class="picker-format-option"
            class:is-active={fmt === format}
            onclick={() => setFormat(fmt)}
          >
            {fmt}
          </button>
        {/each}
      </div>

      <!-- HEX mode 2D saturation/brightness picker -->
      {#if format === 'HEX'}
        <div
          class="picker-saturation"
          onpointerdown={svPointerDown}
          onpointermove={svPointerMove}
          onpointerup={svPointerUp}
          onlostpointercapture={() => {
            svDragging = false;
          }}
          onkeydown={svKeyDown}
          role="slider"
          aria-label="Saturation and brightness. Use arrow keys to adjust."
          aria-valuenow={Math.round(hsv.s)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuetext="Saturation {Math.round(hsv.s)}%, Brightness {Math.round(hsv.v)}%"
          tabindex="0"
        >
          <canvas class="picker-canvas" width="256" height="160" bind:this={svCanvas}></canvas>
          <div class="picker-2d-thumb" style="left: {svThumbX}; top: {svThumbY}"></div>
        </div>
      {/if}

      <!-- Channel sliders -->
      <div class="picker-sliders">
        {#each sliders as sl (sl.key)}
          <GradientSlider
            label={sl.label}
            min={sl.min}
            max={sl.max}
            step={sl.step}
            value={sl.value}
            decimals={sl.decimals}
            gradient={sl.gradient}
            thumbColor={currentHex}
            onchange={(v) => onChannelChange(sl.key, v)}
            onrelease={() => emitChange()}
          />
        {/each}
      </div>

      <!-- Footer: swatch + editable value -->
      <div class="picker-footer">
        <div class="picker-footer-swatch" style="background: {currentHex}"></div>
        <input
          class="picker-footer-value"
          type="text"
          value={footerText}
          onchange={(e) => parseFooterInput((e.target as HTMLInputElement).value)}
        />
      </div>
    </div>
  </div>
{/if}

<style>
  .picker-backdrop {
    position: fixed;
    inset: 0;
    z-index: 999;
  }

  .color-picker {
    position: fixed;
    z-index: 1000;
    background: var(--bg);
    border: 1px solid var(--border-control);
    border-radius: var(--radius);
    box-shadow:
      0 0.4rem 2rem color-mix(in srgb, var(--gray-900) 10%, transparent),
      0 0.1rem 0.4rem color-mix(in srgb, var(--gray-900) 5%, transparent);
    padding: 1.2rem;
    width: 28rem;
    overflow: hidden;
  }

  .picker-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.8rem;
  }

  .picker-format-btn {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    background: none;
    border: none;
    font-family: var(--font-sans);
    font-size: 1.4rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
    padding: 0;
  }

  .picker-format-btn svg {
    width: 1.2rem;
    height: 1.2rem;
    color: var(--text-subtle);
    transition: transform 0.15s;
  }

  .picker-format-btn.is-open svg {
    transform: rotate(180deg);
  }

  .picker-close-btn {
    background: none;
    border: none;
    font-size: 1.8rem;
    color: var(--text-subtle);
    cursor: pointer;
    padding: 0;
    line-height: 1;
  }

  .picker-close-btn:hover {
    color: var(--text);
  }

  .picker-format-menu {
    position: absolute;
    top: 3.6rem;
    left: 1.2rem;
    background: var(--bg);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--gray-900) 8%, transparent);
    z-index: 10;
    min-width: 12rem;
    padding: 0.3rem;
    display: none;
  }

  .picker-format-menu.is-open {
    display: block;
  }

  .picker-format-option {
    display: block;
    width: 100%;
    padding: 0.5rem 1rem;
    border: none;
    background: none;
    text-align: left;
    font-family: var(--font-sans);
    font-size: 1.2rem;
    color: var(--text);
    cursor: pointer;
    border-radius: 0.3rem;
  }

  .picker-format-option:hover {
    background: var(--bg-hover);
  }

  .picker-format-option.is-active {
    background: var(--blue-100);
    color: var(--accent);
  }

  /* HEX mode 2D saturation/brightness area */
  .picker-saturation {
    position: relative;
    width: 100%;
    height: 16rem;
    border-radius: var(--radius-sm);
    overflow: hidden;
    cursor: crosshair;
    margin-bottom: 1.2rem;
    border: 1px solid color-mix(in srgb, var(--gray-900) 8%, transparent);
    touch-action: none;
  }

  .picker-canvas {
    width: 100%;
    height: 100%;
    display: block;
  }

  .picker-2d-thumb {
    position: absolute;
    width: 1.8rem;
    height: 1.8rem;
    pointer-events: none;
  }

  .picker-2d-thumb::after {
    content: '';
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow:
      0 0 0 0.1rem color-mix(in srgb, var(--gray-900) 20%, transparent),
      0 0.1rem 0.3rem color-mix(in srgb, var(--gray-900) 12%, transparent);
  }

  .picker-sliders {
    margin-bottom: 0.8rem;
  }

  .picker-footer {
    display: flex;
    align-items: center;
    gap: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--bg);
  }

  .picker-footer-swatch {
    width: 2.8rem;
    height: 2.8rem;
    flex-shrink: 0;
    border-right: 1px solid var(--border-control);
  }

  .picker-footer-value {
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
</style>
