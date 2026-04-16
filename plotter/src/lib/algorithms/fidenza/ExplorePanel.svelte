<script lang="ts">
  import type { ExplorePanelProps } from '$algorithms/types.ts';
  import type { ChipOption } from '$lib/components/primitives/ChipGroup.svelte';
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import ShuffleField from '$lib/components/primitives/ShuffleField.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import { EXPLORE_TRAIT_META, type FidenzaTraits } from './explore-spec.ts';
  import { getAllPalettes } from '$lib/core/palettes.ts';

  let {
    currentTraits,
    lockedTraits,
    onTraitChange,
    onLockToggle,
    onNewSeed,
    onExportPng = undefined,
    onExportSvg = undefined,
  }: ExplorePanelProps<FidenzaTraits> = $props();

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
    anywhereGoes: 'Wild',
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
    const meta = EXPLORE_TRAIT_META[traitKey as keyof typeof EXPLORE_TRAIT_META];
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

  const traitOrder: (keyof FidenzaTraits)[] = [
    'palette',
    'rendering',
    'scale',
    'density',
    'collision',
    'spiral',
    'turbulence',
    'angles',
    'margin',
  ];
  const groupedTopTraits: (keyof FidenzaTraits)[] = ['palette', 'rendering'];
  const groupedMiddleTraits: (keyof FidenzaTraits)[] = ['scale', 'density', 'collision'];
  const groupedFlowTraits: (keyof FidenzaTraits)[] = ['spiral', 'turbulence', 'angles'];
  const groupedBottomTraits = traitOrder.filter(
    (traitKey) =>
      !groupedTopTraits.includes(traitKey) &&
      !groupedMiddleTraits.includes(traitKey) &&
      !groupedFlowTraits.includes(traitKey),
  );

  // ── Angles disabled state ─────────────────────────────────────────────────

  const anglesDisabled = $derived(currentTraits.rendering === 'superBlocks');
  const traitValues = $derived(currentTraits as unknown as Record<string, string>);
  const palettes = getAllPalettes();

  function paletteTrailingVisual(background: string, colors: readonly { hex: string }[]): string {
    const swatches = [background, ...colors.slice(0, 5).map((color) => color.hex)];
    return `
      <span style="display:flex;gap:0.2rem;align-items:center;">
        ${swatches
          .map(
            (hex, index) => `
              <span
                style="
                  width:1.4rem;
                  height:1.4rem;
                  border-radius:0.2rem;
                  flex-shrink:0;
                  background:${hex};
                  border:${index === 0 ? '1px solid var(--border-control-strong, var(--text))' : '1px solid transparent'};
                  box-sizing:border-box;
                "
              ></span>`,
          )
          .join('')}
      </span>
    `;
  }

  const paletteOptions = $derived(
    palettes
      .filter((palette) => EXPLORE_TRAIT_META.palette.values.includes(palette.key))
      .map((palette) => ({
        value: palette.key,
        label: palette.name,
        trailingVisual: paletteTrailingVisual(palette.background, palette.colors),
      })),
  );

  function setTraitShuffle(traitKey: string, enabled: boolean) {
    const isCurrentlyEnabled = !lockedTraits.has(traitKey);
    if (isCurrentlyEnabled !== enabled) onLockToggle(traitKey);
  }

</script>

{#snippet shuffleIcon()}
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    stroke-width="0"
    aria-hidden="true"
  >
    <path d="M17 17h-1.559l-9.7-10.673A1 1 0 0 0 5.001 6H2v2h2.559l4.09 4.5-4.09 4.501H2v2h3.001a1 1 0 0 0 .74-.327L10 13.987l4.259 4.686a1 1 0 0 0 .74.327H17v3l5-4-5-4v3z"></path>
    <path d="M15.441 8H17v3l5-3.938L17 3v3h-2.001a1 1 0 0 0-.74.327l-3.368 3.707 1.48 1.346L15.441 8z"></path>
  </svg>
{/snippet}

<div class="explore-stack">
  <Button onclick={onNewSeed}>Generate</Button>

  <!-- ─── Traits ──────────────────────────────────────────────────────────── -->
  <FieldGroup variant="section">
    {#each groupedTopTraits as traitKey (traitKey)}
      {@const isAngles = traitKey === 'angles'}
      {@const isDisabled = isAngles && anglesDisabled}
      {#if traitKey === 'palette'}
        <ShuffleField
          label={traitLabels[traitKey] ?? traitKey}
          value={traitValues[traitKey] ?? ''}
          shuffle={!lockedTraits.has(traitKey)}
          onValueChange={(v) => onTraitChange(traitKey, String(v))}
          onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
          toggleAriaLabel={`Shuffle ${traitLabels[traitKey] ?? traitKey}`}
          toggleIcon={shuffleIcon}
          disabled={isDisabled}
          labelAs="span"
          selectionBehavior="conceal"
        >
          {#snippet children(control)}
            <Select
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              value={String(control.displayValue)}
              options={paletteOptions}
              placeholder={control.placeholder ?? 'Select a palette…'}
              onchange={(v) => control.commitManual(v)}
              disabled={control.disabled}
            />
          {/snippet}
        </ShuffleField>
      {:else}
        <ShuffleField
          label={traitLabels[traitKey] ?? traitKey}
          value={traitValues[traitKey] ?? ''}
          shuffle={!lockedTraits.has(traitKey)}
          onValueChange={(v) => onTraitChange(traitKey, String(v))}
          onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
          toggleAriaLabel={`Shuffle ${traitLabels[traitKey] ?? traitKey}`}
          toggleIcon={shuffleIcon}
          disabled={isDisabled}
          labelAs="legend"
        >
          {#snippet children(control)}
            <ChipGroup
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              value={String(control.displayValue)}
              options={chipOptions(traitKey)}
              columns={traitColumns[traitKey] ?? 4}
              chipSize={0}
              gap={4}
              disabled={control.disabled}
              onchange={(v) => control.commitManual(v)}
            />
          {/snippet}
        </ShuffleField>
      {/if}
    {/each}
  </FieldGroup>

  <FieldGroup variant="section">
    {#each groupedMiddleTraits as traitKey (traitKey)}
      {@const isAngles = traitKey === 'angles'}
      {@const isDisabled = isAngles && anglesDisabled}
      <ShuffleField
        label={traitLabels[traitKey] ?? traitKey}
        value={traitValues[traitKey] ?? ''}
        shuffle={!lockedTraits.has(traitKey)}
        onValueChange={(v) => onTraitChange(traitKey, String(v))}
        onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
        toggleAriaLabel={`Shuffle ${traitLabels[traitKey] ?? traitKey}`}
        toggleIcon={shuffleIcon}
        disabled={isDisabled}
        labelAs="legend"
      >
        {#snippet children(control)}
          <ChipGroup
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            value={String(control.displayValue)}
            options={chipOptions(traitKey)}
            columns={traitColumns[traitKey] ?? 4}
            chipSize={0}
            gap={4}
            disabled={control.disabled}
            onchange={(v) => control.commitManual(v)}
          />
        {/snippet}
      </ShuffleField>
    {/each}
  </FieldGroup>

  <FieldGroup variant="section">
    {#each groupedFlowTraits as traitKey (traitKey)}
      {@const isAngles = traitKey === 'angles'}
      {@const isDisabled = isAngles && anglesDisabled}
      <ShuffleField
        label={traitLabels[traitKey] ?? traitKey}
        value={traitValues[traitKey] ?? ''}
        shuffle={!lockedTraits.has(traitKey)}
        onValueChange={(v) => onTraitChange(traitKey, String(v))}
        onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
        toggleAriaLabel={`Shuffle ${traitLabels[traitKey] ?? traitKey}`}
        toggleIcon={shuffleIcon}
        disabled={isDisabled}
        labelAs="legend"
      >
        {#snippet children(control)}
          <ChipGroup
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            value={String(control.displayValue)}
            options={chipOptions(traitKey)}
            columns={traitColumns[traitKey] ?? 4}
            chipSize={0}
            gap={4}
            disabled={control.disabled}
            onchange={(v) => control.commitManual(v)}
          />
        {/snippet}
      </ShuffleField>
    {/each}
  </FieldGroup>

  {#each groupedBottomTraits as traitKey (traitKey)}
    {@const isAngles = traitKey === 'angles'}
    {@const isDisabled = isAngles && anglesDisabled}
    <FieldGroup variant="section">
      <ShuffleField
        label={traitLabels[traitKey] ?? traitKey}
        value={traitValues[traitKey] ?? ''}
        shuffle={!lockedTraits.has(traitKey)}
        onValueChange={(v) => onTraitChange(traitKey, String(v))}
        onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
        toggleAriaLabel={`Shuffle ${traitLabels[traitKey] ?? traitKey}`}
        toggleIcon={shuffleIcon}
        disabled={isDisabled}
        labelAs="legend"
      >
        {#snippet children(control)}
          <ChipGroup
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            value={String(control.displayValue)}
            options={chipOptions(traitKey)}
            columns={traitColumns[traitKey] ?? 4}
            chipSize={0}
            gap={4}
            disabled={control.disabled}
            onchange={(v) => control.commitManual(v)}
          />
        {/snippet}
      </ShuffleField>
    </FieldGroup>
  {/each}
</div>

<!-- ─── Actions ───────────────────────────────────────────────────────────── -->
{#if onExportPng || onExportSvg}
  <div class="actions">
    <ButtonGroup fullWidth>
      {#if onExportPng}
        <Button onclick={onExportPng}>Export PNG</Button>
      {/if}
      {#if onExportSvg}
        <Button onclick={onExportSvg}>Export SVG</Button>
      {/if}
    </ButtonGroup>
  </div>
{/if}

<style>
  .explore-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
    padding-bottom: 1.4rem;
  }

  /* Weight-zero chips: muted styling via badge presence */
  :global(.field-group-root .chip:has(.chip-badge):not(.is-selected)) {
    opacity: 0.55;
  }

  .actions {
    padding-top: 0.8rem;
  }
</style>
