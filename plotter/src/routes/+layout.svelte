<script lang="ts">
  import { page } from '$app/state';
  import '$lib/styles/global.css';
  import { ALGORITHMS } from '$lib/algorithms/index.ts';
  import IconRail from '$lib/components/app/IconRail.svelte';
  // Side-effect imports: each triggers algorithm self-registration.
  // Add one line here for each new algorithm.
  import '$lib/algorithms/fidenza/index.ts';

  let { children } = $props();

  // Derive active algorithm id from current path: /fidenza → 'fidenza', / → null
  const activeId = $derived(page.url.pathname === '/' ? null : page.url.pathname.slice(1));

  // /ui/* routes are a standalone showcase — no app shell, no nav
  const isUiRoute = $derived(page.url.pathname.startsWith('/ui'));
</script>

<svelte:boundary>
  {#if isUiRoute}
    {@render children()}
  {:else}
    <div class="app">
      <IconRail algorithms={ALGORITHMS} {activeId} />
      <main class="content">
        {@render children()}
      </main>
    </div>
  {/if}

  {#snippet failed(error)}
    <div class="error-boundary">
      <p>Something went wrong.</p>
      <pre>{error instanceof Error ? error.message : String(error)}</pre>
    </div>
  {/snippet}
</svelte:boundary>

<style>
  .app {
    display: flex;
    height: 100vh;
    overflow: hidden;
  }

  .content {
    flex: 1;
    overflow: hidden;
    display: flex;
  }

  .error-boundary {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    gap: 1.2rem;
    color: var(--color-error);
    font-family: var(--font-mono);
    font-size: 1.3rem;
  }
</style>
