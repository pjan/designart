<script lang="ts">
  /**
   * Single-select chip group. Options render as square tiles (icon-based) or
   * compact text chips, arranged in a wrapping CSS Grid.
   *
   * Clicking the already-selected chip is a no-op — selection is always required.
   * Designed to drive trait selection in the Explore panel, and general filter chips
   * elsewhere in the sidebar.
   *
   * @component
   * @example
   * <ChipGroup
   *   bind:value={mode}
   *   options={[
   *     { value: 'horiz', label: 'Horizontal', icon: svgString },
   *     { value: 'vert',  label: 'Vertical',   icon: svgString },
   *   ]}
   *   columns={4}
   *   chipSize={64}
   * />
   */

  export interface ChipOption {
    value: string;
    label?: string;
    /** Raw SVG string rendered as the chip icon. */
    icon?: string;
    disabled?: boolean;
    /** Short badge text overlaid top-right (e.g. '★' for rare explore options). */
    badge?: string;
  }

  let {
    value = $bindable(''),
    options,
    onchange = null as ((v: string) => void) | null,
    disabled = false,
    readonly = false,
    chipSize = 64,
    columns = undefined as number | undefined,
    gap = 6,
    ...rest
  }: {
    value?: string;
    options: ChipOption[];
    onchange?: ((v: string) => void) | null;
    disabled?: boolean;
    readonly?: boolean;
    chipSize?: number;
    columns?: number;
    gap?: number;
    [key: string]: unknown;
  } = $props();

  // ── Derived ────────────────────────────────────────────────────────────────

  const selectedIdx = $derived(options.findIndex((o) => o.value === value));

  // Roving tabindex target: the selected chip, or the first enabled chip.
  const tabTargetIdx = $derived(
    selectedIdx !== -1 ? selectedIdx : options.findIndex((o) => !o.disabled),
  );

  const gridCols = $derived(
    columns ? `repeat(${columns}, 1fr)` : `repeat(auto-fill, minmax(${chipSize / 10}rem, 1fr))`,
  );

  // ── Interactions ───────────────────────────────────────────────────────────

  let containerEl = $state<HTMLDivElement | null>(null);

  function select(opt: ChipOption) {
    if (disabled || readonly || opt.disabled) return;
    if (opt.value === value) return; // no-op — already selected
    value = opt.value;
    onchange?.(value);
  }

  function handleKeyDown(e: KeyboardEvent, idx: number) {
    if (disabled || readonly) return;

    const enabledIdxs = options
      .map((_, i) => i)
      .filter((i) => {
        const opt = options[i];
        return !opt?.disabled;
      });
    const posInEnabled = enabledIdxs.indexOf(idx);
    if (posInEnabled === -1) return;

    let nextIdx: number | undefined;

    if (e.key === 'Home') {
      e.preventDefault();
      nextIdx = enabledIdxs[0];
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIdx = enabledIdxs[enabledIdxs.length - 1];
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (e.key === 'ArrowDown' && columns) {
        const target = idx + columns;
        nextIdx = enabledIdxs.find((i) => i >= target) ?? enabledIdxs[enabledIdxs.length - 1];
      } else {
        nextIdx = enabledIdxs[(posInEnabled + 1) % enabledIdxs.length];
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (e.key === 'ArrowUp' && columns) {
        const target = idx - columns;
        nextIdx = [...enabledIdxs].reverse().find((i) => i <= target) ?? enabledIdxs[0];
      } else {
        nextIdx = enabledIdxs[(posInEnabled - 1 + enabledIdxs.length) % enabledIdxs.length];
      }
    } else {
      return;
    }

    if (nextIdx === undefined) return;

    const buttons = containerEl?.querySelectorAll('.chip');
    (buttons?.[nextIdx] as HTMLElement | undefined)?.focus();

    const nextOpt = options[nextIdx];
    if (!nextOpt) return;
    if (nextOpt.value !== value) {
      value = nextOpt.value;
      onchange?.(value);
    }
  }
</script>

<div
  class="chip-group"
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  style:--cg-cols={gridCols}
  style:--cg-gap="{gap / 10}rem"
  style:--cg-chip-size="{chipSize / 10}rem"
  bind:this={containerEl}
  role="radiogroup"
  aria-readonly={readonly || undefined}
  aria-disabled={disabled || undefined}
  {...rest}
>
  {#each options as opt, idx (opt.value)}
    <button
      class="chip"
      class:is-selected={opt.value === value}
      class:has-icon={!!opt.icon}
      class:is-icon-only={!!opt.icon && !opt.label}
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
        <span class="chip-icon" aria-hidden="true">{@html opt.icon}</span>
      {/if}
      {#if opt.label}
        <span class="chip-label">{opt.label}</span>
      {/if}
      {#if opt.badge}
        <span class="chip-badge">{opt.badge}</span>
      {/if}
    </button>
  {/each}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .chip-group {
    display: grid;
    grid-template-columns: var(--cg-cols);
    gap: var(--cg-gap);
    width: 100%;
  }

  /* ── Chip ───────────────────────────────────────────────────────────────── */

  .chip {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.6rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--text-muted);
    cursor: pointer;
    outline: none;
    font-family: var(--font-sans);
    transition:
      border-color 0.1s,
      background 0.1s,
      color 0.1s;
  }

  /* Text chips: explicit height for consistency with other 2.8rem controls */
  .chip:not(.has-icon):not(.is-icon-only) {
    height: 3rem;
    padding: 0 1rem;
  }

  /* Icon + label chips need tile height so the vertical stack has room. */
  .chip.has-icon:not(.is-icon-only) {
    min-height: var(--cg-chip-size);
    padding: 0.8rem 0.6rem;
  }

  /* Square tile for icon-only chips */
  .chip.is-icon-only {
    aspect-ratio: 1;
  }

  .chip:hover:not(:disabled):not(.is-selected) {
    border-color: var(--text-subtle);
    background: var(--bg-hover);
    color: var(--text);
  }

  .chip.is-selected {
    border-color: var(--accent);
    background: var(--blue-100);
    color: var(--accent);
  }

  .chip:focus-visible {
    box-shadow:
      0 0 0 2px var(--bg),
      0 0 0 4px var(--accent);
  }

  .chip:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .is-readonly .chip {
    cursor: default;
    pointer-events: none;
  }

  /* ── Icon ───────────────────────────────────────────────────────────────── */

  .chip-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  /* Icon-only: fills ~60% of the chip area */
  .chip.is-icon-only .chip-icon {
    width: 60%;
    height: 60%;
  }

  .chip.is-icon-only .chip-icon :global(svg) {
    width: 100%;
    height: 100%;
    display: block;
  }

  /* Icon + label: fixed compact size above the label */
  .chip.has-icon:not(.is-icon-only) .chip-icon :global(svg) {
    width: 2rem;
    height: 2rem;
    display: block;
  }

  /* ── Label ──────────────────────────────────────────────────────────────── */

  .chip-label {
    font-size: 1.1rem;
    font-weight: 400; /* unselected — matches SegmentedControl inactive weight */
    line-height: 1;
    white-space: nowrap;
    user-select: none;
  }

  .chip.is-selected .chip-label {
    font-weight: 500; /* active — matches SegmentedControl active weight */
  }

  /* ── Badge ──────────────────────────────────────────────────────────────── */

  .chip-badge {
    position: absolute;
    top: 0.3rem;
    right: 0.4rem;
    font-size: 0.9rem;
    font-family: var(--font-sans);
    color: var(--text-muted);
    line-height: 1;
    opacity: 0.7;
    pointer-events: none;
    user-select: none;
  }
</style>
