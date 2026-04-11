<script lang="ts">
  import { ALGORITHMS } from '$algorithms/index.ts';

  const count = $derived(ALGORITHMS.length);
</script>

<div class="welcome">
  <div class="welcome-content">
    <h2 class="title">Plotter</h2>
    <p class="subtitle">
      {#if count === 0}
        No algorithms registered yet.
      {:else if count === 1}
        1 algorithm available. Select it from the rail to get started.
      {:else}
        {count} algorithms available. Select one from the rail to get started.
      {/if}
    </p>
  </div>
</div>

<style>
  .welcome {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 32px;
  }

  .welcome-content {
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .title {
    font-size: 20px;
    font-weight: 600;
    color: var(--text);
  }

  .subtitle {
    font-size: 13px;
    color: var(--text-muted);
    line-height: 1.5;
    max-width: 280px;
  }
</style>
