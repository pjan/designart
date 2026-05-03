<script lang="ts">
  import { onDestroy } from 'svelte';
  import type {
    Algorithm,
    SketchAnimationSettings,
    SketchAnimationState,
    SketchGenerateOptions,
    SketchInstance,
  } from '$algorithms/types.ts';

  let {
    algorithm = null as Algorithm | null,
    params = {} as object,
    onAnimationStateChange,
  }: {
    algorithm?: Algorithm | null;
    params?: object;
    onAnimationStateChange?: (state: SketchAnimationState) => void;
  } = $props();

  let container: HTMLElement | undefined = $state();
  let instance: SketchInstance | null = null;
  let isGenerating = $state(false);
  let generationToken = 0;
  let animationMonitor = 0;

  const unsupportedAnimationState: SketchAnimationState = {
    supported: false,
    playing: false,
    frame: 0,
  };

  export function exportPng(): HTMLCanvasElement | null {
    const fromInstance = instance?.exportPng?.();
    if (fromInstance) return fromInstance;
    return container?.querySelector('canvas') ?? null;
  }

  export function exportSvg(): void {
    instance?.exportSvg?.();
  }

  export function playAnimation(): void {
    instance?.play?.();
    syncAnimationState();
  }

  export function pauseAnimation(): void {
    instance?.pause?.();
    syncAnimationState();
  }

  export function resetAnimation(): void {
    instance?.reset?.();
    syncAnimationState();
  }

  export function stepAnimation(): void {
    instance?.stepOnce?.();
    syncAnimationState();
  }

  export function updateAnimationSettings(settings: SketchAnimationSettings): void {
    instance?.updateAnimationSettings?.(settings);
    syncAnimationState();
  }

  export function getAnimationState(): SketchAnimationState {
    return instance?.getAnimationState?.() ?? unsupportedAnimationState;
  }

  function syncAnimationState(): void {
    onAnimationStateChange?.(getAnimationState());
  }

  function stopAnimationMonitor(): void {
    if (!animationMonitor) return;
    cancelAnimationFrame(animationMonitor);
    animationMonitor = 0;
  }

  function startAnimationMonitor(): void {
    stopAnimationMonitor();
    syncAnimationState();
    if (!instance?.getAnimationState) return;

    const tick = () => {
      syncAnimationState();
      if (instance?.getAnimationState) {
        animationMonitor = requestAnimationFrame(tick);
      }
    };
    animationMonitor = requestAnimationFrame(tick);
  }

  function destroyActiveSketch(): void {
    stopAnimationMonitor();
    const current = instance;
    instance = null;
    try {
      current?.destroy();
    } finally {
      // Algorithms are expected to clean up their own render resources, but the
      // canvas host also clears children so a partial or failed destroy cannot
      // leave old graphics mounted behind the next render.
      clearCanvasHost();
      syncAnimationState();
    }
  }

  function clearCanvasHost(): void {
    if (!container) return;
    for (const canvas of container.querySelectorAll('canvas')) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 0;
      canvas.height = 0;
    }
    // eslint-disable-next-line svelte/no-dom-manipulating -- this is an imperative canvas host.
    container.replaceChildren();
  }

  // generate() always runs — the caller decides when to invoke it.
  // Dirty / first-generation gating belongs in the page, not here.
  export function generate(options: SketchGenerateOptions = {}): void {
    if (!algorithm || !container) return;
    isGenerating = true;
    const token = ++generationToken;
    // Defer one tick so Svelte renders the spinner before the blocking p5 work
    setTimeout(() => {
      void (async () => {
        try {
          destroyActiveSketch();
          if (algorithm && container) {
            instance = algorithm.createSketch(container, params, {
              renderMode: options.renderMode ?? 'static',
            });
            await instance.ready;
            startAnimationMonitor();
          }
        } catch (error) {
          destroyActiveSketch();
          console.error('Sketch generation failed', error);
        } finally {
          if (token === generationToken) {
            isGenerating = false;
          }
        }
      })();
    }, 0);
  }

  onDestroy(() => {
    destroyActiveSketch();
  });
</script>

<div class="sketch-canvas">
  {#if isGenerating}
    <div class="spinner-overlay" aria-live="polite" aria-label="Generating…">
      <div class="spinner"></div>
    </div>
  {/if}

  {#if !algorithm}
    <p class="empty">No algorithm selected.</p>
  {/if}

  <div class="canvas-stage">
    <div bind:this={container} class="canvas-container"></div>
  </div>
</div>

<style>
  .sketch-canvas {
    flex: 1;
    position: relative;
    background: var(--bg-neutral);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    width: 100%;
    box-sizing: border-box;
    min-height: 0;
  }

  .canvas-stage {
    position: absolute;
    inset-inline: 0;
    inset-block: 4.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  .canvas-container {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }

  /* Scale the injected canvas element to fit while preserving aspect ratio */
  .canvas-container :global(canvas) {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
  }

  .spinner-overlay {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--bg) 70%, transparent);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10;
  }

  .spinner {
    width: 28px;
    height: 28px;
    border: 3px solid var(--border);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .empty {
    font-size: 12px;
    color: var(--text-subtle);
    position: absolute;
  }
</style>
