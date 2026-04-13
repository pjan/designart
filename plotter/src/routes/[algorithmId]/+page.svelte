<script lang="ts">
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { getAlgorithm } from '$lib/algorithms/index.ts';
  import { appState } from '$lib/app-state.svelte.ts';
  import {
    decodeState,
    encodeState,
    isExploreHash,
    decodeExploreHash,
    encodeExploreHash,
  } from '$lib/core/url-state.ts';
  import ParameterPanel from '$lib/components/app/ParameterPanel.svelte';
  import SketchCanvas from '$lib/components/app/SketchCanvas.svelte';
  import ExplorePanel from '$lib/components/app/ExplorePanel.svelte';
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';

  const algo = $derived(
    page.params.algorithmId ? getAlgorithm(page.params.algorithmId) : undefined,
  );

  // Read page.params directly (not via $derived) to initialise store synchronously.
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

  let hasGenerated = $state(false);
  const canRegenerate = $derived(!hasGenerated || isDirty);

  let canvasRef: { generate(): void; exportSvg(): void } | undefined = $state();

  // Guard: prevent URL sync effect from overwriting the hash before onMount reads it
  let initialized = $state(false);

  // ── Explore/Expert mode state ─────────────────────────────────────────────

  let currentMode: 'explore' | 'expert' = $state('explore');
  let currentExploreSeed: number = $state(0);
  let currentTraits: Record<string, string> & { entropy: number; version: number } = $state(
    { entropy: 0, version: 0 } as Record<string, string> & { entropy: number; version: number },
  );
  let exploreLockedTraits: Set<string> = $state(new Set());

  const modeToggleValue = $derived(currentMode);
  const modeOptions = [
    { value: 'explore', label: 'Explore' },
    { value: 'expert', label: 'Expert' },
  ];

  // Whether "Back to Explore" is possible (has a stored explore seed)
  const canSwitchToExplore = $derived(
    store.exploreSeed != null && algo?.exploreSpec != null,
  );

  // ── Init ──────────────────────────────────────────────────────────────────

  onMount(() => {
    const a = algo;
    if (!a) { initialized = true; return; }

    const hash = window.location.hash;
    const spec = a.exploreSpec;

    if (spec && isExploreHash(hash)) {
      // Explore mode from URL
      const seed = decodeExploreHash(hash)!;
      startInExploreMode(seed);
    } else if (hash && hash !== '#') {
      // Expert mode from URL
      const decoded = decodeState(hash);
      if (decoded?.params) {
        Object.assign(store, decoded.params);
        appState.commit(a.id, store);
      }
      currentMode = 'expert';
    } else if (spec) {
      // No hash, algo supports explore → random explore seed
      startInExploreMode(generateRandomExploreSeed());
    } else {
      // No hash, no explore → expert defaults
      currentMode = 'expert';
    }

    initialized = true;
  });

  // ── URL hash sync (expert mode only) ──────────────────────────────────────

  $effect(() => {
    if (!initialized || !algo || Object.keys(store).length === 0) return;
    if (currentMode !== 'expert') return;
    window.location.hash = encodeState(store).slice(1);
  });

  // ── Explore mode functions ────────────────────────────────────────────────

  function generateRandomExploreSeed(): number {
    const spec = algo?.exploreSpec;
    if (!spec) return 0;
    const traits = spec.randomTraits(new Set(), currentTraits);
    const entropy = Math.floor(Math.random() * 2048);
    return spec.encodeSeed(traits, entropy);
  }

  function startInExploreMode(seed: number): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    currentExploreSeed = seed;
    currentTraits = spec.decodeSeed(seed);
    Object.assign(store, spec.traitsToParams(currentTraits));
    currentMode = 'explore';
    window.location.hash = encodeExploreHash(seed).slice(1);

    // Trigger render
    requestAnimationFrame(() => {
      appState.commit(a.id, store);
      canvasRef?.generate();
      hasGenerated = true;
    });
  }

  function switchToExpert(): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    // Merge current traits into store params
    Object.assign(store, spec.traitsToParams(currentTraits));
    store.exploreSeed = currentExploreSeed;
    currentMode = 'expert';
    // Expert hash sync will fire via $effect
    // NO re-render — canvas is already correct
  }

  function switchToExplore(): void {
    const seed = store.exploreSeed;
    if (seed == null || typeof seed !== 'number') return;
    startInExploreMode(seed);
  }

  function handleModeToggle(v: string): void {
    if (v === 'expert' && currentMode === 'explore') {
      switchToExpert();
    } else if (v === 'explore' && currentMode === 'expert') {
      switchToExplore();
    }
  }

  // ── Explore handlers ──────────────────────────────────────────────────────

  function handleTraitChange(key: string, value: string): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    (currentTraits as Record<string, string>)[key] = value;

    // superBlocks forces sharp angles
    if (key === 'rendering' && value === 'superBlocks') {
      (currentTraits as Record<string, string>).angles = 'sharp';
    }

    currentExploreSeed = spec.encodeSeed(currentTraits, currentTraits.entropy);
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
    canvasRef?.generate();
    hasGenerated = true;
  }

  function handleLockToggle(key: string): void {
    const next = new Set(exploreLockedTraits);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    exploreLockedTraits = next;
  }

  function handleSeedChange(seed: number): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    currentExploreSeed = seed;
    currentTraits = spec.decodeSeed(seed);
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(seed).slice(1);
    appState.commit(a.id, store);
    canvasRef?.generate();
    hasGenerated = true;
  }

  function handleNewSeed(): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    const newTraits = spec.randomTraits(exploreLockedTraits, currentTraits);
    const newEntropy = Math.floor(Math.random() * 2048);
    currentExploreSeed = spec.encodeSeed(newTraits, newEntropy);
    currentTraits = spec.decodeSeed(currentExploreSeed);
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
    canvasRef?.generate();
    hasGenerated = true;
  }

  // ── Expert mode handlers ──────────────────────────────────────────────────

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
      {#snippet header()}
        {#if algo.exploreSpec}
          <div class="mode-toggle">
            <SegmentedControl
              value={modeToggleValue}
              options={canSwitchToExplore
                ? modeOptions
                : modeOptions.map((o) => o.value === 'explore' ? { ...o, disabled: true } : o)}
              onchange={handleModeToggle}
              size="md"
              fullWidth
            />
          </div>
        {/if}
      {/snippet}
      {#if currentMode === 'explore' && algo.exploreSpec}
        <ExplorePanel
          exploreSpec={algo.exploreSpec}
          {currentTraits}
          lockedTraits={exploreLockedTraits}
          onTraitChange={handleTraitChange}
          onLockToggle={handleLockToggle}
          {currentExploreSeed}
          onSeedChange={handleSeedChange}
          onNewSeed={handleNewSeed}
          onExportSvg={handleExportSvg}
        />
      {:else}
        {@const Panel = algo.Panel}
        <Panel {store} onRegenerate={handleRegenerate} {canRegenerate} onExportSvg={handleExportSvg} onSwitchToExplore={canSwitchToExplore ? switchToExplore : undefined} />
      {/if}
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

  .mode-toggle {
    margin-top: 1rem;
  }
</style>
