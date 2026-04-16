<script lang="ts">
  /**
   * Toggle switch with a rectangular thumb that slides within a bordered track.
   * Matches the border-radius and border tokens of other plotter controls.
   *
   * loading=true shows a spinner and blocks interaction while an async operation
   * triggered by the last toggle is in flight.
   *
   * @component
   * @example
   * <ToggleSwitch bind:checked={enabled} onchange={save} labelOn="On" labelOff="Off" />
   *
   * <!-- With async loading state -->
   * <ToggleSwitch bind:checked={v} loading={saving} onchange={handleSave} />
   */

  let {
    checked = $bindable(false),
    onchange = null as ((v: boolean) => void) | null,
    disabled = false,
    loading = false,
    readonly = false,
    size = 'md' as 'xs' | 'sm' | 'md',
    name = '',
    value = 'on',
    required = false,
    labelOn = '',
    labelOff = '',
    ...rest
  }: {
    checked?: boolean;
    onchange?: ((v: boolean) => void) | null;
    disabled?: boolean;
    loading?: boolean;
    readonly?: boolean;
    size?: 'xs' | 'sm' | 'md';
    name?: string;
    value?: string;
    required?: boolean;
    labelOn?: string;
    labelOff?: string;
    [key: string]: unknown;
  } = $props();

  function handleClick() {
    if (disabled || loading || readonly) return;
    checked = !checked;
    onchange?.(checked);
  }
</script>

<div
  class="switch"
  class:is-loading={loading}
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  class:size-xs={size === 'xs'}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
>
  {#if name}
    <input
      class="switch-hidden-input"
      type="checkbox"
      {name}
      {value}
      {checked}
      {required}
      tabindex="-1"
      aria-hidden="true"
    />
  {/if}

  <button
    class="switch-track"
    role="switch"
    aria-checked={checked}
    aria-label={checked ? labelOn || 'On' : labelOff || 'Off'}
    aria-disabled={loading || undefined}
    disabled={disabled || undefined}
    onclick={handleClick}
    {...rest}
  >
    <span class="switch-thumb"></span>
  </button>

  {#if (checked && labelOn) || (!checked && labelOff)}
    <span class="switch-status" aria-hidden="true">
      {checked ? labelOn : labelOff}
    </span>
  {/if}
</div>

<style>
  /* ── Container ────────────────────────────────────────────────────────────── */

  .switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.8rem;
  }

  /* ── Size tokens ────────────────────────────────────────────────────────────
     All positions are inside the 0.1rem border, so inner_w = sw-w − 2, inner_h = sw-h − 2.

     --sw-w      : track outer width
     --sw-h      : track outer height
     --sw-t      : thumb size (square) = inner_h − 2×inset
     --sw-inset  : equal gap on all four sides between thumb and inner track edge
     --sw-on     : thumb left when checked = inner_w − sw-t − inset
     --sw-radius : track border-radius
     --sw-fs     : status label font size
  */

  .size-xs {
    --sw-w: 2.4rem;
    --sw-h: 1.4rem;
    --sw-t: 1rem;    /* inner_h(12) − 2×1 = 10 → square, 0.1rem inset all sides */
    --sw-inset: 0.1rem;
    --sw-on: 1.1rem;   /* inner_w(22) − 10 − 1 = 11 */
    --sw-radius: 0.4rem; /* 0.6rem would be 43% of height — too round */
    --sw-fs: 1rem;
  }

  .size-sm {
    --sw-w: 3rem;
    --sw-h: 1.8rem;
    --sw-t: 1.4rem;    /* inner_h(16) − 2×1 = 14 → square, 0.1rem inset all sides */
    --sw-inset: 0.1rem;
    --sw-on: 1.3rem;   /* inner_w(28) − 14 − 1 = 13 */
    --sw-radius: var(--radius-sm); /* 0.6rem */
    --sw-fs: 1.1rem;
  }

  .size-md {
    --sw-w: 5rem;
    --sw-h: 3rem;
    --sw-t: 2.4rem;    /* inner_h(28) − 2×2 = 24 → square, 0.2rem inset all sides */
    --sw-inset: 0.2rem;
    --sw-on: 2.2rem;   /* inner_w(48) − 24 − 2 = 22 */
    --sw-radius: var(--radius-sm); /* 0.6rem — matches Button, SegmentedControl */
    --sw-fs: 1.2rem;
  }

  /* ── Track ────────────────────────────────────────────────────────────────── */

  .switch-track {
    position: relative;
    display: block;
    width: var(--sw-w);
    height: var(--sw-h);
    border-radius: var(--sw-radius);
    border: 1px solid var(--border-control);
    background: var(--bg-neutral);
    cursor: pointer;
    padding: 0;
    outline: none;
    transition:
      background 0.15s ease,
      border-color 0.15s ease;
    flex-shrink: 0;
  }

  .switch-track[aria-checked='true'] {
    background: var(--accent);
    border-color: var(--accent);
  }

  .switch-track:focus-visible {
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--accent);
  }

  .is-loading .switch-track {
    cursor: wait;
  }

  .is-disabled .switch-track {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .is-readonly .switch-track {
    cursor: default;
  }

  /* ── Thumb — square with equal inset on all sides ─────────────────────────── */

  .switch-thumb {
    position: absolute;
    /* Equal inset on all sides — no transform needed */
    top: var(--sw-inset);
    left: var(--sw-inset);
    width: var(--sw-t);
    height: var(--sw-t);
    /* Inset-nesting rule: inner_radius = outer_radius − gap */
    border-radius: calc(var(--sw-radius) - var(--sw-inset));
    background: var(--bg);
    box-shadow:
      0 0.1rem 0.3rem color-mix(in srgb, var(--gray-900) 15%, transparent),
      0 0 0 0.05rem color-mix(in srgb, var(--gray-900) 6%, transparent);
    transition: left 0.15s ease;
    pointer-events: none;
  }

  .switch-track[aria-checked='true'] .switch-thumb {
    left: var(--sw-on);
  }

  /* ── Loading — thumb pulses opacity to signal pending state ──────────────────
     The thumb stays in its current position (reflecting the last committed value).
     Pulsing communicates "waiting" without implying a direction of change.
  */

  .is-loading .switch-thumb {
    animation: ts-pulse 1.4s ease-in-out infinite;
  }

  @keyframes ts-pulse {
    0%, 100% {
      opacity: 0.9;
    }
    50% {
      opacity: 0.25;
    }
  }

  /* ── Status label ─────────────────────────────────────────────────────────── */

  .switch-status {
    font-size: var(--sw-fs);
    font-family: var(--font-sans);
    color: var(--text-muted);
    line-height: 1;
    user-select: none;
  }

  /* ── Hidden form input ────────────────────────────────────────────────────── */

  .switch-hidden-input {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
    pointer-events: none;
  }
</style>
