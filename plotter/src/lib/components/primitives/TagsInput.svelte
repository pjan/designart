<script lang="ts">
  /**
   * Free-form tags input. Type and press Enter (or the configured delimiter)
   * to add a tag. Backspace on empty input removes the last tag.
   * Paste automatically splits by the delimiter.
   *
   * @component
   * @example
   * <TagsInput bind:value={tags} placeholder="Add tags…" />
   *
   * <!-- With max and custom delimiter -->
   * <TagsInput bind:value={tags} max={5} delimiter=";" />
   */

  let {
    value = $bindable([] as string[]),
    placeholder = '',
    delimiter = ',' as string | string[],
    max = undefined as number | undefined,
    allowDuplicates = false,
    validate = null as ((tag: string, existing: string[]) => boolean) | null,
    addOnBlur = false,
    disabled = false,
    readonly = false,
    invalid = false,
    required = false,
    name = '',
    onchange = null as ((tags: string[]) => void) | null,
    onadd = null as ((tag: string) => void) | null,
    onremove = null as ((tag: string, idx: number) => void) | null,
    oninvalid = null as ((tag: string) => void) | null,
  }: {
    value?: string[];
    placeholder?: string;
    delimiter?: string | string[];
    max?: number;
    allowDuplicates?: boolean;
    validate?: ((tag: string, existing: string[]) => boolean) | null;
    addOnBlur?: boolean;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    required?: boolean;
    name?: string;
    onchange?: ((tags: string[]) => void) | null;
    onadd?: ((tag: string) => void) | null;
    onremove?: ((tag: string, idx: number) => void) | null;
    oninvalid?: ((tag: string) => void) | null;
  } = $props();

  // ── State ─────────────────────────────────────────────────────────────────

  let inputText = $state('');
  let isFocused = $state(false);
  let inputEl = $state<HTMLInputElement | null>(null);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const delimiters = $derived(Array.isArray(delimiter) ? delimiter : [delimiter]);

  function tryAddTag(text: string): boolean {
    const trimmed = text.trim();
    if (!trimmed) return false;

    if (max !== undefined && value.length >= max) {
      oninvalid?.(trimmed);
      return false;
    }

    if (!allowDuplicates && value.includes(trimmed)) {
      oninvalid?.(trimmed);
      return false;
    }

    if (validate && !validate(trimmed, [...value])) {
      oninvalid?.(trimmed);
      return false;
    }

    value = [...value, trimmed];
    onchange?.(value);
    onadd?.(trimmed);
    return true;
  }

  function removeTag(idx: number) {
    if (disabled || readonly) return;
    const tag = value[idx];
    if (tag === undefined) return;
    value = value.filter((_, i) => i !== idx);
    onchange?.(value);
    onremove?.(tag, idx);
    inputEl?.focus();
  }

  // ── Event handlers ─────────────────────────────────────────────────────────

  function handleKeyDown(e: KeyboardEvent) {
    if (disabled || readonly) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      if (inputText.trim()) {
        tryAddTag(inputText);
        inputText = '';
      }
    } else if (e.key === 'Backspace' && inputText === '') {
      e.preventDefault();
      if (value.length > 0) removeTag(value.length - 1);
    }
  }

  function handleInput(e: Event) {
    inputText = (e.target as HTMLInputElement).value;
    const lastChar = inputText.slice(-1);
    if (lastChar && delimiters.includes(lastChar)) {
      const tagText = inputText.slice(0, -1).trim();
      inputText = '';
      if (inputEl) inputEl.value = '';
      if (tagText) tryAddTag(tagText);
    }
  }

  function handlePaste(e: ClipboardEvent) {
    if (disabled || readonly) return;
    e.preventDefault();
    const pasted = e.clipboardData?.getData('text') ?? '';

    // Escape special regex chars in each delimiter
    const escaped = delimiters.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const splitRegex = new RegExp(`[${escaped.join('')}]`);
    const parts = pasted
      .split(splitRegex)
      .map((p) => p.trim())
      .filter(Boolean);

    for (const part of parts) {
      tryAddTag(part);
    }
    inputText = '';
    if (inputEl) inputEl.value = '';
  }

  function handleBlur() {
    isFocused = false;
    if (addOnBlur && inputText.trim()) {
      tryAddTag(inputText);
      inputText = '';
    }
  }

  function handleContainerClick() {
    if (!disabled) inputEl?.focus();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="tags-input"
  class:is-focused={isFocused}
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  class:is-invalid={invalid}
  role="group"
  onclick={handleContainerClick}
  onkeydown={(e) => { if (e.key === 'Enter') handleContainerClick(); }}
>
  {#each value as tag, i (i)}
    <span class="tag">
      <span class="tag-text">{tag}</span>
      {#if !disabled && !readonly}
        <button
          class="tag-remove"
          type="button"
          aria-label="Remove {tag}"
          tabindex="-1"
          onclick={(e) => {
            e.stopPropagation();
            removeTag(i);
          }}
        >
          <svg
            width="8"
            height="8"
            viewBox="0 0 8 8"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <line x1="1" y1="1" x2="7" y2="7" />
            <line x1="7" y1="1" x2="1" y2="7" />
          </svg>
        </button>
      {/if}
    </span>
  {/each}

  <input
    class="tags-input-field"
    type="text"
    value={inputText}
    placeholder={value.length === 0 ? placeholder : ''}
    {disabled}
    readonly={readonly}
    {required}
    bind:this={inputEl}
    onfocus={() => (isFocused = true)}
    onblur={handleBlur}
    onkeydown={handleKeyDown}
    oninput={handleInput}
    onpaste={handlePaste}
  />

  {#if name}
    <input type="hidden" {name} value={value.join(',')} />
  {/if}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .tags-input {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    padding: 0.4rem 0.6rem;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    cursor: text;
    min-height: 3rem;
    width: 100%;
    transition: border-color 0.1s;
    box-sizing: border-box;
  }

  .tags-input.is-focused {
    border-color: var(--accent);
  }

  .tags-input.is-invalid {
    border-color: var(--color-error);
  }

  .tags-input.is-disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .tags-input.is-readonly {
    cursor: default;
  }

  /* ── Tag chip ───────────────────────────────────────────────────────────── */

  .tag {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.1rem 0.4rem 0.1rem 0.6rem;
    background: var(--bg-neutral);
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    white-space: nowrap;
    max-width: 18rem;
    line-height: 1.4;
  }

  .tag-text {
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    min-width: 0;
  }

  /* ── Remove button ──────────────────────────────────────────────────────── */

  .tag-remove {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.4rem;
    height: 1.4rem;
    background: none;
    border: none;
    border-radius: 0.2rem;
    color: var(--text-subtle);
    cursor: pointer;
    padding: 0;
    flex-shrink: 0;
  }

  .tag-remove:hover {
    background: var(--bg-hover);
    color: var(--text);
  }

  /* ── Text input ─────────────────────────────────────────────────────────── */

  .tags-input-field {
    flex: 1;
    min-width: 8rem;
    border: none;
    background: none;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    outline: none;
    padding: 0;
    height: 2rem;
  }

  .tags-input-field::placeholder {
    color: var(--text-muted);
  }

  .tags-input-field:disabled {
    cursor: not-allowed;
  }
</style>
