<script lang="ts">
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import DemoSection from '../_DemoSection.svelte';
  import ControlGroup from '$lib/components/primitives/ControlGroup.svelte';
  import { portal } from '$lib/components/primitives/portal.js';

  let exportFormat = $state('png');
  let splitMenuOpen = $state(false);
  let splitChoice = $state('PNG');
  // bind:this on a Svelte component returns the component instance, not a DOM node.
  // We bind to a wrapper <span> instead — that IS a real HTMLElement with
  // getBoundingClientRect() and contains().
  let groupWrapperEl = $state<HTMLSpanElement | null>(null);
  let menuTop = $state(0);
  let menuLeft = $state(0);
  let menuMinWidth = $state(0);

  const splitOptions = ['PNG', 'SVG', 'WebP', 'JPEG'];

  function toggleSplitMenu() {
    if (splitMenuOpen) {
      splitMenuOpen = false;
      return;
    }
    if (groupWrapperEl) {
      const rect = groupWrapperEl.getBoundingClientRect();
      menuTop = rect.bottom + 4;
      menuLeft = rect.left;
      menuMinWidth = rect.width;
    }
    splitMenuOpen = true;
  }

  $effect(() => {
    if (!splitMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (!groupWrapperEl?.contains(e.target as Node)) splitMenuOpen = false;
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  });

  const exportFormats = [
    { value: 'png', label: 'PNG' },
    { value: 'svg', label: 'SVG' },
    { value: 'webp', label: 'WebP' },
  ];

  const CARET = `<svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor"><path d="M1.2 3.3a1 1 0 011.4-.1L6 6.3l3.3-3.1a1 1 0 111.3 1.5L6.7 8.4a1 1 0 01-1.3 0L1.3 4.8a1 1 0 01-.1-1.4z"/></svg>`;
</script>

<DemoSection
  title="Default — connected"
  description="Connected mode collapses shared borders and squares the inner corners. The outer ends keep the standard border-radius."
  usage={`<ButtonGroup>
  <Button onclick={handlePng}>Export PNG</Button>
  <Button onclick={handleSvg}>Export SVG</Button>
</ButtonGroup>`}
>
  <ControlGroup label="Export">
    <ButtonGroup>
      <Button onclick={() => {}}>Export PNG</Button>
      <Button onclick={() => {}}>Export SVG</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Full width"
  description="fullWidth makes the group fill its container and each child share the available width equally. Used for the export actions in the Fidenza sidebar."
  usage={`<ButtonGroup fullWidth>
  <Button onclick={handlePng}>Export PNG</Button>
  <Button onclick={handleSvg}>Export SVG</Button>
</ButtonGroup>`}
>
  <ControlGroup label="Export">
    <ButtonGroup fullWidth>
      <Button onclick={() => {}}>Export PNG</Button>
      <Button onclick={() => {}}>Export SVG</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Spaced"
  description="Spaced mode keeps each button independent (no shared border, full border-radius) and adds a gap between them. Use for related but visually separate actions."
  usage={`<ButtonGroup variant="spaced" gap={6}>
  <Button onclick={handleUndo}>Undo</Button>
  <Button onclick={handleRedo}>Redo</Button>
</ButtonGroup>`}
>
  <ControlGroup label="History">
    <ButtonGroup variant="spaced">
      <Button onclick={() => {}}>Undo</Button>
      <Button onclick={() => {}}>Redo</Button>
      <Button onclick={() => {}}>Reset</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Vertical"
  description='orientation="vertical" stacks children and applies border-radius to the top and bottom ends.'
  usage={`<ButtonGroup orientation="vertical" fullWidth>
  <Button onclick={handleA}>Option A</Button>
  <Button onclick={handleB}>Option B</Button>
  <Button onclick={handleC}>Option C</Button>
</ButtonGroup>`}
>
  <ControlGroup label="Actions">
    <ButtonGroup orientation="vertical" fullWidth>
      <Button onclick={() => {}}>Export PNG</Button>
      <Button onclick={() => {}}>Export SVG</Button>
      <Button onclick={() => {}}>Copy URL</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Split button"
  description="Two connected buttons where the first triggers the primary action and the second (narrow, caret-only) opens a menu of alternatives. No special component needed — standard ButtonGroup with a small icon Button."
  usage={`<ButtonGroup>
  <Button onclick={exportPrimary}>Export PNG</Button>
  <Button onclick={openMenu} aria-label="More export options">
    {<!-- caret SVG -->}
  </Button>
</ButtonGroup>`}
>
  <ControlGroup label="Export — {splitChoice}">
    <span bind:this={groupWrapperEl} style="display: inline-flex;">
      <ButtonGroup>
        <Button onclick={() => { splitMenuOpen = false; }}>Export {splitChoice}</Button>
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        <Button
          onclick={toggleSplitMenu}
          aria-label="More export options"
          aria-expanded={splitMenuOpen}
        >{@html CARET}</Button>
      </ButtonGroup>
    </span>

    {#if splitMenuOpen}
      <div
        use:portal
        class="split-menu"
        role="menu"
        style:position="fixed"
        style:top="{menuTop}px"
        style:left="{menuLeft}px"
        style:min-width="{menuMinWidth}px"
      >
        {#each splitOptions as opt (opt)}
          <button
            class="split-menu-item"
            class:is-active={opt === splitChoice}
            role="menuitem"
            onclick={() => { splitChoice = opt; splitMenuOpen = false; }}
          >
            Export {opt}
          </button>
        {/each}
      </div>
    {/if}
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Mixed controls"
  description="Any control can be a child. A Select connected to a Button is a common pattern for parameterised actions — the Select picks the format, the Button triggers the export."
  usage={`<ButtonGroup>
  <Select bind:value={format} {options} variant="compact" />
  <Button onclick={handleExport}>Export</Button>
</ButtonGroup>`}
>
  <ControlGroup label="Export as">
    <ButtonGroup>
      <Select bind:value={exportFormat} options={exportFormats} variant="compact" />
      <Button onclick={() => {}}>Export</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<DemoSection
  title="Disabled"
  description="disabled=true uses the HTML inert attribute to block all children simultaneously — no pointer events, no focus, removed from the accessibility tree."
  usage={`<ButtonGroup disabled>
  <Button onclick={handleA}>Export PNG</Button>
  <Button onclick={handleB}>Export SVG</Button>
</ButtonGroup>`}
>
  <ControlGroup label="Export (unavailable)">
    <ButtonGroup fullWidth disabled>
      <Button onclick={() => {}}>Export PNG</Button>
      <Button onclick={() => {}}>Export SVG</Button>
    </ButtonGroup>
  </ControlGroup>
</DemoSection>

<style>
  /* Split button demo — portaled menu */
  .split-menu {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow);
    z-index: 10;
    overflow: hidden;
  }

  .split-menu-item {
    display: block;
    width: 100%;
    padding: 6px 10px;
    border: none;
    background: none;
    text-align: left;
    font-family: var(--font-sans);
    font-size: 11px;
    color: var(--text);
    cursor: pointer;
  }

  .split-menu-item:hover {
    background: var(--bg-hover);
  }

  .split-menu-item.is-active {
    color: var(--accent);
    font-weight: 500;
  }
</style>
