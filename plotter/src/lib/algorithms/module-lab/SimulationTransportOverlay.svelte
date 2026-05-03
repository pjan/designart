<script lang="ts">
  import type { SketchAnimationSettings, SketchAnimationState } from '$algorithms/types.ts';
  import Button from '$lib/components/primitives/Button.svelte';
  import ButtonGroup from '$lib/components/primitives/ButtonGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import {
    packingAnimationOrderOptions,
    simulationStepsPerFrameLabel,
    simulationStepsPerFrameRange,
    simulationSupportsTrails,
  } from './animation-controls.ts';
  import type { ModuleLabParams } from './params.ts';

  let {
    state,
    params,
    onPlay,
    onPause,
    onStep,
    onRestart,
    onSettingsChange,
  }: {
    state: SketchAnimationState;
    params?: ModuleLabParams;
    onPlay: () => void;
    onPause: () => void;
    onStep: () => void;
    onRestart: () => void;
    onSettingsChange?: (settings: SketchAnimationSettings) => void;
  } = $props();

  const statusLabel = $derived(state.playing ? 'Live' : 'Paused');
  const progressLabel = $derived(state.label ?? `Frame ${state.frame}`);
  const animationKind = $derived(
    params?.scene === 'simulation'
      ? 'simulation'
      : params?.scene === 'packing' && params.packing.mode !== 'siblings'
        ? 'packing'
        : null,
  );

  function update(settings: SketchAnimationSettings): void {
    onSettingsChange?.(settings);
  }
</script>

<div class="transport-overlay" aria-live="polite">
  <div class="transport-panel">
    <div class="transport-header">
      <div class="transport-title-row">
        <span class="status-dot" class:is-playing={state.playing}></span>
        <span class="transport-title">Animation</span>
        <span class="transport-state">{statusLabel}</span>
      </div>
      <div class="transport-meta">
        <span>{progressLabel}</span>
        {#if state.fps !== undefined && state.fps > 0}
          <span>{state.fps.toFixed(0)} fps</span>
        {/if}
      </div>
    </div>

    <div class="transport-content">
      <FieldGroup label="Transport" variant="section">
        <ButtonGroup variant="connected" fullWidth>
          {#if state.playing}
            <Button onclick={onPause}>Pause</Button>
          {:else}
            <Button onclick={onPlay}>Play</Button>
          {/if}
          <Button onclick={onStep} disabled={state.playing}>Step</Button>
          <Button onclick={onRestart}>Restart</Button>
        </ButtonGroup>
      </FieldGroup>

    {#if params && animationKind === 'simulation'}
      {@const stepsRange = simulationStepsPerFrameRange(params.simulation.mode)}
      <FieldGroup label="Playback" variant="section">
        <Field
          label={simulationStepsPerFrameLabel(params.simulation.mode)}
          labelAs="span"
          headerValue={{ value: params.simulation.animation.stepsPerFrame, decimals: 0 }}
        >
          {#snippet children(control)}
          <Slider
            bind:value={params.simulation.animation.stepsPerFrame}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            min={stepsRange.min}
            max={stepsRange.max}
            step={stepsRange.step}
            numericInput
            oninput={(value) => update({ stepsPerFrame: value })}
          />
          {/snippet}
        </Field>
        <Field
          label="Speed"
          labelAs="span"
          headerValue={{ value: params.simulation.animation.speed, decimals: 1, suffix: 'x' }}
        >
          {#snippet children(control)}
          <Slider
            bind:value={params.simulation.animation.speed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            min={0.1}
            max={4}
            step={0.1}
            numericInput
            oninput={(value) => update({ speed: value })}
          />
          {/snippet}
        </Field>
        {#if simulationSupportsTrails(params.simulation.mode)}
          <Field label="Trails" labelAs="span">
            {#snippet children(control)}
            <ToggleSwitch
              bind:checked={params.simulation.animation.showTrails}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
              size="sm"
              onchange={(value) => update({ showTrails: value })}
            />
            {/snippet}
          </Field>
          {#if params.simulation.animation.showTrails}
            <Field
              label="Trail fade"
              labelAs="span"
              headerValue={{ value: params.simulation.animation.trailFade, decimals: 2 }}
            >
              {#snippet children(control)}
              <Slider
                bind:value={params.simulation.animation.trailFade}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
                oninput={(value) => update({ trailFade: value })}
              />
              {/snippet}
            </Field>
          {/if}
        {/if}
      </FieldGroup>
    {:else if params && animationKind === 'packing'}
      <FieldGroup label="Reveal" variant="section">
        <Field label="Order" labelAs="span">
          {#snippet children(control)}
          <Select
            bind:value={params.packing.animation.order}
            options={packingAnimationOrderOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            onchange={(value) => update({ order: value })}
          />
          {/snippet}
        </Field>
        <Field
          label="Circles per frame"
          labelAs="span"
          headerValue={{ value: params.packing.animation.itemsPerFrame, decimals: 0 }}
        >
          {#snippet children(control)}
          <Slider
            bind:value={params.packing.animation.itemsPerFrame}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            min={1}
            max={250}
            step={1}
            numericInput
            oninput={(value) => update({ itemsPerFrame: value })}
          />
          {/snippet}
        </Field>
        <Field
          label="Speed"
          labelAs="span"
          headerValue={{ value: params.packing.animation.speed, decimals: 1, suffix: 'x' }}
        >
          {#snippet children(control)}
          <Slider
            bind:value={params.packing.animation.speed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            min={0.1}
            max={4}
            step={0.1}
            numericInput
            oninput={(value) => update({ speed: value })}
          />
          {/snippet}
        </Field>
        <Field label="Grow radius" labelAs="span">
          {#snippet children(control)}
          <ToggleSwitch
            bind:checked={params.packing.animation.growRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            size="sm"
            onchange={(value) => update({ growRadius: value })}
          />
          {/snippet}
        </Field>
        <Field label="Loop" labelAs="span">
          {#snippet children(control)}
          <ToggleSwitch
            bind:checked={params.packing.animation.loop}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
            size="sm"
            onchange={(value) => update({ loop: value })}
          />
          {/snippet}
        </Field>
      </FieldGroup>
    {/if}
    </div>
  </div>
</div>

<style>
  .transport-overlay {
    position: absolute;
    inset-block-start: 1.6rem;
    inset-inline-end: 1.6rem;
    z-index: 6;
    pointer-events: none;
  }

  .transport-panel {
    width: 300px;
    max-height: calc(100vh - 3.2rem);
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--border-light);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--bg) 94%, transparent);
    box-shadow: 0 1.6rem 4rem color-mix(in srgb, #000 18%, transparent);
    backdrop-filter: blur(12px);
    pointer-events: auto;
  }

  .transport-header {
    flex-shrink: 0;
    width: 100%;
    padding: 14px 16px 10px;
    border-bottom: 1px solid var(--border-light);
    box-sizing: border-box;
  }

  .transport-title-row {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    min-width: 0;
  }

  .transport-title {
    color: var(--text);
    font-family: var(--font-sans);
    font-size: 1.4rem;
    font-weight: 600;
    line-height: 1.25;
  }

  .transport-state {
    margin-left: auto;
    color: var(--text-subtle);
    font-family: var(--font-sans);
    font-size: 1rem;
    line-height: 1.4;
  }

  .transport-meta {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-top: 0.25rem;
    color: var(--text-muted);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    line-height: 1.45;
  }

  .transport-meta span:not(:first-child)::before {
    content: '·';
    margin-right: 0.6rem;
    color: var(--text-subtle);
  }

  .transport-content {
    display: flex;
    flex-direction: column;
    gap: 1.6rem;
    width: 100%;
    min-height: 0;
    overflow-y: auto;
    padding: 16px;
    box-sizing: border-box;
    scrollbar-width: none;
  }

  .transport-content::-webkit-scrollbar {
    display: none;
  }

  .status-dot {
    width: 0.7rem;
    height: 0.7rem;
    border-radius: 999px;
    background: var(--text-subtle);
  }

  .status-dot.is-playing {
    background: var(--accent);
  }

  @media (max-width: 760px) {
    .transport-overlay {
      inset-block-start: auto;
      inset-block-end: 1rem;
      inset-inline: 1rem;
      display: flex;
      justify-content: center;
    }

    .transport-panel {
      width: 100%;
      max-width: 100%;
      max-height: min(70vh, 54rem);
    }
  }
</style>
