import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateFilename, canvasToPng, downloadPng } from '../../src/lib/core/export.ts';

describe('generateFilename', () => {
  it('contains the given prefix', () => {
    const name = generateFilename('fidenza');
    expect(name).toContain('fidenza');
  });

  it('starts with "plotter-"', () => {
    const name = generateFilename('test');
    expect(name.startsWith('plotter-')).toBe(true);
  });

  it('produces unique values on successive calls', async () => {
    const a = generateFilename('test');
    await new Promise((r) => setTimeout(r, 2));
    const b = generateFilename('test');
    expect(a).not.toBe(b);
  });
});

describe('canvasToPng', () => {
  it('returns a string', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    const result = canvasToPng(canvas);
    expect(typeof result).toBe('string');
  });

  it('returns a string starting with "data:"', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    const result = canvasToPng(canvas);
    expect(result.startsWith('data:')).toBe(true);
  });

  it('calls canvas.toDataURL with image/png', () => {
    const canvas = document.createElement('canvas');
    const spy = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    canvasToPng(canvas);
    expect(spy).toHaveBeenCalledWith('image/png');
  });
});

describe('downloadPng', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('calls canvas.toDataURL', () => {
    const canvas = document.createElement('canvas');
    const spy = vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    // Mock link click to prevent jsdom errors
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    downloadPng(canvas, 'test-file');
    expect(spy).toHaveBeenCalled();
  });

  it('uses the provided filename with .png extension', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    let capturedDownload = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      capturedDownload = this.download;
    });
    downloadPng(canvas, 'my-artwork');
    expect(capturedDownload).toBe('my-artwork.png');
  });

  it('uses a generated filename when none is provided', () => {
    const canvas = document.createElement('canvas');
    vi.spyOn(canvas, 'toDataURL').mockReturnValue('data:image/png;base64,abc');
    let capturedDownload = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      capturedDownload = this.download;
    });
    downloadPng(canvas);
    expect(capturedDownload).toMatch(/^plotter-.*\.png$/);
  });
});
