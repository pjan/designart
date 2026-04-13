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

  <!-- svelte-ignore a11y_consider_explicit_label — label is provided by the surrounding ControlGroup -->
  <button
    class="switch-track"
    role="switch"
    aria-checked={checked}
    aria-disabled={loading || undefined}
    disabled={disabled || undefined}
    onclick={handleClick}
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
    gap: 8px;
  }

  /* ── Size tokens ────────────────────────────────────────────────────────────
     All positions are inside the 1px border, so inner_w = sw-w − 2, inner_h = sw-h − 2.

     --sw-w      : track outer width
     --sw-h      : track outer height
     --sw-t      : thumb size (square) = inner_h − 2×inset
     --sw-inset  : equal gap on all four sides between thumb and inner track edge
     --sw-on     : thumb left when checked = inner_w − sw-t − inset
     --sw-radius : track border-radius
     --sw-fs     : status label font size
  */

  .size-xs {
    --sw-w: 24px;
    --sw-h: 14px;
    --sw-t: 10px;    /* inner_h(12) − 2×1 = 10 → square, 1px inset all sides */
    --sw-inset: 1px;
    --sw-on: 11px;   /* inner_w(22) − 10 − 1 = 11 */
    --sw-radius: 4px; /* 6px would be 43% of height — too round */
    --sw-fs: 10px;
  }

  .size-sm {
    --sw-w: 30px;
    --sw-h: 18px;
    --sw-t: 14px;    /* inner_h(16) − 2×1 = 14 → square, 1px inset all sides */
    --sw-inset: 1px;
    --sw-on: 13px;   /* inner_w(28) − 14 − 1 = 13 */
    --sw-radius: var(--radius-sm); /* 6px */
    --sw-fs: 11px;
  }

  .size-md {
    --sw-w: 40px;
    --sw-h: 24px;
    --sw-t: 18px;    /* inner_h(22) − 2×2 = 18 → square, 2px inset all sides */
    --sw-inset: 2px;
    --sw-on: 18px;   /* inner_w(38) − 18 − 2 = 18 */
    --sw-radius: var(--radius-sm); /* 6px — matches Button, SegmentedControl */
    --sw-fs: 12px;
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
      0 1px 3px color-mix(in srgb, var(--gray-900) 15%, transparent),
      0 0 0 0.5px color-mix(in srgb, var(--gray-900) 6%, transparent);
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
