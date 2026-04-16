<script lang="ts">
  import { page } from '$app/state';
  import { components } from './_registry.js';

  let { children } = $props();

  const activeSlug = $derived(page.url.pathname.split('/')[2] ?? '');
</script>

<div class="ui-shell">
  <nav class="sidebar">
    <div class="sidebar-header">
      <span class="sidebar-wordmark">plotter</span>
      <span class="sidebar-section">Components</span>
    </div>
    <ul class="nav-list">
      {#each components as comp (comp.slug)}
        <li>
          <a
            href="/ui/{comp.slug}"
            class="nav-link"
            class:is-active={activeSlug === comp.slug}
          >
            {comp.label}
          </a>
        </li>
      {/each}
    </ul>
  </nav>

  <div class="content">
    {@render children()}
  </div>
</div>

<style>
  .ui-shell {
    display: flex;
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: var(--bg-neutral);
    width: 100%;
  }

  .sidebar {
    width: 22rem;
    flex-shrink: 0;
    height: 100%;
    overflow-y: auto;
    background: var(--bg);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
  }

  .sidebar-header {
    padding: 1.8rem 1.6rem 1.2rem;
    border-bottom: 1px solid var(--border-light);
    position: sticky;
    top: 0;
    background: var(--bg);
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .sidebar-wordmark {
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--text);
    font-family: var(--font-sans);
    letter-spacing: -0.01em;
  }

  .sidebar-section {
    font-size: 1rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-muted);
  }

  .nav-list {
    list-style: none;
    padding: 0.8rem;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  .nav-link {
    display: block;
    padding: 0.6rem 1rem;
    border-radius: var(--radius-sm);
    font-size: 1.3rem;
    font-family: var(--font-sans);
    color: var(--text-muted);
    text-decoration: none;
    transition:
      background 0.1s,
      color 0.1s;
  }

  .nav-link:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  .nav-link.is-active {
    background: var(--blue-100);
    color: var(--accent);
    font-weight: 500;
  }

  .content {
    flex: 1;
    overflow-y: auto;
    min-width: 0;
    min-height: 0;
  }

  .content > :global(*) {
    min-width: 0;
  }
</style>
