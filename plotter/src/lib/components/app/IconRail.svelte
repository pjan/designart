<script lang="ts">
  import type { Algorithm } from '$algorithms/types.ts';

  let {
    algorithms,
    activeId,
  }: {
    algorithms: ReadonlyArray<Algorithm>;
    activeId: string | null;
  } = $props();
</script>

<nav class="icon-rail">
  {#each algorithms as algo (algo.id)}
    {@const Icon = algo.icon}
    <a
      href="/{algo.id}"
      class="rail-item"
      class:active={activeId === algo.id}
      title={algo.name}
      aria-label={algo.name}
      aria-current={activeId === algo.id ? 'page' : undefined}
    >
      <span class="icon"><Icon /></span>
      <span class="label">{algo.name}</span>
    </a>
  {/each}

  {#if algorithms.length === 0}
    <p class="empty">No algorithms</p>
  {/if}
</nav>

<style>
  .icon-rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 65px;
    flex-shrink: 0;
    background: var(--bg-neutral);
    border-right: 1px solid var(--border-light);
    padding: 8px 0;
    gap: 2px;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .rail-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 56px;
    padding: 8px 4px;
    border: none;
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
    color: var(--text-subtle);
    font-family: var(--font-sans);
    text-decoration: none;
    transition: color 0.15s;
  }

  .rail-item:hover {
    color: var(--text-muted);
  }

  .rail-item.active {
    color: var(--text);
  }

  /* Icon badge — dark rounded container on active item only */
  .icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    transition: background 0.15s;
  }

  .rail-item:hover .icon {
    background: var(--gray-200);
  }

  .rail-item.active .icon {
    background: var(--gray-800);
    color: white;
  }

  .label {
    font-size: 9px;
    font-weight: 500;
    text-align: center;
    line-height: 1.2;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 100%;
  }

  .empty {
    font-size: 9px;
    color: var(--text-subtle);
    text-align: center;
    padding: 12px 4px;
    line-height: 1.4;
  }
</style>
