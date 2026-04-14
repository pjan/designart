<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, children }: { label: string; children?: Snippet } = $props();
</script>

<div class="control-group">
  <span class="group-label">{label}</span>
  {@render children?.()}
</div>

<style>
  .control-group {
    margin-bottom: 0.8rem;
  }

  .group-label {
    display: block;
    margin-bottom: 0.3rem;
    font-size: 1.1rem;
    font-weight: 500;
    color: var(--text-muted);
  }
</style>
