<script lang="ts">
  import { ALGORITHMS } from '$algorithms/index.ts';

  const count = $derived(ALGORITHMS.length);
</script>

<div class="welcome">
  <div class="welcome-content">
    <p class="eyebrow">Nothing running. Yet.</p>
    <h1 class="title">Pick a sketch and stir things up.</h1>
    <p class="subtitle">
      {#if count === 0}
        The rail is taking a quiet day off. Add an algorithm and this place wakes up fast.
      {:else if count === 1}
        One algorithm is ready in the rail. Give it a click and let it make a mess.
      {:else}
        {count} algorithms are waiting in the rail. Choose one and see where it wants to go.
      {/if}
    </p>
    <p class="hint">No pressure. The blank canvas is doing great.</p>
  </div>
</div>

<style>
  .welcome {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    min-height: 100%;
    width: 100%;
    padding: 4.8rem;
    box-sizing: border-box;
  }

  .welcome-content {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    max-width: 48rem;
  }

  .eyebrow {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 500;
    color: var(--text-subtle);
    letter-spacing: 0.02em;
  }

  .title {
    margin: 0;
    font-size: 3rem;
    line-height: 1.15;
    font-weight: 600;
    color: var(--text);
    text-wrap: balance;
    max-width: 20ch;
  }

  .subtitle,
  .hint {
    margin: 0;
    font-size: 1.4rem;
    color: var(--text-muted);
    line-height: 1.5;
    text-wrap: pretty;
  }

  .subtitle {
    max-width: 34rem;
  }

  .hint {
    color: var(--text-subtle);
    font-size: 1.25rem;
  }
</style>
