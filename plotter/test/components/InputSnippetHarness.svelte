<script lang="ts">
  import Input from '../../src/lib/components/primitives/Input.svelte';

  let { value = 'hello' }: { value?: string } = $props();
</script>

{#snippet leadingSnippet()}
  <span data-testid="leading">Lead</span>
{/snippet}

{#snippet trailingSnippet()}
  <span data-testid="trailing">Trail</span>
{/snippet}

<Input
  {value}
  leading={leadingSnippet}
  trailing={trailingSnippet}
/>
