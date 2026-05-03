<script lang="ts">
  import { FORMULA_CATEGORIES } from '$lib/flowfield/formula.ts';

  let {
    open = false,
    onPick,
    onClose,
  }: {
    open?: boolean;
    onPick: (formula: string) => void;
    onClose: () => void;
  } = $props();

  $effect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  });
</script>

{#if open}
  <div
    class="overlay"
    onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    onkeydown={(e) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onClose();
      }
    }}
    role="dialog"
    aria-modal="true"
    aria-label="Formula presets"
    tabindex="-1"
  >
    <div class="overlay-panel">
      <button class="close-btn" onclick={onClose} aria-label="Close">&times;</button>
      <h2>Formula Presets</h2>
      <p class="subtitle">Click a formula to use it. Returns an angle in radians for each (x, y) point.</p>

      {#each FORMULA_CATEGORIES as { category, presets }, catIdx (category)}
        <h3 class="category-heading" class:first={catIdx === 0}>{category}</h3>
        {#each presets as preset (preset.name)}
          <button class="formula-card" onclick={() => onPick(preset.formula)}>
            <code class="formula-code">
              {preset.formula.length > 70 ? preset.formula.slice(0, 70) + '...' : preset.formula}
            </code>
            <div class="formula-desc">
              <strong>{preset.name}</strong> - {preset.description}
            </div>
          </button>
        {/each}
      {/each}
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(20, 20, 19, 0.5);
    backdrop-filter: blur(4px);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .overlay-panel {
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-md, 8px);
    padding: 24px;
    max-width: 520px;
    width: 90%;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
    position: relative;
  }

  h2 {
    font-family: var(--font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text);
    margin: 0 0 6px;
    padding-right: 24px;
  }

  .subtitle {
    font-size: 11px;
    color: var(--text-muted);
    margin: 0 0 16px;
    line-height: 1.5;
  }

  .close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    background: none;
    border: none;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    color: var(--text-muted);
    padding: 2px 6px;
    border-radius: var(--radius-sm);
  }

  .close-btn:hover {
    color: var(--text);
    background: var(--bg-hover);
  }

  .category-heading {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin: 16px 0 8px;
  }

  .category-heading.first {
    margin-top: 0;
  }

  .formula-card {
    display: block;
    width: 100%;
    text-align: left;
    background: var(--bg-hover);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    padding: 10px 12px;
    margin-bottom: 6px;
    cursor: pointer;
    transition: border-color 0.15s;
  }

  .formula-card:hover {
    border-color: var(--accent);
  }

  .formula-code {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
    display: block;
    margin-bottom: 5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .formula-desc {
    font-size: 11px;
    color: var(--text-muted);
    line-height: 1.4;
  }

  .formula-desc strong {
    color: var(--text);
    font-weight: 500;
  }
</style>
