<script lang="ts">
  /**
   * Card header with a color dot, editable name, and optional action button.
   *
   * @component
   * @example
   * <SidebarCardHeader color="#3B82F6" name={hueName} onremove={() => removeHue(idx)} />
   */

  let {
    color = null as string | null,
    name = $bindable(''),
    onremove = null as (() => void) | null,
    onnamechange = null as ((n: string) => void) | null,
  }: {
    color?: string | null;
    name?: string;
    onremove?: (() => void) | null;
    onnamechange?: ((n: string) => void) | null;
  } = $props();

  function handleNameChange(e: Event) {
    name = (e.target as HTMLInputElement).value;
    onnamechange?.(name);
  }
</script>

<div class="sidebar-card-header">
  {#if color}
    <span class="color-dot" style="background: {color}"></span>
  {/if}
  <input type="text" class="name-input" bind:value={name} onchange={handleNameChange} />
  {#if onremove}
    <button class="remove-button" onclick={onremove}>&times;</button>
  {/if}
</div>

<style>
  .sidebar-card-header {
    color: var(--text);
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }

  .color-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
    border: 1px solid var(--gray-100);
  }

  .name-input {
    flex: 1;
    border: none;
    background: none;
    outline: none;
    padding: 0;
    min-width: 0;
    font-size: 11px;
    font-weight: 500;
    color: var(--text);
    font-family: var(--font-sans);
  }

  .name-input:focus {
    background: var(--bg-neutral);
    border-radius: 3px;
    padding: 0 3px;
  }

  .remove-button {
    background: none;
    border: none;
    color: var(--text-subtle);
    cursor: pointer;
    font-size: 16px;
    padding: 0 2px;
    line-height: 1;
  }

  .remove-button:hover {
    color: var(--accent);
  }
</style>
