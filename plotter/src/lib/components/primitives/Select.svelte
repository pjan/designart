<script module lang="ts">
  /** Types exported so consumers can annotate their options arrays. */
  export interface SelectOption<V extends string = string> {
    value: V;
    label: string;
    description?: string;
    leadingVisual?: string;
    trailingVisual?: string;
    disabled?: boolean;
  }

  export interface SelectGroup<V extends string = string> {
    label: string;
    options: SelectOption<V>[];
  }

  export type SelectItem<V extends string = string> = SelectOption<V> | SelectGroup<V>;
</script>

<script lang="ts" generics="T extends string">
  /**
   * Full-featured custom select with rich option content, groups, search,
   * and all standard control states (disabled, readonly, invalid, loading).
   *
   * Options can include a leadingVisual (SVG string), description, and per-item
   * disabled. Options may be flat or grouped.
   *
   *
   * @component
   * @example
   * <Select bind:value={mode} options={[
   *   { value: 'perlin', label: 'Perlin', leadingVisual: svgString },
   *   { value: 'curl',   label: 'Curl' },
   * ]} />
   */

  import { portal } from './portal.js';

  function isGroup(item: SelectItem<T>): item is SelectGroup<T> {
    // SelectOption has no 'options' field; SelectGroup does — safe discriminant.
    return 'options' in item;
  }

  let {
    value = $bindable('' as T),
    options,
    onchange = null as ((v: T) => void) | null,
    placeholder = '',
    disabled = false,
    readonly = false,
    invalid = false,
    loading = false,
    searchable = false,
    variant = 'default' as 'default' | 'compact',
    menuWidth = undefined as number | string | undefined,
    ...rest
  }: {
    value?: T;
    options: SelectItem<T>[];
    onchange?: ((v: T) => void) | null;
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    loading?: boolean;
    searchable?: boolean;
    variant?: 'default' | 'compact';
    menuWidth?: number | string;
    [key: string]: unknown;
  } = $props();

  // ── State ─────────────────────────────────────────────────────────────────

  let isOpen = $state(false);
  let searchQuery = $state('');
  let highlightedValue = $state<T | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);
  let menuEl = $state<HTMLDivElement | null>(null);
  let searchInputEl = $state<HTMLInputElement | null>(null);
  let menuTop = $state(0);
  let menuLeft = $state(0);
  let computedMenuWidth = $state('20rem');
  let openUpward = $state(false);
  let typeaheadBuffer = $state('');
  let typeaheadTimer = $state<ReturnType<typeof setTimeout> | null>(null);

  // ── Derived ───────────────────────────────────────────────────────────────

  const selectedOption = $derived(
    (() => {
      for (const item of options) {
        if (isGroup(item)) {
          const found = item.options.find((o) => o.value === value);
          if (found) return found;
        } else {
          if ((item as SelectOption<T>).value === value) return item as SelectOption<T>;
        }
      }
      return undefined;
    })(),
  );

  const filteredItems = $derived(
    (() => {
      if (!searchable || !searchQuery.trim()) return options;
      const q = searchQuery.toLowerCase();
      const result: SelectItem<T>[] = [];
      for (const item of options) {
        if (isGroup(item)) {
          const filtered = item.options.filter(
            (o) =>
              o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q),
          );
          if (filtered.length > 0) result.push({ ...item, options: filtered });
        } else {
          const o = item as SelectOption<T>;
          if (o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q)) {
            result.push(item);
          }
        }
      }
      return result;
    })(),
  );

  const flatFiltered = $derived(
    (() => {
      const flat: SelectOption<T>[] = [];
      for (const item of filteredItems) {
        if (isGroup(item)) {
          flat.push(...item.options.filter((o) => !o.disabled));
        } else {
          const o = item as SelectOption<T>;
          if (!o.disabled) flat.push(o);
        }
      }
      return flat;
    })(),
  );

  // ── Effects ───────────────────────────────────────────────────────────────

  // Focus search input when menu opens in searchable mode.
  $effect(() => {
    if (isOpen && searchable && searchInputEl) {
      searchInputEl.focus();
    }
  });

  // Reset highlight and search when menu closes.
  $effect(() => {
    if (!isOpen) {
      highlightedValue = null;
      searchQuery = '';
    }
  });

  // Scroll highlighted option into view (optional chaining guards jsdom).
  $effect(() => {
    if (!highlightedValue || !isOpen || !menuEl) return;
    const el = menuEl.querySelector(`[data-value="${highlightedValue}"]`) as HTMLElement | null;
    el?.scrollIntoView?.({ block: 'nearest' });
  });

  // Position the menu and register outside-click handler.
  $effect(() => {
    if (!isOpen) return;
    positionMenu();

    function onOutside(e: MouseEvent) {
      const t = e.target as Node;
      if (!triggerEl?.contains(t) && !menuEl?.contains(t)) close();
    }

    function onReposition() {
      positionMenu();
    }

    document.addEventListener('mousedown', onOutside);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);

    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  });

  // ── Positioning ───────────────────────────────────────────────────────────

  function positionMenu() {
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    const estimatedMenuH = Math.min(flatFiltered.length * 32 + (searchable ? 44 : 0), 320) + 8;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;

    if (spaceBelow >= estimatedMenuH || spaceBelow >= spaceAbove) {
      menuTop = rect.bottom + 4;
      openUpward = false;
    } else {
      menuTop = rect.top - estimatedMenuH - 4;
      openUpward = true;
    }

    menuLeft = rect.left;
    computedMenuWidth = menuWidth
      ? typeof menuWidth === 'number'
        ? `${menuWidth}px`
        : menuWidth
      : `${rect.width}px`;
  }

  // ── Interactions ───────────────────────────────────────────────────────────

  function open(initialHighlight?: T | null) {
    if (disabled || readonly || loading) return;
    isOpen = true;
    // Set initial highlight: explicit override → selected value → null
    highlightedValue = initialHighlight !== undefined ? initialHighlight : ((value as T) || null);
  }

  function close() {
    isOpen = false;
    triggerEl?.focus();
  }

  function select(opt: SelectOption<T>) {
    if (opt.disabled) return;
    value = opt.value;
    onchange?.(value);
    isOpen = false;
  }

  function moveHighlight(dir: 1 | -1) {
    const flat = flatFiltered;
    if (flat.length === 0) return;
    const idx = flat.findIndex((o) => o.value === highlightedValue);
    let next: number;
    if (idx === -1) {
      next = dir === 1 ? 0 : flat.length - 1;
    } else {
      next = (idx + dir + flat.length) % flat.length;
    }
    highlightedValue = flat[next]?.value ?? null;
  }

  function handleTypeAhead(char: string) {
    if (typeaheadTimer) clearTimeout(typeaheadTimer);
    typeaheadBuffer += char.toLowerCase();
    const match = flatFiltered.find((o) =>
      o.label.toLowerCase().startsWith(typeaheadBuffer),
    );
    if (match) highlightedValue = match.value;
    typeaheadTimer = setTimeout(() => {
      typeaheadBuffer = '';
      typeaheadTimer = null;
    }, 500);
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        const flat = flatFiltered;
        if (e.key === 'ArrowDown') {
          // Highlight selected value; if none, highlight first item.
          const sel = flat.find((o) => o.value === value);
          open(sel?.value ?? flat[0]?.value ?? null);
        } else if (e.key === 'ArrowUp') {
          const sel = flat.find((o) => o.value === value);
          open(sel?.value ?? flat[flat.length - 1]?.value ?? null);
        } else {
          open();
        }
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        moveHighlight(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveHighlight(-1);
        break;
      case 'Home':
        e.preventDefault();
        if (flatFiltered.length > 0) highlightedValue = flatFiltered[0]?.value ?? null;
        break;
      case 'End':
        e.preventDefault();
        if (flatFiltered.length > 0)
          highlightedValue = flatFiltered[flatFiltered.length - 1]?.value ?? null;
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedValue) {
          const opt = flatFiltered.find((o) => o.value === highlightedValue);
          if (opt) select(opt);
        }
        break;
      case 'Escape':
        e.preventDefault();
        close();
        break;
      case 'Tab':
        close();
        break;
      default:
        if (!searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          handleTypeAhead(e.key);
        }
    }
  }

  function handleSearchKeyDown(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Home', 'End', 'Tab'].includes(e.key)) {
      handleKeyDown(e);
    }
  }
</script>

<!-- ── Trigger ──────────────────────────────────────────────────────────── -->
<button
  class="select-trigger"
  class:compact={variant === 'compact'}
  class:is-open={isOpen}
  class:is-invalid={invalid}
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  class:is-loading={loading}
  bind:this={triggerEl}
  disabled={disabled || undefined}
  aria-haspopup="listbox"
  aria-expanded={isOpen}
  onclick={() => { if (isOpen) { close(); } else { open(); } }}
  onkeydown={handleKeyDown}
  {...rest}
>
  {#if selectedOption?.leadingVisual}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <span class="select-visual" aria-hidden="true">{@html selectedOption.leadingVisual}</span>
  {/if}

  <span class="select-value" class:is-placeholder={!selectedOption}>
    {selectedOption?.label ?? placeholder}
  </span>

  {#if selectedOption?.trailingVisual}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <span class="select-trailing-visual" aria-hidden="true">{@html selectedOption.trailingVisual}</span>
  {/if}

  {#if loading}
    <span class="select-spinner" aria-hidden="true"></span>
  {:else}
    <span class="select-arrow" aria-hidden="true">
      <svg viewBox="0 0 12 12" fill="currentColor">
        <path
          d="M1.2 3.3a1 1 0 011.4-.1L6 6.3l3.3-3.1a1 1 0 111.3 1.5L6.7 8.4a1 1 0 01-1.3 0L1.3 4.8a1 1 0 01-.1-1.4z"
        />
      </svg>
    </span>
  {/if}
</button>

<!-- ── Menu (portaled) ──────────────────────────────────────────────────── -->
{#if isOpen}
  <div
    use:portal
    class="select-menu"
    class:opens-upward={openUpward}
    bind:this={menuEl}
    style:top="{menuTop}px"
    style:left="{menuLeft}px"
    style:width={computedMenuWidth}
    role="listbox"
  >
    {#if searchable}
      <div class="select-search">
        <input
          class="select-search-input"
          type="text"
          placeholder="Filter…"
          bind:value={searchQuery}
          bind:this={searchInputEl}
          oninput={() => {
            // reset highlight when search changes
            highlightedValue = flatFiltered[0]?.value ?? null;
          }}
          onkeydown={handleSearchKeyDown}
        />
      </div>
    {/if}

    <div class="select-options">
      {#if filteredItems.length === 0}
        <div class="select-empty">No options</div>
      {:else}
        {#each filteredItems as item (isGroup(item) ? `g:${item.label}` : (item as SelectOption<T>).value)}
          {#if isGroup(item)}
            <div class="select-group-header">{item.label}</div>
            {#each item.options as opt (opt.value)}
              {@render optionRow(opt)}
            {/each}
          {:else}
            {@render optionRow(item as SelectOption<T>)}
          {/if}
        {/each}
      {/if}
    </div>
  </div>
{/if}

{#snippet optionRow(opt: SelectOption<T>)}
  <button
    class="select-option"
    class:is-selected={opt.value === value}
    class:is-highlighted={opt.value === highlightedValue}
    class:is-disabled={opt.disabled}
    disabled={opt.disabled}
    data-value={opt.value}
    role="option"
    aria-selected={opt.value === value}
    onclick={() => select(opt)}
    onmouseenter={() => !opt.disabled && (highlightedValue = opt.value)}
  >
    {#if opt.leadingVisual}
      <!-- eslint-disable-next-line svelte/no-at-html-tags -->
      <span class="select-option-visual" aria-hidden="true">{@html opt.leadingVisual}</span>
    {/if}

    <span class="select-option-text">
      <span class="select-option-label">{opt.label}</span>
      {#if opt.description}
        <span class="select-option-desc">{opt.description}</span>
      {/if}
    </span>

    {#if opt.trailingVisual}
      <!-- eslint-disable-next-line svelte/no-at-html-tags -->
      <span class="select-option-trailing" aria-hidden="true">{@html opt.trailingVisual}</span>
    {/if}

    {#if opt.value === value}
      <span class="select-option-check" aria-hidden="true">
        <svg
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="2,6 5,9 10,3" />
        </svg>
      </span>
    {/if}
  </button>
{/snippet}

<style>
  /* ── Trigger ──────────────────────────────────────────────────────────── */

  .select-trigger {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    height: 3rem;
    padding: 0 1rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    cursor: pointer;
    text-align: left;
    outline: none;
    transition:
      border-color 0.1s,
      opacity 0.1s;
  }

  .select-trigger:hover:not(:disabled):not(.is-readonly) {
    border-color: var(--text-subtle);
  }

  .select-trigger:focus-visible,
  .select-trigger.is-open {
    border-color: var(--accent);
  }

  .select-trigger.is-invalid {
    border-color: var(--color-error);
  }

  .select-trigger.is-disabled,
  .select-trigger:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .select-trigger.is-readonly {
    cursor: default;
  }

  .select-trigger.is-loading {
    cursor: wait;
  }

  /* Compact — borderless inline variant.
     The surrounding container (inline-row, ToggleButton slot, etc.) provides
     the visual border. The trigger itself must have no border to avoid
     double-lines at the top and bottom. */
  .select-trigger.compact {
    width: auto;
    padding: 0.5rem 0.8rem;
    border: none;
    border-radius: 0;
    flex-shrink: 0;
  }

  .select-trigger.compact:hover:not(:disabled):not(.is-readonly) {
    background-color: var(--bg-hover);
  }

  /* ── Trigger inner elements ──────────────────────────────────────────── */

  .select-visual {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  .select-visual :global(svg) {
    width: 1.6rem;
    height: 1.6rem;
    display: block;
  }

  .select-trailing-visual {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-left: auto; /* push to the right, before the chevron */
    padding-right: 0.2rem;
  }

  .select-trailing-visual :global(svg) {
    display: block;
  }

  .select-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 1.3;
  }

  .select-value.is-placeholder {
    color: var(--text-muted);
  }

  .select-arrow {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    color: var(--text-subtle);
  }

  .select-arrow svg {
    width: 1.2rem;
    height: 1.2rem;
    transition: transform 0.15s ease;
  }

  .select-trigger.is-open .select-arrow svg {
    transform: rotate(180deg);
  }

  /* Loading spinner in trigger */
  .select-spinner {
    flex-shrink: 0;
    width: 1.2rem;
    height: 1.2rem;
    border-radius: 50%;
    border: 1.5px solid color-mix(in srgb, var(--border-control) 60%, transparent);
    border-top-color: var(--text-muted);
    animation: sel-spin 0.65s linear infinite;
  }

  @keyframes sel-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ── Menu (portaled, scoped via :global on the parent) ────────────────── */
  /* Note: .select-menu is portaled to document.body.
     Styles below MUST use :global() wrappers where the element is outside
     this component's scoped tree. We use a local wrapper trick instead:
     the menu element is conditionally rendered inside this component and
     then appended to body by the portal action — Svelte's scoping still
     applies to the generated class names. */

  :global(.select-menu) {
    position: fixed;
    z-index: 1000;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-lg);
    overflow: hidden;
    min-width: 12rem;
  }

  :global(.select-options) {
    overflow-y: auto;
    max-height: 28rem;
  }

  :global(.select-search) {
    padding: 0.6rem;
    border-bottom: 1px solid var(--border-light);
  }

  :global(.select-search-input) {
    width: 100%;
    padding: 0.4rem 0.8rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg-neutral);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    outline: none;
    box-sizing: border-box;
  }

  :global(.select-search-input:focus) {
    border-color: var(--accent);
  }

  :global(.select-group-header) {
    padding: 0.8rem 1rem 0.3rem;
    font-size: 1rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    font-family: var(--font-sans);
    user-select: none;
  }

  :global(.select-option) {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    width: 100%;
    padding: 0.6rem 1rem;
    border: none;
    background: none;
    text-align: left;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    cursor: pointer;
    outline: none;
  }

  :global(.select-option.is-highlighted) {
    background: var(--bg-hover);
  }

  :global(.select-option.is-selected) {
    color: var(--accent);
  }

  :global(.select-option.is-disabled) {
    opacity: 0.4;
    cursor: not-allowed;
  }

  :global(.select-option-visual) {
    flex-shrink: 0;
    display: flex;
    align-items: center;
  }

  :global(.select-option-visual svg) {
    width: 2rem;
    height: 2rem;
    display: block;
  }

  :global(.select-option-text) {
    flex: 1;
    min-width: 0;
  }

  :global(.select-option-label) {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.3;
  }

  :global(.select-option-desc) {
    display: block;
    font-size: 1.1rem;
    color: var(--text-muted);
    margin-top: 0.1rem;
    line-height: 1.3;
  }

  :global(.select-option-trailing) {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-left: auto;
    padding-left: 0.8rem;
  }

  :global(.select-option-trailing svg) {
    display: block;
  }

  :global(.select-option-check) {
    flex-shrink: 0;
    color: var(--accent);
    display: flex;
    align-items: center;
  }

  :global(.select-option-check svg) {
    width: 1.2rem;
    height: 1.2rem;
  }

  :global(.select-empty) {
    padding: 1.2rem 1rem;
    font-size: 1.2rem;
    color: var(--text-muted);
    text-align: center;
    font-family: var(--font-sans);
  }
</style>
