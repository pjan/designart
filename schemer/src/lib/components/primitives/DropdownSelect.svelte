<script lang="ts" generics="T extends string">
  /**
   * Styled <select> with custom arrow. Two visual variants:
   * - 'default': full-width, bordered (sidebar selects)
   * - 'compact': inline, no left/right border (topbar, mode selects)
   *
   * @component
   * @example
   * <DropdownSelect
   *   value={mode}
   *   options={[{ value: 'a', label: 'Option A' }, { value: 'b', label: 'Option B' }]}
   * />
   */

  let {
    value = $bindable() as T,
    options,
    variant = 'default' as 'default' | 'compact',
    onchange = null as ((v: T) => void) | null,
  }: {
    value: T;
    options: Array<{ value: T; label: string }>;
    variant?: 'default' | 'compact';
    onchange?: ((v: T) => void) | null;
  } = $props();

  function handleChange(e: Event) {
    value = (e.target as HTMLSelectElement).value as T;
    onchange?.(value);
  }
</script>

<select
  class="dropdown-select"
  class:compact={variant === 'compact'}
  {value}
  onchange={handleChange}
>
  {#each options as opt (opt.value)}
    <option value={opt.value}>{opt.label}</option>
  {/each}
</select>

<style>
  .dropdown-select {
    width: 100%;
    padding: 6px 28px 6px 10px;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text);
    outline: none;
    cursor: pointer;
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg width='12' height='12' viewBox='0 0 12 12' fill='%23a3acba' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1.2 3.3a1 1 0 011.4-.1L6 6.3l3.3-3.1a1 1 0 111.3 1.5L6.7 8.4a1 1 0 01-1.3 0L1.3 4.8a1 1 0 01-.1-1.4z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 8px center;
  }

  .dropdown-select:focus {
    border-color: var(--accent);
  }

  .dropdown-select:hover {
    border-color: var(--text-subtle);
  }

  .dropdown-select.compact {
    width: auto;
    padding: 5px 22px 5px 8px;
    border: 1px solid var(--border);
    border-left: none;
    border-right: none;
    border-radius: 0;
    font-family: var(--font-sans);
    font-weight: 500;
    background-position: right 6px center;
    flex-shrink: 0;
  }

  .dropdown-select.compact:hover {
    background-color: var(--bg-hover);
  }
</style>
