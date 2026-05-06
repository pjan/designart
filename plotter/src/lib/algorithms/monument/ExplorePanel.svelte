<script lang="ts">
  import type { ExplorePanelProps } from '$algorithms/types.ts';
  import type { ChipOption } from '$lib/components/primitives/ChipGroup.svelte';
  import ChipGroup from '$lib/components/primitives/ChipGroup.svelte';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import ShuffleField from '$lib/components/primitives/ShuffleField.svelte';
  import {
    EXPLORE_TRAIT_META,
    MONUMENT_TRAIT_LABELS,
    MONUMENT_VALUE_LABELS,
    type MonumentTraits,
  } from './explore-spec.ts';
  import { tributeSwatches } from './palettes.ts';

  let {
    currentTraits,
    lockedTraits,
    onTraitChange,
    onLockToggle,
    onExportPng = undefined,
    onExportSvg = undefined,
  }: ExplorePanelProps<MonumentTraits> = $props();

  const traitValues = $derived(currentTraits as unknown as Record<string, string>);

  function chipOptions(traitKey: keyof MonumentTraits): ChipOption[] {
    return EXPLORE_TRAIT_META[traitKey].values.map((value) => ({
      value,
      label: MONUMENT_VALUE_LABELS[value] ?? value,
    }));
  }

  function paletteTrailingVisual(title: string): string {
    const swatches = tributeSwatches(title);
    return `
      <span style="display:flex;gap:0.2rem;align-items:center;">
        ${swatches
          .map(
            (hex) => `
              <span
                style="
                  width:1.2rem;
                  height:1.2rem;
                  border-radius:0.2rem;
                  flex-shrink:0;
                  background:${hex};
                  border:1px solid color-mix(in srgb, currentColor 18%, transparent);
                  box-sizing:border-box;
                "
              ></span>`,
          )
          .join('')}
      </span>
    `;
  }

  const tributeOptions = $derived(
    EXPLORE_TRAIT_META.tribute.values.map((value) => ({
      value,
      label: MONUMENT_VALUE_LABELS[value] ?? value,
      trailingVisual: paletteTrailingVisual(value),
    })),
  );

  function setTraitShuffle(traitKey: keyof MonumentTraits, enabled: boolean) {
    const currentlyEnabled = !lockedTraits.has(traitKey);
    if (currentlyEnabled !== enabled) onLockToggle(traitKey);
  }
</script>

{#snippet shuffleIcon()}
  <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="0" aria-hidden="true">
    <path d="M17 17h-1.559l-9.7-10.673A1 1 0 0 0 5.001 6H2v2h2.559l4.09 4.5-4.09 4.501H2v2h3.001a1 1 0 0 0 .74-.327L10 13.987l4.259 4.686a1 1 0 0 0 .74.327H17v3l5-4-5-4v3z"></path>
    <path d="M15.441 8H17v3l5-3.938L17 3v3h-2.001a1 1 0 0 0-.74.327l-3.368 3.707 1.48 1.346L15.441 8z"></path>
  </svg>
{/snippet}

{#snippet traitChips(traitKey: keyof MonumentTraits, columns = 3)}
  <ShuffleField
    label={MONUMENT_TRAIT_LABELS[traitKey]}
    value={traitValues[traitKey] ?? ''}
    shuffle={!lockedTraits.has(traitKey)}
    onValueChange={(value) => onTraitChange(traitKey, String(value))}
    onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
    toggleAriaLabel={`Shuffle ${MONUMENT_TRAIT_LABELS[traitKey]}`}
    toggleIcon={shuffleIcon}
    labelAs="legend"
  >
    {#snippet children(control)}
      <ChipGroup
        aria-labelledby={control.labelId}
        aria-describedby={control.describedBy}
        value={String(control.displayValue)}
        options={chipOptions(traitKey)}
        {columns}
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
    <ShuffleField
      label={MONUMENT_TRAIT_LABELS.tribute}
      value={traitValues.tribute ?? ''}
      shuffle={!lockedTraits.has('tribute')}
      onValueChange={(value) => onTraitChange('tribute', String(value))}
      onShuffleChange={(enabled) => setTraitShuffle('tribute', enabled)}
      toggleAriaLabel="Shuffle Tribute"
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
          options={tributeOptions}
          searchable
          placeholder={control.placeholder ?? 'Select a tribute...'}
          onchange={(value) => control.commitManual(value)}
          disabled={control.disabled}
        />
      {/snippet}
    </ShuffleField>
    {@render traitChips('surface', 3)}
  </FieldGroup>

  <FieldGroup variant="section">
    {@render traitChips('orientation', 2)}
    {@render traitChips('construction', 3)}
    {@render traitChips('process', 3)}
  </FieldGroup>

  <FieldGroup variant="section">
    {@render traitChips('colorPlacement', 3)}
    {@render traitChips('outline', 2)}
  </FieldGroup>
</div>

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

  .actions {
    padding-top: 0.8rem;
  }
</style>
