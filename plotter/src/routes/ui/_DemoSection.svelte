<script lang="ts">
  /**
   * Showcase section for the /ui component library.
   *
   * Renders a named example with an optional description, a resizable
   * sidebar-simulation panel containing the demo controls, and an
   * optional usage snippet showing the key props.
   */
  import type { Snippet } from 'svelte';

  let {
    title,
    description = '',
    usage = '',
    children,
  }: {
    title: string;
    description?: string;
    usage?: string;
    children?: Snippet;
  } = $props();
</script>

<div class="demo-section">
  <div class="section-meta">
    <h2 class="section-title">{title}</h2>
    {#if description}
      <p class="section-desc">{description}</p>
    {/if}
  </div>

  <div class="section-panel">
    <div class="panel-content">
      {@render children?.()}
    </div>
  </div>

  {#if usage}
    <pre class="usage-snippet">{usage}</pre>
  {/if}
</div>

<style>
  .demo-section {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .section-title {
    font-size: 1.3rem;
    font-weight: 600;
    color: var(--text);
    font-family: var(--font-sans);
    margin: 0;
  }

  .section-desc {
    font-size: 1.2rem;
    color: var(--text-muted);
    line-height: 1.6;
    margin: 0.3rem 0 0;
    max-width: 44rem;
  }

  /* Resizable sidebar-simulation panel */
  .section-panel {
    width: 30rem;
    min-width: 18rem;
    max-width: 52rem;
    resize: horizontal;
    overflow: auto;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
  }

  .panel-content {
    padding: 1.4rem;
    display: flex;
    flex-direction: column;
  }

  .usage-snippet {
    font-family: var(--font-mono);
    font-size: 1.1rem;
    line-height: 1.7;
    color: var(--text-muted);
    background: var(--bg-neutral);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 1rem 1.4rem;
    white-space: pre;
    overflow-x: auto;
    width: fit-content;
    max-width: 100%;
    margin: 0;
  }
</style>
