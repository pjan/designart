<script lang="ts">
  import CollapsibleSection from '$lib/components/primitives/CollapsibleSection.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
</script>

<CollapsibleSection title="Open by default">
  <SidebarCard>
    <p class="note">This section starts open. Click the header to collapse.</p>
  </SidebarCard>
</CollapsibleSection>

<CollapsibleSection title="Collapsed by default" collapsed={true}>
  <SidebarCard>
    <p class="note">This section starts collapsed. Click the header to expand.</p>
  </SidebarCard>
</CollapsibleSection>

<style>
  .note {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.5;
  }
</style>
