<script lang="ts">
  import Button from '../primitives/Button.svelte';
  import { applyKeyColor, hueNameFromAngle } from '$state/overrides.js';
  import { parseHuesFromText, allocateOptimalHue } from '../../palette-utils.js';
  import { store } from '../../store.svelte.js';

  let open = $state(false);
  let text = $state('');

  function apply() {
    const parsed = parseHuesFromText(text);
    if (parsed.length === 0) return;
    open = false;

    store.hues = parsed.map(({ H }, i) => ({
      name: hueNameFromAngle(H),
      H,
      id: Date.now() + i,
      keyColor: null,
      nameOverridden: false,
    }));
    store.colorOverrides = null;
    store.chromaOverrides = null;

    // Force palette recompute by reading it, then pin each imported color.
    const _p = store.palette;
    parsed.forEach(({ hex }, i) => {
      applyKeyColor(store, i, hex, () => {});
    });
  }

  function addHue() {
    const existing = store.hues.filter((h) => h.H !== null).map((h) => h.H);
    const best = allocateOptimalHue(existing);
    // Preserve current chroma values when adding to an existing palette.
    // Skip when palette has no chromatic hues (values would be zeros).
    if (store.palette && store.chromaMode === 'even' && existing.length > 0) {
      store.chromaOverrides = [...store.palette.chromaValues];
    }
    store.addHue({ name: hueNameFromAngle(best), H: best });
  }

  function cancel() {
    open = false;
  }

  function toggle() {
    open = !open;
    if (open) text = '';
  }
</script>

<div class="actions">
  <Button variant="full" onclick={addHue}>+ Add Hue</Button>
  <Button variant="full" onclick={toggle}>Import…</Button>
</div>

{#if open}
  <div class="import-area">
    <textarea
      class="textarea"
      bind:value={text}
      placeholder="Paste colors: #3B82F6, coral, rgb(34,197,94)…"
      rows="4"
    ></textarea>
    <div class="actions" style="margin-top: 4px;">
      <Button variant="full" onclick={apply}>Apply</Button>
      <Button variant="full" onclick={cancel}>Cancel</Button>
    </div>
  </div>
{/if}

<style>
  .actions {
    display: flex;
    gap: 6px;
    margin-bottom: 6px;
    margin-top: 8px;
  }

  .import-area {
    margin-top: 6px;
  }

  .textarea {
    width: 100%;
    box-sizing: border-box;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
    padding: 6px 8px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--bg);
    resize: vertical;
    outline: none;
  }

  .textarea:focus {
    border-color: var(--text-subtle);
    background: var(--bg-hover);
  }
</style>
