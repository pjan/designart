import LZString from 'lz-string';

export interface DecodedState {
  readonly params: Record<string, unknown>;
}

interface UrlStatePayload {
  v: 1;
  params: Record<string, unknown>;
}

export function encodeState(params: Record<string, unknown>): string {
  const payload: UrlStatePayload = { v: 1, params };
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  return `#${compressed}`;
}

export function decodeState(hash: string): DecodedState | null {
  if (!hash || hash === '#') return null;

  const compressed = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!compressed) return null;

  try {
    const decompressed = LZString.decompressFromEncodedURIComponent(compressed);
    if (!decompressed) return null;

    const parsed: unknown = JSON.parse(decompressed);
    if (!isValidPayload(parsed)) return null;

    return { params: parsed.params };
  } catch {
    return null;
  }
}

function isValidPayload(value: unknown): value is UrlStatePayload {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (obj['v'] !== 1) return false;
  if (typeof obj['params'] !== 'object' || obj['params'] === null) return false;
  return true;
}

// ─── Explore hash (integer seed, no prefix) ──────────────────────────────────

export function isExploreHash(hash: string): boolean {
  return decodeExploreHash(hash) !== null;
}

export function decodeExploreHash(hash: string): number | null {
  if (!hash || hash === '#') return null;
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw || !/^\d+$/.test(raw)) return null;
  const num = parseInt(raw, 10);
  if (!isFinite(num) || num < 0) return null;
  return num;
}

export function encodeExploreHash(seed: number): string {
  return `#${seed}`;
}
