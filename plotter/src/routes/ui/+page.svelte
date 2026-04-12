<script lang="ts">
  import { goto } from '$app/navigation';
  import { browser } from '$app/environment';
  import { components } from './_registry.js';

  if (browser && components[0]) {
    goto(`/ui/${components[0].slug}`, { replaceState: true });
  }
</script>
