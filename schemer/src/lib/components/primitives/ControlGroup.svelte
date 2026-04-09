<script lang="ts">
  /**
   * Labeled control group: a label above a control.
   *
   * @component
   * @example
   * <ControlGroup label="Gray tint">
   *   <DropdownSelect ... />
   * </ControlGroup>
   */
  import type { Snippet } from 'svelte';

  let { label, children }: { label: string; children?: Snippet } = $props();
</script>

<div class="control-group">
  <span class="group-label">{label}</span>
  {@render children?.()}
</div>

<style>
  .control-group {
    margin-bottom: 8px;
  }

  .group-label {
    display: block;
    margin-bottom: 3px;
    font-size: 11px;
    font-weight: 500;
    color: var(--text);
  }
</style>
