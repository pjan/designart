<script lang="ts">
  /**
   * PIN / OTP input — a row of individual character slots with auto-advance,
   * backspace navigation, paste splitting, and optional visual grouping.
   *
   * @component
   * @example
   * <!-- 6-digit OTP -->
   * <PinInput bind:value={code} otp onComplete={verify} />
   *
   * <!-- 4-digit PIN with masking -->
   * <PinInput bind:value={pin} length={4} mask />
   *
   * <!-- Grouped: 123-456 -->
   * <PinInput bind:value={code} length={6} groups={[3, 3]} separator="-" />
   */

  import { untrack, onMount } from 'svelte';

  type PinItem = { kind: 'slot'; idx: number } | { kind: 'sep'; id: number };

  let {
    value = $bindable(''),
    length = 6,
    type = 'numeric' as 'numeric' | 'alphanumeric',
    pattern = undefined as string | undefined,
    placeholder = '○',
    mask = false,
    otp = false,
    groups = undefined as number[] | undefined,
    separator = '—',
    disabled = false,
    readonly = false,
    invalid = false,
    autoFocus = false,
    onchange = null as ((v: string) => void) | null,
    onComplete = null as ((v: string) => void) | null,
    oninvalid = null as ((char: string, idx: number) => void) | null,
    ...rest
  }: {
    value?: string;
    length?: number;
    type?: 'numeric' | 'alphanumeric';
    pattern?: string;
    placeholder?: string;
    mask?: boolean;
    otp?: boolean;
    groups?: number[];
    separator?: string;
    disabled?: boolean;
    readonly?: boolean;
    invalid?: boolean;
    autoFocus?: boolean;
    onchange?: ((v: string) => void) | null;
    onComplete?: ((v: string) => void) | null;
    oninvalid?: ((char: string, idx: number) => void) | null;
    [key: string]: unknown;
  } = $props();

  // ── Per-slot state ─────────────────────────────────────────────────────────

  let slots = $state<string[]>(untrack(() => Array.from({ length }, (_, i) => value[i] ?? '')));
  let inputEls = $state<(HTMLInputElement | null)[]>([]);
  let focusedIdx = $state(-1);

  // ── Character validation ───────────────────────────────────────────────────

  const slotRegex = $derived(
    pattern
      ? new RegExp(`^${pattern}$`)
      : type === 'alphanumeric'
        ? /^[a-zA-Z0-9]$/
        : /^\d$/,
  );

  // ── Render items (flat slots + separators) ─────────────────────────────────

  const items = $derived(
    (() => {
      const resolvedGroups = groups ?? [];
      const groupsValid =
        resolvedGroups.length > 0 && resolvedGroups.reduce((a, b) => a + b, 0) === length;
      if (!groupsValid) {
        return Array.from({ length }, (_, i): PinItem => ({ kind: 'slot', idx: i }));
      }
      const result: PinItem[] = [];
      let slotIdx = 0;
      let sepId = 0;
      for (let g = 0; g < resolvedGroups.length; g++) {
        const groupSize = resolvedGroups[g] ?? 0;
        if (g > 0) result.push({ kind: 'sep', id: sepId++ });
        for (let j = 0; j < groupSize; j++) {
          result.push({ kind: 'slot', idx: slotIdx++ });
        }
      }
      return result;
    })(),
  );

  // ── Sync external value → slots ────────────────────────────────────────────

  $effect(() => {
    const ext = value;
    // Read slots without creating a reactive dependency (avoids the cycle).
    const internal = untrack(() => slots.join(''));
    if (ext !== internal) {
      slots = Array.from({ length }, (_, i) => ext[i] ?? '');
    }
  });

  // ── Auto-focus ─────────────────────────────────────────────────────────────

  onMount(() => {
    if (autoFocus) inputEls[0]?.focus();
  });

  // ── Helpers ────────────────────────────────────────────────────────────────

  function commit(newSlots: string[]) {
    const newValue = newSlots.join('');
    value = newValue;
    onchange?.(newValue);
    if (newSlots.every((s) => s !== '') && newSlots.length === length) {
      onComplete?.(newValue);
    }
  }

  function setSlot(idx: number, char: string) {
    slots[idx] = char;
    commit([...slots]);
  }

  function focusSlot(idx: number) {
    inputEls[idx]?.focus();
  }

  // ── Keyboard handler ───────────────────────────────────────────────────────

  function handleKeyDown(e: KeyboardEvent, idx: number) {
    if (disabled || readonly) return;

    switch (e.key) {
      case 'Backspace':
        e.preventDefault();
        if (slots[idx]) {
          setSlot(idx, '');
        } else if (idx > 0) {
          setSlot(idx - 1, '');
          focusSlot(idx - 1);
        }
        break;

      case 'Delete':
        e.preventDefault();
        setSlot(idx, '');
        break;

      case 'ArrowLeft':
        e.preventDefault();
        if (idx > 0) focusSlot(idx - 1);
        break;

      case 'ArrowRight':
        e.preventDefault();
        if (idx < length - 1) focusSlot(idx + 1);
        break;

      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          if (!slotRegex.test(e.key)) {
            oninvalid?.(e.key, idx);
            return;
          }
          setSlot(idx, e.key);
          if (idx < length - 1) focusSlot(idx + 1);
        }
    }
  }

  // ── Input handler (mobile soft keyboard fallback) ──────────────────────────

  function handleInput(e: Event, idx: number) {
    if (disabled || readonly) return;
    const el = e.target as HTMLInputElement;
    const char = el.value.slice(-1);
    if (!char) return;
    if (!slotRegex.test(char)) {
      el.value = slots[idx] ?? '';
      oninvalid?.(char, idx);
      return;
    }
    setSlot(idx, char);
    el.value = char;
    if (idx < length - 1) focusSlot(idx + 1);
  }

  // ── Paste handler ──────────────────────────────────────────────────────────

  function handlePaste(e: ClipboardEvent, startIdx: number) {
    if (disabled || readonly) return;
    e.preventDefault();
    const text = e.clipboardData?.getData('text') ?? '';
    const validChars = text.split('').filter((c) => slotRegex.test(c));
    const newSlots = [...slots];
    let si = startIdx;
    for (const char of validChars) {
      if (si >= length) break;
      newSlots[si++] = char;
    }
    slots = newSlots;
    commit(newSlots);
    focusSlot(Math.min(si, length - 1));
  }
</script>

<div
  class="pin-input"
  class:is-disabled={disabled}
  class:is-readonly={readonly}
  role="group"
  aria-label={otp ? 'One-time code' : 'PIN'}
  {...rest}
>
  {#each items as item, i (i)}
    {#if item.kind === 'sep'}
      <span class="pin-separator" aria-hidden="true">{separator}</span>
    {:else}
      <input
        class="pin-slot"
        class:is-filled={!!slots[item.idx]}
        class:is-focused={focusedIdx === item.idx}
        class:is-invalid={invalid}
        type={mask ? 'password' : 'text'}
        maxlength={1}
        value={slots[item.idx]}
        {placeholder}
        {disabled}
        readonly={readonly}
        autocomplete={otp ? 'one-time-code' : 'off'}
        inputmode={type === 'numeric' ? 'numeric' : 'text'}
        aria-label="{type === 'alphanumeric' ? 'Character' : 'Digit'} {item.idx + 1} of {length}"
        aria-invalid={invalid || undefined}
        bind:this={inputEls[item.idx]}
        onfocus={() => (focusedIdx = item.idx)}
        onblur={() => (focusedIdx = -1)}
        onkeydown={(e) => handleKeyDown(e, item.idx)}
        oninput={(e) => handleInput(e, item.idx)}
        onpaste={(e) => handlePaste(e, item.idx)}
      />
    {/if}
  {/each}
</div>

<style>
  /* ── Container ──────────────────────────────────────────────────────────── */

  .pin-input {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
  }

  .pin-input.is-disabled {
    opacity: 0.5;
  }

  /* ── Slot ───────────────────────────────────────────────────────────────── */

  .pin-slot {
    width: 2.8rem;
    height: 3rem;
    padding: 0;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    font-family: var(--font-sans);
    font-size: 1.1rem;
    color: var(--text);
    text-align: center;
    outline: none;
    caret-color: transparent;
    transition: border-color 0.1s;
    /* Remove native number spinners */
    appearance: textfield;
    -moz-appearance: textfield;
  }

  .pin-slot::-webkit-outer-spin-button,
  .pin-slot::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .pin-slot:focus,
  .pin-slot.is-focused {
    border-color: var(--accent);
    caret-color: var(--accent);
  }

  /* Hide the ○ placeholder while the slot is focused — the cursor is sufficient */
  .pin-slot:focus::placeholder {
    color: transparent;
  }

  .pin-slot.is-invalid {
    border-color: var(--color-error);
  }

  .pin-slot:disabled {
    cursor: not-allowed;
  }

  /* ── Separator ──────────────────────────────────────────────────────────── */

  .pin-separator {
    font-size: 1.4rem;
    font-family: var(--font-sans);
    color: var(--text-muted);
    user-select: none;
    flex-shrink: 0;
  }
</style>
