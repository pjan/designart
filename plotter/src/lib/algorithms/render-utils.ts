export interface LoadingCanvas {
  canvas: HTMLCanvasElement;
  setPhase(phase: string): void;
  /** Stop animation and draw one final static frame with the given phase label. */
  finalizeWith(phase: string): void;
  stop(): void;
}

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'] as const;
const SPINNER_FPS = 12;

function hexToLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length < 6) return 0;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function pickHighContrastColor(background: string, candidates: string[]): string {
  const bgLum = hexToLuminance(background);
  let bestColor = bgLum < 0.5 ? '#ffffff' : '#000000';
  let bestRatio = 0;

  for (const candidate of candidates) {
    if (!candidate || !candidate.startsWith('#') || candidate.length < 7) continue;
    const candLum = hexToLuminance(candidate);
    const lighter = Math.max(bgLum, candLum);
    const darker = Math.min(bgLum, candLum);
    const ratio = (lighter + 0.05) / (darker + 0.05);
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestColor = candidate;
    }
  }

  return bestColor;
}

export function createLoadingCanvas(
  doc: Document,
  width: number,
  height: number,
  background: string,
  textColor: string,
): LoadingCanvas {
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  let phase = '';
  let raf = 0;
  let stopped = false;

  const fontSize = Math.max(12, height * 0.015);
  const padX = width * 0.025;
  const padY = height * 0.025;

  function draw(t: number): void {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    if (phase) {
      const isFinal = phase === 'Final rendering';
      const spinnerIndex = Math.floor(t / (1000 / SPINNER_FPS)) % SPINNER_FRAMES.length;
      const spinner = isFinal ? '⠿' : (SPINNER_FRAMES[spinnerIndex] ?? SPINNER_FRAMES[0]);
      const text = `${spinner} ${phase}`;

      ctx.font = `${fontSize}px "Courier New", Courier, monospace`;
      ctx.fillStyle = textColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(text, padX, height - padY);
    }
  }

  function animate(t: number): void {
    if (stopped) return;
    raf = requestAnimationFrame(animate);
    try {
      draw(t);
    } catch {
      /* keep the loop alive even if draw fails */
    }
  }

  if (ctx) {
    raf = requestAnimationFrame(animate);
  }

  return {
    canvas,
    setPhase(newPhase: string): void {
      phase = newPhase;
    },
    finalizeWith(newPhase: string): void {
      stopped = true;
      cancelAnimationFrame(raf);
      phase = newPhase;
      draw(performance.now());
    },
    stop(): void {
      stopped = true;
      cancelAnimationFrame(raf);
    },
  };
}
