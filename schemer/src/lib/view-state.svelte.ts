/**
 * Display-only state — selection, overlays, and vision simulation.
 *
 * Kept separate from store.svelte.ts so that none of these values can
 * accidentally become reactive dependencies of generatePalette.
 */

import { DEFAULT_SELECTED_HUE, DEFAULT_SELECTED_LEVEL } from '$constants';
import type { OverlayConfig } from './ui/contrast-overlay.js';

class UIState {
  contrastOverlay: OverlayConfig = $state({
    active: false,
    reference: 'level-0',
    role: 'background',
  });
  selectedHue: number = $state(DEFAULT_SELECTED_HUE);
  selectedLevel: number = $state(DEFAULT_SELECTED_LEVEL);
  visionActive: boolean = $state(false);
  cvdType: string = $state('protanomaly');
}

export const viewState = new UIState();
