<script lang="ts">
  import type { ExplorePanelProps } from '$algorithms/types.ts';
  import type { ChipOption } from '$lib/components/primitives/ChipGroup.svelte';
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import ShuffleField from '$lib/components/primitives/ShuffleField.svelte';
  import { getTrichroPalette } from './params.ts';
  import {
    EXPLORE_TRAIT_META,
    TRICHRO_TRAIT_LABELS,
    TRICHRO_VALUE_LABELS,
    type TrichroTraits,
  } from './explore-spec.ts';

  let {
    currentTraits,
    lockedTraits,
    onTraitChange,
    onLockToggle,
    onExportPng = undefined,
  }: ExplorePanelProps<TrichroTraits> = $props();

  const traitValues = $derived(currentTraits as unknown as Record<string, string>);

  const groupedTopTraits: (keyof TrichroTraits)[] = ['palette', 'genomeBase'];
  const groupedStructureTraits: (keyof TrichroTraits)[] = [
    'baseScale',
    'packerBias',
    'directionality',
    'allowedCurvature',
  ];
  const groupedColorTraits: (keyof TrichroTraits)[] = [
    'lineWork',
    'paletteRange',
    'shadingDepth',
    'genPaletteBias',
    'colourUniformity',
    'colourIntersectionRange',
  ];
  const groupedBoundaryTraits: (keyof TrichroTraits)[] = [
    'displacement',
    'edgeMode',
    'borderMode',
  ];

  const traitColumns: Partial<Record<keyof TrichroTraits, number>> = {
    lineWork: 2,
    baseScale: 3,
    genomeBase: 2,
    packerBias: 2,
    displacement: 2,
    paletteRange: 3,
    shadingDepth: 3,
    directionality: 2,
    genPaletteBias: 2,
    allowedCurvature: 3,
    colourUniformity: 3,
    colourIntersectionRange: 3,
    edgeMode: 3,
    borderMode: 3,
  };

  function chipOptions(traitKey: keyof TrichroTraits): ChipOption[] {
    const meta = EXPLORE_TRAIT_META[traitKey];
    const weightZero = new Set(meta.weightZero ?? []);
    return EXPLORE_TRAIT_META[traitKey].values.map((value) => ({
      value,
      label: TRICHRO_VALUE_LABELS[value] ?? value,
      badge: weightZero.has(value) ? '★' : undefined,
    }));
  }

  function paletteTrailingVisual(name: string): string {
    const swatches =
      name === 'B&W'
        ? ['#f5f5f5', '#111111', '#777777']
        : name === 'Generative'
          ? ['#066278', '#e28a91', '#d94939', '#e9aa26', '#088969', '#2963a2']
          : (() => {
              const palette = getTrichroPalette(name);
              return [
                palette.bg,
                palette.line,
                palette.stroke,
                ...palette.base,
                ...palette.accent,
              ].slice(0, 7);
            })();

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
    EXPLORE_TRAIT_META.palette.values.map((value) => ({
      value,
      label: TRICHRO_VALUE_LABELS[value] ?? value,
      trailingVisual: paletteTrailingVisual(value),
    })),
  );

  function setTraitShuffle(traitKey: keyof TrichroTraits, enabled: boolean) {
    const currentlyEnabled = !lockedTraits.has(traitKey);
    if (currentlyEnabled !== enabled) onLockToggle(traitKey);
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

{#snippet traitChips(traitKey: keyof TrichroTraits)}
  <ShuffleField
    label={TRICHRO_TRAIT_LABELS[traitKey]}
    value={traitValues[traitKey] ?? ''}
    shuffle={!lockedTraits.has(traitKey)}
    onValueChange={(value) => onTraitChange(traitKey, String(value))}
    onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
    toggleAriaLabel={`Shuffle ${TRICHRO_TRAIT_LABELS[traitKey]}`}
    toggleIcon={shuffleIcon}
    labelAs="legend"
  >
    {#snippet children(control)}
      <ChipGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        value={String(control.displayValue)}
        options={chipOptions(traitKey)}
        columns={traitColumns[traitKey] ?? 3}
        chipSize={0}
        gap={4}
        disabled={control.disabled}
        onchange={(value) => control.commitManual(value)}
      />
    {/snippet}
  </ShuffleField>
{/snippet}

<div class="explore-stack">
  <FieldGroup variant="section">
    {#each groupedTopTraits as traitKey (traitKey)}
      {#if traitKey === 'palette'}
        <ShuffleField
          label={TRICHRO_TRAIT_LABELS[traitKey]}
          value={traitValues[traitKey] ?? ''}
          shuffle={!lockedTraits.has(traitKey)}
          onValueChange={(value) => onTraitChange(traitKey, String(value))}
          onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
          toggleAriaLabel={`Shuffle ${TRICHRO_TRAIT_LABELS[traitKey]}`}
          toggleIcon={shuffleIcon}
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
              onchange={(value) => control.commitManual(value)}
              disabled={control.disabled}
            />
          {/snippet}
        </ShuffleField>
      {:else}
        {@render traitChips(traitKey)}
      {/if}
    {/each}
  </FieldGroup>

  <FieldGroup variant="section">
    {#each groupedStructureTraits as traitKey (traitKey)}
      {@render traitChips(traitKey)}
    {/each}
  </FieldGroup>

  <FieldGroup variant="section">
    {#each groupedColorTraits as traitKey (traitKey)}
      {@render traitChips(traitKey)}
    {/each}
  </FieldGroup>

  <FieldGroup variant="section">
    {#each groupedBoundaryTraits as traitKey (traitKey)}
      {@render traitChips(traitKey)}
    {/each}
  </FieldGroup>
</div>

{#if onExportPng}
  <div class="actions">
    <ButtonGroup fullWidth>
      <Button onclick={onExportPng}>Export PNG</Button>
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

  :global(.field-group-root .chip:has(.chip-badge):not(.is-selected)) {
    opacity: 0.55;
  }

  .actions {
    padding-top: 0.8rem;
  }
</style>
