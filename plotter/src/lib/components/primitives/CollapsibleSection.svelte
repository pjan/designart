<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    collapsed = $bindable(false),
    children,
  }: {
    title: string;
    collapsed?: boolean;
    children?: Snippet;
  } = $props();

  function toggle() {
    collapsed = !collapsed;
  }
</script>

<div class="collapsible-section">
  <button
    class="header"
    onclick={toggle}
    aria-expanded={!collapsed}
    aria-controls="collapsible-{title}"
  >
    <span class="toggle-icon" class:is-collapsed={collapsed}>&#9660;</span>
    {title}
  </button>
  <div id="collapsible-{title}" class="content" class:is-collapsed={collapsed}>
    {@render children?.()}
  </div>
</div>

<style>
  .collapsible-section {
    margin-bottom: 2rem;
  }

  .header {
    font-size: 1.3rem;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 1rem;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    cursor: pointer;
    user-select: none;
    background: none;
    border: none;
    padding: 0;
    font-family: inherit;
    width: 100%;
    text-align: left;
  }

  .toggle-icon {
    font-size: 0.9rem;
    transition: transform 0.2s;
    color: var(--text-subtle);
  }

  .toggle-icon.is-collapsed {
    transform: rotate(-90deg);
  }

  .content {
    overflow: hidden;
  }

  .content.is-collapsed {
    display: none;
  }
</style>
