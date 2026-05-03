<script lang="ts">
  import Button from '../../src/lib/components/primitives/Button.svelte';

  let {
    iconPosition = 'before' as 'before' | 'after',
    iconOnly = false,
    ariaLabel = 'Refresh',
  }: {
    iconPosition?: 'before' | 'after';
    iconOnly?: boolean;
    ariaLabel?: string;
  } = $props();
</script>

{#snippet icon()}
  <svg data-testid="button-icon" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 2v12M2 8h12" />
  </svg>
{/snippet}

{#if iconOnly}
  <Button icon={icon} aria-label={ariaLabel} />
{:else}
  <Button icon={icon} {iconPosition}>
    <span data-testid="button-label">Save</span>
  </Button>
{/if}
