export function generateFilename(prefix: string): string {
  return `plotter-${prefix}-${Date.now()}`;
}

export function canvasToPng(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

export function downloadPng(canvas: HTMLCanvasElement, filename?: string): void {
  const name = filename ?? generateFilename('export');
  const dataUrl = canvasToPng(canvas);
  const link = document.createElement('a');
  link.download = `${name}.png`;
  link.href = dataUrl;
  link.click();
}
