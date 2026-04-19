<script lang="ts">
  import type { ExplorePanelProps } from '$algorithms/types.ts';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import ShuffleField from '$lib/components/primitives/ShuffleField.svelte';
  import {
    EXPLORE_TRAIT_META,
    TRICHRO_TRAIT_LABELS,
    TRICHRO_TRAIT_ORDER,
    TRICHRO_VALUE_LABELS,
    type TrichroTraits,
  } from './explore-spec.ts';

  let {
    currentTraits,
    lockedTraits,
    onTraitChange,
    onLockToggle,
    currentExploreSeed,
    onSeedChange,
    onNewSeed,
    onExportPng = undefined,
  }: ExplorePanelProps<TrichroTraits> = $props();

  const traitValues = $derived(currentTraits as unknown as Record<string, string>);

  function traitOptions(traitKey: keyof TrichroTraits) {
    return EXPLORE_TRAIT_META[traitKey].values.map((value) => ({
      value,
      label: TRICHRO_VALUE_LABELS[value] ?? value,
    }));
  }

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

<div class="explore-stack">
  <ButtonGroup variant="spaced">
    <Button onclick={onNewSeed}>Generate</Button>
    {#if onExportPng}
      <Button onclick={onExportPng}>Export PNG</Button>
    {/if}
  </ButtonGroup>

  <FieldGroup label="Explore Seed" variant="section">
    <NumberInput
      value={currentExploreSeed}
      min={0}
      max={Number.MAX_SAFE_INTEGER}
      step={1}
      onchange={onSeedChange}
    />
  </FieldGroup>

  <FieldGroup label="Traits" variant="section">
    {#each TRICHRO_TRAIT_ORDER as traitKey (traitKey)}
      <ShuffleField
        label={TRICHRO_TRAIT_LABELS[traitKey]}
        value={traitValues[traitKey] ?? ''}
        shuffle={!lockedTraits.has(traitKey)}
        onValueChange={(value) => onTraitChange(traitKey, String(value))}
        onShuffleChange={(enabled) => setTraitShuffle(traitKey, enabled)}
        toggleAriaLabel={`Shuffle ${TRICHRO_TRAIT_LABELS[traitKey]}`}
        toggleIcon={shuffleIcon}
        labelAs="span"
        selectionBehavior="show-current"
      >
        {#snippet children(control)}
          <Select
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            value={String(control.displayValue)}
            options={traitOptions(traitKey)}
            onchange={(value) => control.commitManual(value)}
            disabled={control.disabled}
          />
        {/snippet}
      </ShuffleField>
    {/each}
  </FieldGroup>
</div>

<style>
  .explore-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }
</style>
