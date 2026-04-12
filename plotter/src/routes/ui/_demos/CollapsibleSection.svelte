<script lang="ts">
  import CollapsibleSection from '$lib/components/primitives/CollapsibleSection.svelte';
  import SidebarCard from '$lib/components/primitives/SidebarCard.svelte';
  import DemoSection from '../_DemoSection.svelte';
</script>

<DemoSection
  title="Open by default"
  description="Sections start expanded. The collapsed prop controls initial state — it is not reactive after mount."
  usage={'<CollapsibleSection title="Parameters">\n  <!-- controls -->\n</CollapsibleSection>'}
>
  <CollapsibleSection title="Parameters">
    <SidebarCard>
      <p class="note">Content visible by default.</p>
    </SidebarCard>
  </CollapsibleSection>
</DemoSection>

<DemoSection
  title="Collapsed by default"
  description="Pass collapsed={true} to start the section closed. Users can expand it by clicking the header."
  usage={'<CollapsibleSection title="Advanced" collapsed={true}>\n  <!-- controls -->\n</CollapsibleSection>'}
>
  <CollapsibleSection title="Advanced" collapsed={true}>
    <SidebarCard>
      <p class="note">Content hidden until expanded.</p>
    </SidebarCard>
  </CollapsibleSection>
</DemoSection>

<style>
  .note {
    font-size: 12px;
    color: var(--text-muted);
    line-height: 1.5;
  }
</style>
