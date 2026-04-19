<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Algorithm, SketchInstance } from '$algorithms/types.ts';

  let {
    algorithm = null as Algorithm | null,
    params = {} as object,
  }: {
    algorithm?: Algorithm | null;
    params?: object;
  } = $props();

  let container: HTMLElement | undefined = $state();
  let instance: SketchInstance | null = null;
  let isGenerating = $state(false);
  let generationToken = 0;

  export function exportPng(): HTMLCanvasElement | null {
    const fromInstance = instance?.exportPng?.();
    if (fromInstance) return fromInstance;
    return container?.querySelector('canvas') ?? null;
  }

  export function exportSvg(): void {
    instance?.exportSvg?.();
  }

  // generate() always runs — the caller decides when to invoke it.
  // Dirty / first-generation gating belongs in the page, not here.
  export function generate(): void {
    if (!algorithm || !container) return;
    isGenerating = true;
    const token = ++generationToken;
    // Defer one tick so Svelte renders the spinner before the blocking p5 work
    setTimeout(() => {
      void (async () => {
        try {
          instance?.destroy();
          instance = null;
          if (algorithm && container) {
            instance = algorithm.createSketch(container, params);
            await instance.ready;
          }
        } catch (error) {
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
    instance?.destroy();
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
