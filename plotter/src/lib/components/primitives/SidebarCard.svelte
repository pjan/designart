<script lang="ts">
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
    padding: 1rem 1.2rem;
    margin-bottom: 0.6rem;
  }
</style>
