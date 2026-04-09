/**
 * URL hash state serialization.
 *
 * Encodes/decodes palette state as a base64 JSON blob in the URL hash:
 *   #s=<base64>
 *
 * Only palette-defining state is serialized (what affects the output).
 * UI-only state (selectedHue, selectedLevel, contrastOverlay) is excluded.
 */

import type { SerializableStore, SerializedHue, UrlStateV1, Hue } from './types.js';

const HASH_KEY = 's';
const FORMAT_VERSION = 1;

// ── Serialize ──────────────────────────────────────────────────────────────

export function serializeState(store: SerializableStore): string | null {
  const hues: SerializedHue[] = store.hues.map((h) => {
    const entry: SerializedHue = { n: h.name, H: h.H };
    if (h.keyColor) entry.k = h.keyColor;
    if (h.nameOverridden) entry.no = true;
    return entry;
  });

  const state: UrlStateV1 = {
    v: FORMAT_VERSION,
    hues,
    bg: [store.bgLight, store.bgDark],
    spacing: store.spacingMode,
    chroma: store.chromaMode,
    chromaOv: store.chromaOverrides ?? null,
    colorOv: store.colorOverrides ?? null,
    gray: store.grayMode,
    palette: store.paletteMode,
  };

  try {
    return btoa(JSON.stringify(state));
  } catch {
    return null;
  }
}

// ── Deserialize ────────────────────────────────────────────────────────────

export function deserializeState(hash: string | null | undefined): UrlStateV1 | null {
  if (!hash) return null;

  const fragment = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(fragment);
  const encoded = params.get(HASH_KEY);
  if (!encoded) return null;

  try {
    const state = JSON.parse(atob(encoded)) as unknown;
    if (!state || typeof state !== 'object') return null;
    const s = state as Record<string, unknown>;
    if (s['v'] !== FORMAT_VERSION) return null;
    if (!Array.isArray(s['hues']) || !Array.isArray(s['bg'])) return null;
    return s as unknown as UrlStateV1;
  } catch {
    return null;
  }
}

// ── Apply ──────────────────────────────────────────────────────────────────

/**
 * Write a deserialized state object back into the store.
 * Hue ids are re-assigned so keyed {#each} works correctly.
 */
export function applyStateToStore(
  store: SerializableStore,
  state: UrlStateV1,
  nextId: () => number,
): void {
  store.hues = state.hues.map(
    (h): Hue => ({
      id: nextId(),
      name: h.n,
      H: h.H,
      keyColor: h.k ?? null,
      nameOverridden: h.no ?? false,
    }),
  );

  store.bgLight = state.bg[0] ?? '#ffffff';
  store.bgDark = state.bg[1] ?? '#111111';
  store.spacingMode = state.spacing ?? 'linear';
  store.chromaMode = state.chroma ?? 'even';
  store.chromaOverrides = state.chromaOv ?? null;
  store.colorOverrides = state.colorOv ?? null;
  store.grayMode = state.gray ?? 'tinted';
  store.paletteMode = state.palette ?? 'neutral';
}

// ── Hash helpers ───────────────────────────────────────────────────────────

export function writeHash(encoded: string): void {
  const params = new URLSearchParams();
  params.set(HASH_KEY, encoded);
  history.replaceState(null, '', `#${params.toString()}`);
}

export function clearHash(): void {
  history.replaceState(null, '', location.pathname + location.search);
}
