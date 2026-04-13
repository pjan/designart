<script lang="ts">
  /**
   * Layout container for related action controls. Arranges children in a
   * connected (flush borders) or spaced (gap) row or column.
   *
   * Works with any child element — Button, Select, icon
   * buttons, or arbitrary HTML. No selection semantics: use SegmentedControl
   * for mutually-exclusive choices.
   *
   * @component
   * @example
   * <!-- Connected export actions -->
   * <ButtonGroup fullWidth>
   *   <Button onclick={exportPng}>Export PNG</Button>
   *   <Button onclick={exportSvg}>Export SVG</Button>
   * </ButtonGroup>
   *
   * @example
   * <!-- Split button (action + caret dropdown) -->
   * <ButtonGroup>
   *   <Button onclick={primary}>Publish</Button>
   *   <Button onclick={openMenu} aria-label="More options">▾</Button>
   * </ButtonGroup>
   */

  import type { Snippet } from 'svelte';

  let {
    variant = 'connected' as 'connected' | 'spaced',
    orientation = 'horizontal' as 'horizontal' | 'vertical',
    fullWidth = false,
    gap = 6,
    disabled = false,
    children,
  }: {
    variant?: 'connected' | 'spaced';
    orientation?: 'horizontal' | 'vertical';
    fullWidth?: boolean;
    gap?: number;
    disabled?: boolean;
    children?: Snippet;
  } = $props();

  let containerEl = $state<HTMLDivElement | null>(null);

  // Set `inert` imperatively — Svelte's compiler doesn't recognise it as a
  // boolean attribute so declarative binding is unreliable across environments.
  $effect(() => {
    if (containerEl) {
      if (disabled) {
        containerEl.setAttribute('inert', '');
      } else {
        containerEl.removeAttribute('inert');
      }
    }
  });
</script>

<div
  class="button-group"
  class:is-connected={variant === 'connected'}
  class:is-spaced={variant === 'spaced'}
  class:is-horizontal={orientation === 'horizontal'}
  class:is-vertical={orientation === 'vertical'}
  class:is-fullwidth={fullWidth}
  class:is-disabled={disabled}
  style:--bg-gap="{gap / 10}rem"
  bind:this={containerEl}
>
  {@render children?.()}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .button-group {
    display: inline-flex;
    flex-direction: row;
    align-items: stretch;
  }

  .button-group.is-vertical {
    flex-direction: column;
  }

  .button-group.is-fullwidth {
    display: flex;
    width: 100%;
  }

  /* ── Spaced mode — gap between discrete children ─────────────────────────── */

  .button-group.is-spaced {
    gap: var(--bg-gap);
  }

  /* ── Connected mode — flush children, shared borders ────────────────────── */

  /* ── Horizontal connected ─────── */

  /* Step 1: zero all radii on every direct child */
  .button-group.is-connected.is-horizontal > :global(*) {
    border-radius: 0;
  }

  /* Step 2: restore leading (left) radius on first child */
  .button-group.is-connected.is-horizontal > :global(*:first-child) {
    border-top-left-radius: var(--radius-sm);
    border-bottom-left-radius: var(--radius-sm);
  }

  /* Step 3: restore trailing (right) radius on last child */
  .button-group.is-connected.is-horizontal > :global(*:last-child) {
    border-top-right-radius: var(--radius-sm);
    border-bottom-right-radius: var(--radius-sm);
  }

  /* Collapse the shared border between adjacent children */
  .button-group.is-connected.is-horizontal > :global(*:not(:first-child)) {
    margin-left: -1px;
  }

  /* ── Vertical connected ─────── */

  .button-group.is-connected.is-vertical > :global(*) {
    border-radius: 0;
  }

  .button-group.is-connected.is-vertical > :global(*:first-child) {
    border-top-left-radius: var(--radius-sm);
    border-top-right-radius: var(--radius-sm);
  }

  .button-group.is-connected.is-vertical > :global(*:last-child) {
    border-bottom-left-radius: var(--radius-sm);
    border-bottom-right-radius: var(--radius-sm);
  }

  .button-group.is-connected.is-vertical > :global(*:not(:first-child)) {
    margin-top: -1px;
  }

  /* ── Active item elevation (hover / focus) ───────────────────────────────── */
  /* Raise the hovered/focused child above its siblings so its border
     renders on top of the collapsed shared border. */

  .button-group.is-connected > :global(*:hover),
  .button-group.is-connected > :global(*:focus-visible) {
    position: relative;
    z-index: 1;
  }

  /* ── Full-width children ──────────────────────────────────────────────────── */

  .button-group.is-fullwidth > :global(*) {
    flex: 1;
  }

  /* ── Disabled (via inert) ─────────────────────────────────────────────────── */

  .button-group.is-disabled {
    opacity: 0.5;
  }
</style>
