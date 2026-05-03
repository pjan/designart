import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSketch, resolveExportBackground } from '../../../src/lib/algorithms/trichro/engine.ts';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';
import { generateScene } from '../../../src/lib/algorithms/trichro/scene.ts';
import { buildRenderData } from '../../../src/lib/algorithms/trichro/render-data.ts';

const ENGINE_TEST_TIMEOUT_MS = 15_000;
const RUN_SLOW_TRICHRO = process.env.RUN_SLOW_TRICHRO === '1';

function createFakeWebGL2Context(): WebGL2RenderingContext {
  const uniform = {} as WebGLUniformLocation;
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    TRIANGLES: 0x0004,
    TRIANGLE_STRIP: 0x0005,
    LINES: 0x0001,
    COLOR_BUFFER_BIT: 0x4000,
    BLEND: 0x0be2,
    SRC_ALPHA: 0x0302,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    createShader: vi.fn(() => ({} as WebGLShader)),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    getShaderInfoLog: vi.fn(() => null),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({} as WebGLProgram)),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    getProgramInfoLog: vi.fn(() => null),
    deleteProgram: vi.fn(),
    createBuffer: vi.fn(() => ({} as WebGLBuffer)),
    deleteBuffer: vi.fn(),
    getAttribLocation: vi.fn((_: WebGLProgram, name: string) => ({
      a_position: 0,
    })[name] ?? 0),
    getUniformLocation: vi.fn(() => uniform),
    uniform2f: vi.fn(),
    uniform3f: vi.fn(),
    uniform4f: vi.fn(),
    uniform2fv: vi.fn(),
    uniform2iv: vi.fn(),
    uniform4fv: vi.fn(),
    uniform3fv: vi.fn(),
    uniform1fv: vi.fn(),
    uniform1iv: vi.fn(),
    uniform1i: vi.fn(),
    uniform1f: vi.fn(),
    useProgram: vi.fn(),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(),
    enable: vi.fn(),
    blendFunc: vi.fn(),
    lineWidth: vi.fn(),
    drawArrays: vi.fn(),
    getContextAttributes: vi.fn(() => null),
    isContextLost: vi.fn(() => false),
  };

  return gl as unknown as WebGL2RenderingContext;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe.skipIf(!RUN_SLOW_TRICHRO)('trichro createSketch', () => {
  it('returns a sketch instance with destroy and exportPng when WebGL2 is available', () => {
    const gl = createFakeWebGL2Context();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId) =>
      contextId === 'webgl2' ? gl : null,
    );

    const container = document.createElement('div');
    const instance = createSketch(container, createTrichroParams());

    expect(typeof instance.destroy).toBe('function');
    expect(typeof instance.exportPng).toBe('function');
    expect(instance.exportPng?.()).toBeInstanceOf(HTMLCanvasElement);
    expect(container.querySelector('canvas')).not.toBeNull();
  }, ENGINE_TEST_TIMEOUT_MS);

  it('exports an intrinsic-size canvas flattened through a 2d context', () => {
    const gl = createFakeWebGL2Context();
    const drawImage = vi.fn();
    const fillRect = vi.fn();
    let fillStyle = '';

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId) => {
      if (contextId === 'webgl2') {
        return gl;
      }
      if (contextId === '2d') {
        return {
          get fillStyle() {
            return fillStyle;
          },
          set fillStyle(value: string | CanvasGradient | CanvasPattern) {
            fillStyle = typeof value === 'string' ? value : '';
          },
          fillRect,
          drawImage,
          imageSmoothingEnabled: false,
        } as unknown as CanvasRenderingContext2D;
      }
      return null;
    });

    const container = document.createElement('div');
    const instance = createSketch(container, createTrichroParams());
    const mountedCanvas = container.querySelector('canvas');

    expect(mountedCanvas).not.toBeNull();
    if (!mountedCanvas) {
      throw new Error('Expected mounted Trichro canvas');
    }

    vi.spyOn(mountedCanvas, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 602.5,
      bottom: 904,
      width: 602.5,
      height: 904,
      toJSON: () => ({}),
    });

    const exportCanvas = instance.exportPng?.();

    expect(exportCanvas).toBeInstanceOf(HTMLCanvasElement);
    expect(exportCanvas).not.toBe(mountedCanvas);
    expect(exportCanvas?.width).toBe(2000);
    expect(exportCanvas?.height).toBe(3000);
    expect(fillStyle).toBe('#e9e1cc');
    expect(fillRect).toHaveBeenCalledWith(0, 0, 2000, 3000);
    expect(drawImage).toHaveBeenCalledWith(mountedCanvas, 0, 0, 2000, 3000);
  }, ENGINE_TEST_TIMEOUT_MS);

  it('exports the resolved B&W background instead of the authored palette background', () => {
    const gl = createFakeWebGL2Context();
    const drawImage = vi.fn();
    const fillRect = vi.fn();
    let fillStyle = '';

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId) => {
      if (contextId === 'webgl2') {
        return gl;
      }
      if (contextId === '2d') {
        return {
          get fillStyle() {
            return fillStyle;
          },
          set fillStyle(value: string | CanvasGradient | CanvasPattern) {
            fillStyle = typeof value === 'string' ? value : '';
          },
          fillRect,
          drawImage,
          imageSmoothingEnabled: false,
        } as unknown as CanvasRenderingContext2D;
      }
      return null;
    });

    const params = createTrichroParams();
    params.palette.paletteMode = 'bw';
    const expectedBackground = resolveExportBackground(
      buildRenderData(generateScene(params), params),
    );

    const container = document.createElement('div');
    const instance = createSketch(container, params);

    instance.exportPng?.();

    expect(fillStyle).toBe(expectedBackground);
    expect(fillRect).toHaveBeenCalledWith(0, 0, 2000, 3000);
  }, ENGINE_TEST_TIMEOUT_MS);

  it('destroy removes the mounted canvas', () => {
    const gl = createFakeWebGL2Context();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId) =>
      contextId === 'webgl2' ? gl : null,
    );

    const container = document.createElement('div');
    const instance = createSketch(container, createTrichroParams());

    expect(container.querySelector('canvas')).not.toBeNull();
    instance.destroy();
    expect(container.querySelector('canvas')).toBeNull();
  }, ENGINE_TEST_TIMEOUT_MS);

  it('fails clearly when WebGL2 is unavailable', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);

    const container = document.createElement('div');

    expect(() => createSketch(container, createTrichroParams())).toThrowError('Trichro requires WebGL2');
  }, ENGINE_TEST_TIMEOUT_MS);
});
