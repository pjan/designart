<script lang="ts">
  /**
   * Card container for grouping related controls.
   * Compose with ControlGroup, CardDivider, and SidebarCardHeader.
   *
   * @component
   * @example
   * <SidebarCard>
   *   <ControlGroup label="Setting">
   *     <input type="text" />
   *   </ControlGroup>
   * </SidebarCard>
   */
  import type { Snippet } from 'svelte';

  let { children }: { children?: Snippet } = $props();
</script>

<div class="sidebar-card">
  {@render children?.()}
</div>

<style>
  .sidebar-card {
    background: var(--background-offset);
    border: 1px solid var(--gray-100);
    border-radius: var(--radius);
    padding: 10px 12px;
    margin-bottom: 6px;
  }
</style>
