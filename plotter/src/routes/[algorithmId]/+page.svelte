<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { getAlgorithm } from '$lib/algorithms/index.ts';
  import { appState } from '$lib/app-state.svelte.ts';
  import { decodeState, encodeState } from '$lib/core/url-state.ts';
  import ParameterPanel from '$lib/components/app/ParameterPanel.svelte';
  import SketchCanvas from '$lib/components/app/SketchCanvas.svelte';

  const algo = $derived(
    page.params.algorithmId ? getAlgorithm(page.params.algorithmId) : undefined,
  );

  // Read page.params directly (not via $derived) to initialise store synchronously.
  // This ensures Panel never receives an empty object on first render.
  // The $effect below handles algo changes on client-side navigation.
  const _initAlgo = page.params.algorithmId
    ? getAlgorithm(page.params.algorithmId)
    : undefined;
  let store: Record<string, unknown> = $state(
    _initAlgo ? appState.getOrCreateStore(_initAlgo) : {},
  );

  $effect(() => {
    const a = algo;
    if (a) store = appState.getOrCreateStore(a);
  });

  const isDirty = $derived(algo ? appState.isDirty(algo.id, store) : false);

  // Canvas has not yet been generated since the page loaded
  let hasGenerated = $state(false);

  // Regenerate should run on the first click (canvas is blank) OR when params changed
  const canRegenerate = $derived(!hasGenerated || isDirty);

  let canvasRef: { generate(): void; exportSvg(): void } | undefined = $state();

  // Guard: prevent URL sync effect from overwriting the hash before onMount reads it
  let initialized = $state(false);

  onMount(() => {
    const a = algo;
    if (a) {
      const decoded = decodeState(window.location.hash);
      if (decoded?.params) {
        Object.assign(store, decoded.params);
        appState.commit(a.id, store);
      }
    }
    initialized = true;
  });

  // Keep URL hash in sync with current params
  $effect(() => {
    if (!initialized || !algo || Object.keys(store).length === 0) return;
    window.location.hash = encodeState(store).slice(1);
  });

  function handleRegenerate(): void {
    const a = algo;
    if (!a || !canRegenerate) return;
    appState.commit(a.id, store);
    canvasRef?.generate();
    hasGenerated = true;
  }

  function handleExportSvg(): void {
    canvasRef?.exportSvg();
  }
</script>

{#if algo}
  <div class="algorithm-page">
    <ParameterPanel title={algo.name}>
      {@const Panel = algo.Panel}
      <Panel {store} onRegenerate={handleRegenerate} {canRegenerate} onExportSvg={handleExportSvg} />
    </ParameterPanel>
    <div class="canvas-area">
      <SketchCanvas
        bind:this={canvasRef}
        algorithm={algo}
        params={store}
      />
    </div>
  </div>
{:else}
  <div class="not-found">
    <p>Algorithm "<strong>{page.params.algorithmId}</strong>" not found.</p>
  </div>
{/if}

<style>
  .algorithm-page {
    display: flex;
    height: 100%;
    width: 100%;
    overflow: hidden;
  }

  .canvas-area {
    flex: 1;
    overflow: hidden;
    display: flex;
  }

  .not-found {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    width: 100%;
    font-size: 13px;
    color: var(--text-muted);
  }

  .not-found strong {
    color: var(--text);
  }
</style>
