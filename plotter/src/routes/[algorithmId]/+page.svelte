<script lang="ts">
  import { page } from '$app/state';
  import { onMount, tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { getAlgorithm } from '$lib/algorithms/index.ts';
  import { appState } from '$lib/app-state.svelte.ts';
  import type {
    ExploreTraitsState,
    SketchAnimationSettings,
    SketchAnimationState,
    SketchGenerateOptions,
  } from '$lib/algorithms/types.ts';
  import { moduleLabCanAnimate } from '$lib/algorithms/module-lab/animation-controls.ts';
  import type { ModuleLabParams } from '$lib/algorithms/module-lab/params.ts';
  import SimulationTransportOverlay from '$lib/algorithms/module-lab/SimulationTransportOverlay.svelte';
  import { isExploreHash, decodeExploreHash, encodeExploreHash } from '$lib/core/url-state.ts';
  import AlgorithmAboutOverlay from '$lib/components/app/AlgorithmAboutOverlay.svelte';
  import ParameterPanel from '$lib/components/app/ParameterPanel.svelte';
  import SketchCanvas from '$lib/components/app/SketchCanvas.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import SegmentedControl from '$lib/components/primitives/SegmentedControl.svelte';
  import { downloadPng } from '$lib/core/export.ts';

  const algo = $derived(
    page.params.algorithmId ? getAlgorithm(page.params.algorithmId) : undefined,
  );

  // Read page.params directly (not via $derived) to initialise store synchronously.
  const _initAlgo = page.params.algorithmId ? getAlgorithm(page.params.algorithmId) : undefined;
  type ParamStore = object & { exploreSeed?: number | null };
  let store: ParamStore = $state(_initAlgo ? appState.getOrCreateStore(_initAlgo) : {});
  let storeAlgorithmId: string | null = $state(_initAlgo?.id ?? null);

  const currentStoreSnapshot = $derived(JSON.stringify(store));

  let canvasRef:
    | {
        generate(options?: SketchGenerateOptions): void;
        exportSvg(): void;
        exportPng(): HTMLCanvasElement | null;
        playAnimation(): void;
        pauseAnimation(): void;
        resetAnimation(): void;
        stepAnimation(): void;
        updateAnimationSettings(settings: SketchAnimationSettings): void;
        getAnimationState(): SketchAnimationState;
      }
    | undefined = $state();
  let canvasAnimationState: SketchAnimationState = $state({
    supported: false,
    playing: false,
    frame: 0,
  });
  let showAlgorithmAbout = $state(false);

  // Guard: prevent URL sync effect from overwriting the hash before onMount reads it
  let initialized = $state(false);
  let routeReady = $state(_initAlgo != null);
  let mounted = false;
  let initializedAlgorithmId: string | null = null;

  // ── Explore/Expert mode state ─────────────────────────────────────────────

  let currentMode: 'explore' | 'expert' = $state('explore');
  let currentExploreSeed: number = $state(0);
  let currentTraits: ExploreTraitsState = $state({ entropy: 0, version: 0 } as ExploreTraitsState);
  let exploreLockedTraits = new SvelteSet<string>();

  const modeToggleValue = $derived(currentMode);
  const modeOptions = [
    { value: 'explore', label: 'Explore' },
    { value: 'expert', label: 'Expert' },
  ];

  const supportsExplore = $derived(algo?.exploreSpec != null && algo?.ExplorePanel != null);
  const hasAlgorithmAbout = $derived(Boolean(algo?.aboutMarkdown));

  // Whether "Back to Explore" is possible (has a stored explore seed)
  const canSwitchToExplore = $derived(store.exploreSeed != null && supportsExplore);
  const canAnimateCurrentSelection = $derived(
    algo?.id === 'module-lab' && moduleLabCanAnimate(store as ModuleLabParams),
  );
  const showSimulationTransport = $derived(
    algo?.id === 'module-lab' && canvasAnimationState.supported,
  );

  // ── Init ──────────────────────────────────────────────────────────────────

  function bindStoreForAlgorithm(): void {
    const a = algo;
    if (!a) {
      store = {};
      storeAlgorithmId = null;
      routeReady = false;
      return;
    }

    store = appState.getOrCreateStore(a);
    storeAlgorithmId = a.id;
    routeReady = true;
  }

  function resetExploreState(): void {
    currentExploreSeed = 0;
    currentTraits = { entropy: 0, version: 0 } as ExploreTraitsState;
    exploreLockedTraits.clear();
  }

  function initializePageForAlgorithm(): void {
    const a = algo;
    initializedAlgorithmId = a?.id ?? null;
    initialized = false;
    resetExploreState();
    bindStoreForAlgorithm();

    if (!a) {
      currentMode = 'explore';
      initialized = true;
      return;
    }

    const hash = window.location.hash;
    const spec = a.exploreSpec;
    const hasExplore = spec != null && a.ExplorePanel != null;

    if (hasExplore && isExploreHash(hash)) {
      // Explore mode from URL
      const seed = decodeExploreHash(hash);
      if (seed == null) {
        currentMode = 'explore';
        initialized = true;
        return;
      }
      applyExploreSeed(seed);
    } else if (hash && hash !== '#') {
      // Expert mode from URL
      const raw = hash.slice(1);
      const restored = a.deserializeParams(raw);
      store = appState.replaceStore(a, restored);
      storeAlgorithmId = a.id;
      routeReady = true;
      currentMode = 'expert';
      void tick().then(() => {
        canvasRef?.generate();
      });
    } else if (hasExplore) {
      // No hash, algo supports explore → start in explore with a pending seed only.
      applyExploreSeed(generateRandomExploreSeed());
    } else {
      // No hash, no explore → expert defaults
      currentMode = 'expert';
    }

    initialized = true;
  }

  onMount(() => {
    mounted = true;
    initializePageForAlgorithm();
  });

  $effect(() => {
    if (!mounted) return;
    const algorithmId = algo?.id ?? null;
    if (algorithmId === initializedAlgorithmId) return;
    showAlgorithmAbout = false;
    initializePageForAlgorithm();
  });

  // ── URL hash sync (expert mode only) ──────────────────────────────────────

  $effect(() => {
    void currentStoreSnapshot;
    if (!initialized || !algo || Object.keys(store).length === 0) return;
    if (currentMode !== 'expert') return;
    window.location.hash = algo.serializeParams(store);
  });

  // ── Explore mode functions ────────────────────────────────────────────────

  function generateRandomExploreSeed(): number {
    const spec = algo?.exploreSpec;
    if (!spec) return 0;
    const traits = spec.randomTraits(new Set(), currentTraits);
    const entropy = Math.floor(Math.random() * 2048);
    return spec.encodeSeed(traits, entropy);
  }

  function canonicalizeExploreSeed(seed: number): {
    seed: number;
    traits: ExploreTraitsState;
  } | null {
    const spec = algo?.exploreSpec;
    if (!spec) return null;

    const decoded = spec.decodeSeed(seed);
    const normalized = spec.normalizeTraits?.(decoded) ?? decoded;
    return {
      seed: spec.encodeSeed(normalized, normalized.entropy),
      traits: normalized,
    };
  }

  function applyExploreSeed(seed: number): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    const canonical = canonicalizeExploreSeed(seed);
    if (!canonical) return;

    currentExploreSeed = canonical.seed;
    currentTraits = canonical.traits;
    Object.assign(store, spec.traitsToParams(currentTraits));
    currentMode = 'explore';
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
  }

  function switchToExpert(): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    // The explore store is already the rendered source of truth.
    // Do not re-derive params from currentTraits here; that can drift from the
    // live store state and produce a different expert hash than the visible render.
    store.exploreSeed = currentExploreSeed;
    currentMode = 'expert';
    // Expert hash sync will fire via $effect
    // NO re-render — canvas is already correct
  }

  function switchToExplore(): void {
    const seed = store.exploreSeed;
    if (seed == null || typeof seed !== 'number') return;
    applyExploreSeed(seed);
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

    const nextTraits = {
      ...currentTraits,
      [key]: value,
    } as ExploreTraitsState;
    currentTraits = spec.normalizeTraits?.(nextTraits) ?? nextTraits;
    currentExploreSeed = spec.encodeSeed(currentTraits, currentTraits.entropy);
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
  }

  function handleLockToggle(key: string): void {
    if (exploreLockedTraits.has(key)) {
      exploreLockedTraits.delete(key);
    } else {
      exploreLockedTraits.add(key);
    }
  }

  function handleSeedChange(seed: number): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    const canonical = canonicalizeExploreSeed(seed);
    if (!canonical) return;

    currentExploreSeed = canonical.seed;
    currentTraits = canonical.traits;
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
  }

  function handleNewSeed(): void {
    const a = algo;
    const spec = a?.exploreSpec;
    if (!a || !spec) return;

    const newTraits = spec.randomTraits(exploreLockedTraits, currentTraits);
    const newEntropy = Math.floor(Math.random() * 2048);
    const canonical = canonicalizeExploreSeed(spec.encodeSeed(newTraits, newEntropy));
    if (!canonical) return;

    currentExploreSeed = canonical.seed;
    currentTraits = canonical.traits;
    Object.assign(store, spec.traitsToParams(currentTraits));
    window.location.hash = encodeExploreHash(currentExploreSeed).slice(1);
    appState.commit(a.id, store);
    canvasRef?.generate();
  }

  // ── Expert mode handlers ──────────────────────────────────────────────────

  function handleRender(): void {
    canvasRef?.generate({ renderMode: 'static' });
  }

  function handleAnimate(): void {
    canvasRef?.generate({ renderMode: 'animated' });
  }

  function handleRegenerate(): void {
    const a = algo;
    if (!a) return;
    appState.commit(a.id, store);
    canvasRef?.generate({ renderMode: 'static' });
  }

  function handleExportSvg(): void {
    canvasRef?.exportSvg();
  }

  function handleExportPng(): void {
    const canvas = canvasRef?.exportPng();
    const a = algo;
    if (!canvas || !a) return;
    const basename = a.getExportBasename?.(store) ?? `${a.id}-${Date.now()}`;
    downloadPng(canvas, basename);
  }

  function handleAnimationStateChange(state: SketchAnimationState): void {
    canvasAnimationState = state;
  }

  function handleAnimationPlay(): void {
    canvasRef?.playAnimation();
  }

  function handleAnimationPause(): void {
    canvasRef?.pauseAnimation();
  }

  function handleAnimationStep(): void {
    canvasRef?.stepAnimation();
  }

  function handleAnimationRestart(): void {
    canvasRef?.resetAnimation();
  }

  function handleAnimationSettingsChange(settings: SketchAnimationSettings): void {
    canvasRef?.updateAnimationSettings(settings);
  }
</script>

{#if algo}
  {#if routeReady && storeAlgorithmId === algo.id}
  <div class="algorithm-page">
    <ParameterPanel title={algo.name}>
      {#snippet titleTrailing()}
        {#if hasAlgorithmAbout}
          <button
            class="algorithm-info-link"
            type="button"
            aria-expanded={showAlgorithmAbout}
            onclick={() => {
              showAlgorithmAbout = true;
            }}
          >
            <svg
              class="algorithm-info-icon"
              viewBox="0 0 1024 1024"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M784.3 79.1C702.8 27.9 609.7 0 512 0 230.4 0 0 230.4 0 512s230.4 512 512 512c183.9 0 353.7-97.7 444.5-258.3 44.2-76.8 67.5-165.2 67.5-253.7 0-176.9-88.4-339.8-239.7-432.9zM876 719.6C801.3 850.3 663.6 932 512 932 281 932 92 743 92 512S281 92 512 92c79.3 0 156.3 23.3 224 65.3 123.7 77 196 210 196 354.6 0 72.4-18.7 144.8-56 207.7z"
              />
              <path d="M466 254h92v92h-92zM466 459.4h92v310.7h-92z" />
            </svg>
            <span>Info</span>
          </button>
        {/if}
      {/snippet}
      {#snippet header()}
        {#if supportsExplore}
          <div class="mode-toggle">
            <SegmentedControl
              value={modeToggleValue}
              options={canSwitchToExplore
                ? modeOptions
                : modeOptions.map((o) => (o.value === 'explore' ? { ...o, disabled: true } : o))}
              onchange={handleModeToggle}
              size="md"
              fullWidth
            />
          </div>
        {/if}
      {/snippet}
      {#snippet toolbar()}
        {#if currentMode === 'explore' && supportsExplore}
          <ButtonGroup fullWidth>
            <Button onclick={handleNewSeed}>Generate</Button>
            <Button onclick={handleRender}>Render</Button>
          </ButtonGroup>
        {:else if canAnimateCurrentSelection}
          <ButtonGroup fullWidth>
            <Button onclick={handleRender}>Render</Button>
            <Button onclick={handleAnimate}>Animate</Button>
          </ButtonGroup>
        {:else}
          <Button variant="full" onclick={handleRender}>Render</Button>
        {/if}
      {/snippet}
      {#if currentMode === 'explore' && supportsExplore}
        {@const ExplorePanel = algo.ExplorePanel}
        <ExplorePanel
          {currentTraits}
          lockedTraits={exploreLockedTraits}
          onTraitChange={handleTraitChange}
          onLockToggle={handleLockToggle}
          {currentExploreSeed}
          onSeedChange={handleSeedChange}
          onNewSeed={handleNewSeed}
          onExportPng={handleExportPng}
          onExportSvg={handleExportSvg}
        />
      {:else}
        {@const ExpertPanel = algo.ExpertPanel}
        <ExpertPanel
          bind:store
          onRegenerate={handleRegenerate}
          onExportPng={handleExportPng}
          onExportSvg={handleExportSvg}
          onSwitchToExplore={canSwitchToExplore ? switchToExplore : undefined}
        />
      {/if}
    </ParameterPanel>
    <div class="canvas-area">
      <SketchCanvas
        bind:this={canvasRef}
        algorithm={algo}
        params={store}
        onAnimationStateChange={handleAnimationStateChange}
      />
      {#if showSimulationTransport}
        <SimulationTransportOverlay
          state={canvasAnimationState}
          params={store as ModuleLabParams}
          onPlay={handleAnimationPlay}
          onPause={handleAnimationPause}
          onStep={handleAnimationStep}
          onRestart={handleAnimationRestart}
          onSettingsChange={handleAnimationSettingsChange}
        />
      {/if}
      {#if showAlgorithmAbout && algo.aboutMarkdown}
        <AlgorithmAboutOverlay
          title={algo.name}
          markdown={algo.aboutMarkdown}
          onClose={() => {
            showAlgorithmAbout = false;
          }}
        />
      {/if}
    </div>
  </div>
  {/if}
{:else}
  <div class="not-found">
    <p>Algorithm "<strong>{page.params.algorithmId}</strong>" not found.</p>
  </div>
{/if}

<style>
  .algorithm-page {
    display: flex;
    flex: 1;
    height: 100%;
    width: 100%;
    overflow: hidden;
    min-height: 0;
    min-width: 0;
  }

  .canvas-area {
    position: relative;
    flex: 1;
    overflow: hidden;
    display: flex;
    background: var(--bg-neutral);
    box-sizing: border-box;
    min-height: 0;
    min-width: 0;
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

  .algorithm-info-link {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--text-muted);
    font-family: var(--font-sans);
    font-size: 1.15rem;
    line-height: 1.2;
    cursor: pointer;
  }

  .algorithm-info-link:hover,
  .algorithm-info-link:focus-visible,
  .algorithm-info-link[aria-expanded='true'] {
    color: var(--text);
  }

  .algorithm-info-icon {
    width: 1em;
    height: 1em;
    fill: currentColor;
    flex-shrink: 0;
  }
</style>
