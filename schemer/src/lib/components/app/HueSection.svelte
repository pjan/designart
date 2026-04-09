<script lang="ts">
  import HueCard from './HueCard.svelte';
  import ImportPalette from './ImportPalette.svelte';
  import { clearRowOverrides } from '$state/overrides.js';
  import { store } from '../../store.svelte.js';
  import { viewState } from '../../view-state.svelte.js';

  function removeHue(idx: number) {
    if (store.hues.length < 1) return;
    clearRowOverrides(store, idx + 1);
    store.hues.splice(idx, 1);
    // palette.rows = [gray, ...hues], so max valid selectedHue = hues.length (last chromatic row)
    // Clamp to 0 (gray) if no chromatic hues remain
    if (viewState.selectedHue > store.hues.length)
      viewState.selectedHue = Math.max(0, store.hues.length);
    store.chromaOverrides = null;
  }
</script>

<div class="hue-list">
  {#each store.hues as hue, idx (hue.id)}
    <HueCard {hue} {idx} onremove={() => removeHue(idx)} />
  {/each}
</div>

<ImportPalette />
