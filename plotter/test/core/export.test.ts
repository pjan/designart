import { afterEach, describe, it, expect, vi } from 'vitest';
import { generateFilename, canvasToPng, downloadPng } from '../../src/lib/core/export.ts';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('generateFilename', () => {
  it('returns a stable plotter filename for the current timestamp and prefix', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-26T08:00:00.000Z'));

    const name = generateFilename('fidenza');

    expect(name).toBe(`plotter-fidenza-${Date.now()}`);
  });
});

describe('canvasToPng', () => {
  it('exports the canvas as a PNG data URL', () => {
    const canvas = document.createElement('canvas');
    const spy = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');

    expect(canvasToPng(canvas)).toBe('data:image/png;base64,abc');
    expect(spy).toHaveBeenCalledWith('image/png');
  });
});

describe('downloadPng', () => {
  it('creates a download link with the provided filename and PNG data URL', () => {
    const canvas = document.createElement('canvas');
    const toDataUrl = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    let capturedDownload = '';
    let capturedHref = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      capturedDownload = this.download;
      capturedHref = this.href;
    });

    downloadPng(canvas, 'my-artwork');

    expect(toDataUrl).toHaveBeenCalledWith('image/png');
    expect(capturedDownload).toBe('my-artwork.png');
    expect(capturedHref).toBe('data:image/png;base64,abc');
  });

  it('uses a generated filename when none is provided', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-26T08:00:00.000Z'));
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    let capturedDownload = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      capturedDownload = this.download;
    });
    downloadPng(canvas);
    expect(capturedDownload).toBe(`plotter-export-${Date.now()}.png`);
  });
});
