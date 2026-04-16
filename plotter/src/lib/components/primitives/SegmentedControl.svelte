<script lang="ts">
  /**
   * Segmented control — a set of mutually exclusive options rendered as a single
   * pill-shaped control with an animated sliding indicator.
   *
   * Semantically a radio group. Use for 2–5 options that should all be visible
   * simultaneously, without the overhead of opening a dropdown.
   *
   * @component
   * @example
   * <SegmentedControl
   *   bind:value={mode}
   *   options={[
   *     { value: 'blocks', label: 'Blocks' },
   *     { value: 'outline', label: 'Outline' },
   *     { value: 'dots', label: 'Dots' },
   *   ]}
   * />
   */

  export interface SegmentOption {
    value: string;
    label?: string;
    /** Raw SVG string rendered before the label. */
    icon?: string;
    disabled?: boolean;
  }

  let {
    value = $bindable(''),
    options,
    onchange = null as ((v: string) => void) | null,
    disabled = false,
    orientation = 'horizontal' as 'horizontal' | 'vertical',
    size = 'md' as 'sm' | 'md' | 'lg',
    fullWidth = false,
    ...rest
  }: {
    value?: string;
    options: SegmentOption[];
    onchange?: ((v: string) => void) | null;
    disabled?: boolean;
    orientation?: 'horizontal' | 'vertical';
    size?: 'sm' | 'md' | 'lg';
    fullWidth?: boolean;
    [key: string]: unknown;
  } = $props();

  // ── Derived ────────────────────────────────────────────────────────────────

  const isVertical = $derived(orientation === 'vertical');

  const activeIdx = $derived(options.findIndex((o) => o.value === value));

  // The tab-targeted index: the active item, or the first enabled item if none active.
  const tabTargetIdx = $derived(
    activeIdx !== -1 ? activeIdx : options.findIndex((o) => !o.disabled),
  );

  // ── Indicator positioning ─────────────────────────────────────────────────
  // The indicator slides to the active button by reading its DOM offset.

  let containerEl = $state<HTMLDivElement | null>(null);
  let indicatorPos = $state(0);
  let indicatorSize = $state(0);
  let ready = $state(false);

  $effect(() => {
    if (!containerEl) return;
    const idx = options.findIndex((o) => o.value === value);
    if (idx === -1) {
      indicatorSize = 0;
      return;
    }
    const buttons = containerEl.querySelectorAll('.segment-btn');
    const btn = buttons[idx] as HTMLElement | undefined;
    if (!btn) return;

    if (isVertical) {
      indicatorPos = btn.offsetTop;
      indicatorSize = btn.offsetHeight;
    } else {
      indicatorPos = btn.offsetLeft;
      indicatorSize = btn.offsetWidth;
    }

    // Enable CSS transition after the first measurement so the indicator
    // snaps to position on initial render rather than animating from zero.
    if (!ready) {
      requestAnimationFrame(() => {
        ready = true;
      });
    }
  });

  // ── Interactions ───────────────────────────────────────────────────────────

  function select(opt: SegmentOption) {
    if (disabled || opt.disabled) return;
    if (opt.value === value) return; // Already selected — no-op.
    value = opt.value;
    onchange?.(value);
  }

  function handleKeyDown(e: KeyboardEvent, currentIdx: number) {
    if (disabled) return;

    const enabledIdxs = options
      .map((_, i) => i)
      .filter((i) => {
        const opt = options[i];
        return !opt?.disabled;
      });
    if (enabledIdxs.length === 0) return;

    const posInEnabled = enabledIdxs.indexOf(currentIdx);
    let nextIdx: number | undefined;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      nextIdx = enabledIdxs[(posInEnabled + 1) % enabledIdxs.length];
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      nextIdx = enabledIdxs[(posInEnabled - 1 + enabledIdxs.length) % enabledIdxs.length];
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = enabledIdxs[0];
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = enabledIdxs[enabledIdxs.length - 1];
    } else {
      return;
    }

    if (nextIdx === undefined) return;

    // Move focus to the next button.
    const buttons = containerEl?.querySelectorAll('.segment-btn');
    (buttons?.[nextIdx] as HTMLElement | undefined)?.focus();

    // Select it.
    const nextOpt = options[nextIdx];
    if (!nextOpt) return;
    value = nextOpt.value;
    onchange?.(value);
  }
</script>

<div
  class="segmented-control"
  class:is-vertical={isVertical}
  class:is-fullwidth={fullWidth}
  class:is-disabled={disabled}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
  class:size-lg={size === 'lg'}
  bind:this={containerEl}
  role="radiogroup"
  {...rest}
>
  <!-- Sliding indicator — purely decorative, positioned via JS offset reads -->
  <div
    class="sc-indicator"
    class:is-ready={ready}
    style:left={isVertical ? undefined : `${indicatorPos}px`}
    style:top={isVertical ? `${indicatorPos}px` : undefined}
    style:width={isVertical ? undefined : `${indicatorSize}px`}
    style:height={isVertical ? `${indicatorSize}px` : undefined}
    aria-hidden="true"
  ></div>

  {#each options as opt, idx (opt.value)}
    <button
      class="segment-btn"
      class:is-active={opt.value === value}
      role="radio"
      aria-checked={opt.value === value}
      aria-disabled={opt.disabled || undefined}
      disabled={disabled || opt.disabled}
      tabindex={idx === tabTargetIdx ? 0 : -1}
      onclick={() => select(opt)}
      onkeydown={(e) => handleKeyDown(e, idx)}
    >
      {#if opt.icon}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        <span class="sc-icon" aria-hidden="true">{@html opt.icon}</span>
      {/if}
      {#if opt.label}
        <span class="sc-label">{opt.label}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  /* ── Container ────────────────────────────────────────────────────────────── */

  .segmented-control {
    position: relative;
    display: inline-flex;
    flex-direction: row;
    gap: 0;
    background: var(--bg-neutral);
    border-radius: var(--radius-sm);
    padding: 0.2rem;
    overflow: hidden;
  }

  .is-vertical {
    flex-direction: column;
  }

  .is-fullwidth {
    display: flex;
    width: 100%;
  }

  /* ── Size variants ────────────────────────────────────────────────────────── */

  .size-sm {
    --sc-h: 2.4rem;
    --sc-pad-h: 0.8rem;
    --sc-fs: 1.1rem;
  }

  .size-md {
    --sc-h: 3rem;
    --sc-pad-h: 1.2rem;
    --sc-fs: 1.1rem;
  }

  .size-lg {
    --sc-h: 3.2rem;
    --sc-pad-h: 1.6rem;
    --sc-fs: 1.3rem;
  }

  /* ── Indicator ────────────────────────────────────────────────────────────── */

  .sc-indicator {
    position: absolute;
    z-index: 0;
    background: var(--bg);
    border-radius: calc(var(--radius-sm) - 0.2rem);
    box-shadow: var(--shadow);
    /* Horizontal: top and height are fixed; left and width come from JS. */
    top: 0.2rem;
    height: calc(100% - 0.4rem);
    /* No transition until the first measurement has been applied. */
  }

  .sc-indicator.is-ready {
    transition:
      left 0.15s ease,
      width 0.15s ease;
  }

  /* Vertical: left and width are fixed; top and height come from JS. */
  .is-vertical .sc-indicator {
    left: 0.2rem;
    width: calc(100% - 0.4rem);
    top: unset;
    height: unset;
  }

  .is-vertical .sc-indicator.is-ready {
    transition:
      top 0.15s ease,
      height 0.15s ease;
  }

  /* ── Buttons ──────────────────────────────────────────────────────────────── */

  .segment-btn {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    height: var(--sc-h);
    padding: 0 var(--sc-pad-h);
    font-family: var(--font-sans);
    font-size: var(--sc-fs);
    font-weight: 400;
    color: var(--text-muted);
    background: none;
    border: none;
    border-radius: calc(var(--radius-sm) - 0.2rem);
    cursor: pointer;
    white-space: nowrap;
    outline: none;
    transition: color 0.1s;
  }

  .segment-btn.is-active {
    color: var(--text);
    font-weight: 500;
  }

  .segment-btn:hover:not(:disabled):not(.is-active) {
    color: var(--text);
  }

  .segment-btn:focus-visible {
    box-shadow: inset 0 0 0 2px var(--accent);
  }

  .segment-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .is-fullwidth .segment-btn {
    flex: 1;
  }

  /* ── Icon + label ─────────────────────────────────────────────────────────── */

  .sc-icon {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  .sc-icon :global(svg) {
    width: 1.4rem;
    height: 1.4rem;
  }

  .sc-label {
    line-height: 1;
  }

  /* ── Disabled group ───────────────────────────────────────────────────────── */

  .is-disabled {
    opacity: 0.5;
    pointer-events: none;
  }
</style>
