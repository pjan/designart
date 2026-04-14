<script lang="ts">
  import type { ExploreSpec } from '$algorithms/types.ts';
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import type { ChipOption } from '$lib/components/primitives/ChipGroup.svelte';
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import { downloadPng } from '$lib/core/export.ts';

  let {
    exploreSpec,
    currentTraits,
    lockedTraits,
    onTraitChange,
    onLockToggle,
    currentExploreSeed,
    onSeedChange,
    onNewSeed,
    onExportSvg = undefined,
  }: {
    exploreSpec: ExploreSpec;
    currentTraits: Record<string, string> & { entropy: number };
    lockedTraits: Set<string>;
    onTraitChange: (key: string, value: string) => void;
    onLockToggle: (key: string) => void;
    currentExploreSeed: number;
    onSeedChange: (seed: number) => void;
    onNewSeed: () => void;
    onExportSvg?(): void;
  } = $props();

  // ── Trait display labels ──────────────────────────────────────────────────

  const traitLabels: Record<string, string> = {
    scale: 'Scale',
    turbulence: 'Turbulence',
    angles: 'Angles',
    rendering: 'Rendering',
    spiral: 'Spiral',
    density: 'Density',
    margin: 'Margin',
    collision: 'Collision',
    palette: 'Palette',
  };

  const valueLabels: Record<string, string> = {
    small: 'Small',
    medium: 'Medium',
    large: 'Large',
    jumbo: 'Jumbo',
    jumboXL: 'XL',
    uniform: 'Uniform',
    microUniform: 'Micro',
    low: 'Low',
    med: 'Med',
    high: 'High',
    none: 'None',
    highAF: 'High AF',
    curved: 'Curved',
    sharp: 'Sharp',
    standard: 'Standard',
    superBlocks: 'Super Blocks',
    softShapes: 'Soft',
    outlined: 'Outlined',
    no: 'No',
    yes: 'Yes',
    noOverlap: 'No Overlap',
    relaxed: 'Relaxed',
    anywhereGoes: 'Anything Goes',
    luxe: 'Luxe',
    rad: 'Rad',
    golfSocks: 'Golf Socks',
    politique: 'Politique',
    am: 'AM',
    rose: 'Rose',
    baked: 'Baked',
    whiteMono: 'White Mono',
    black: 'Black',
    partyTime: 'Party Time',
    cool: 'Cool',
    whiteOnCream: 'Cream',
    darkLifestyle: 'Dark',
    luxeDerived: 'Luxe-D',
  };

  // ── Chip options per trait ────────────────────────────────────────────────

  function chipOptions(traitKey: string): ChipOption[] {
    const meta = exploreSpec.traitMeta[traitKey];
    if (!meta) return [];
    const weightZero = new Set(meta.weightZero ?? []);
    return meta.values.map((v) => ({
      value: v,
      label: valueLabels[v] ?? v,
      badge: weightZero.has(v) ? '★' : undefined,
    }));
  }

  // ── Grid columns per trait ────────────────────────────────────────────────

  const traitColumns: Record<string, number> = {
    scale: 4,
    turbulence: 4,
    angles: 2,
    rendering: 2,
    spiral: 2,
    density: 4,
    margin: 2,
    collision: 3,
    palette: 3,
  };

  // ── Angles disabled state ─────────────────────────────────────────────────

  const anglesDisabled = $derived(currentTraits.rendering === 'superBlocks');

  // ── Export PNG ─────────────────────────────────────────────────────────────

  function handleExportPng() {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (canvas) downloadPng(canvas, `fidenza-${currentExploreSeed}`);
  }
</script>

<!-- ─── Seed ──────────────────────────────────────────────────────────────── -->
<div class="seed-section">
  <div class="seed-label">Seed</div>
  <div class="seed-row">
    <div class="seed-input">
      <NumberInput
        value={currentExploreSeed}
        min={0}
        max={1073741823}
        step={1}
        onchange={onSeedChange}
      />
    </div>
    <Button onclick={onNewSeed}>New</Button>
  </div>
</div>

<!-- ─── Traits ────────────────────────────────────────────────────────────── -->
{#each Object.entries(exploreSpec.traitMeta) as [traitKey, _meta] (traitKey)}
  {@const isAngles = traitKey === 'angles'}
  {@const isDisabled = isAngles && anglesDisabled}
  <div class="trait-row" class:is-disabled={isDisabled}>
    <div class="trait-header">
      <span class="trait-label">{traitLabels[traitKey] ?? traitKey}</span>
      {#if isDisabled}
        <span class="trait-forced">forced</span>
      {:else}
        <ToggleSwitch
          size="xs"
          checked={!lockedTraits.has(traitKey)}
          onchange={() => onLockToggle(traitKey)}
          labelOn=""
          labelOff=""
        />
      {/if}
    </div>
    <ChipGroup
      value={currentTraits[traitKey] ?? ''}
      options={chipOptions(traitKey)}
      columns={traitColumns[traitKey] ?? 4}
      chipSize={0}
      gap={4}
      disabled={isDisabled}
      onchange={(v) => onTraitChange(traitKey, v)}
    />
  </div>
{/each}

<!-- ─── Actions ───────────────────────────────────────────────────────────── -->
<div class="actions">
  <Button variant="full" onclick={handleExportPng}>Export PNG</Button>
  {#if onExportSvg}
    <Button variant="full" onclick={onExportSvg}>Export SVG</Button>
  {/if}
</div>

<style>
  .seed-section {
    margin-bottom: 1.6rem;
  }

  .seed-label {
    font-size: 1.1rem;
    font-weight: 500;
    color: var(--text-muted);
    margin-bottom: 0.6rem;
  }

  .seed-row {
    display: flex;
    gap: 0.6rem;
    align-items: center;
  }

  .seed-input {
    flex: 1;
    min-width: 0;
  }

  .trait-row {
    margin-bottom: 1.4rem;
  }

  .trait-row.is-disabled {
    opacity: 0.45;
    pointer-events: none;
  }

  .trait-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.6rem;
  }

  .trait-label {
    font-size: 1.1rem;
    font-weight: 500;
    color: var(--text-muted);
  }

  .trait-forced {
    font-size: 1rem;
    color: var(--text-subtle);
    font-style: italic;
  }

  /* Weight-zero chips: muted styling via badge presence */
  .trait-row :global(.chip:has(.chip-badge):not(.is-selected)) {
    opacity: 0.55;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding-top: 0.8rem;
  }
</style>
