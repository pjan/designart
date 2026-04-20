<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title = '', children, header, toolbar }: { title?: string; children?: Snippet; header?: Snippet; toolbar?: Snippet } = $props();
</script>

<aside class="parameter-panel">
  {#if title || header}
    <header class="panel-header">
      {#if title}<h2 class="panel-title">{title}</h2>{/if}
      {@render header?.()}
    </header>
  {/if}
  {#if toolbar}
    <div class="panel-toolbar">
      {@render toolbar()}
    </div>
  {/if}
  <div class="panel-content">
    {@render children?.()}
  </div>
</aside>

<style>
  .parameter-panel {
    width: 300px;
    flex-shrink: 0;
    height: 100%;
    min-height: 0;
    background: var(--bg);
    border-right: 1px solid var(--border-light);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .panel-header {
    padding: 14px 16px 10px;
    border-bottom: 1px solid var(--border-light);
    flex-shrink: 0;
  }

  .panel-toolbar {
    padding: 10px 16px;
    border-bottom: 1px solid var(--border-light);
    flex-shrink: 0;
  }

  .panel-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--text);
  }

  .panel-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    scrollbar-width: none; /* Firefox */
  }

  .panel-content::-webkit-scrollbar {
    display: none; /* Chrome, Safari, Edge */
  }
</style>
