<script lang="ts">
  import CollapsibleSection from '../primitives/CollapsibleSection.svelte';
  import BackgroundSection from './BackgroundSection.svelte';
  import ContrastSection from './ContrastSection.svelte';
  import ChromaSection from './ChromaSection.svelte';
  import HueSection from './HueSection.svelte';
</script>

<div class="sidebar">
  <CollapsibleSection title="Backgrounds">
    <BackgroundSection />
  </CollapsibleSection>

  <CollapsibleSection title="Contrast">
    <ContrastSection />
  </CollapsibleSection>

  <CollapsibleSection title="Chroma">
    <ChromaSection />
  </CollapsibleSection>

  <CollapsibleSection title="Hues">
    <HueSection />
  </CollapsibleSection>
</div>

<style>
  .sidebar {
    width: 300px;
    flex-shrink: 0;
    background: var(--bg);
    padding: 16px 20px;
    border-right: 1px solid var(--border-light);
    overflow-y: auto;
    overflow-x: hidden;
    max-height: calc(100vh - 48px);
    position: sticky;
    top: 48px;
  }

  @media (max-width: 800px) {
    .sidebar {
      width: 100%;
      max-height: none;
      position: static;
    }
  }
</style>
