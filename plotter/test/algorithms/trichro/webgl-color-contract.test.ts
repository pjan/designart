import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';
import { buildRenderData } from '../../../src/lib/algorithms/trichro/render-data.ts';
import { TrichroWebGLRenderer } from '../../../src/lib/algorithms/trichro/webgl/trichro-webgl-renderer.ts';
import { generateScene } from '../../../src/lib/algorithms/trichro/scene.ts';
import { FRAGMENT_SHADER_SOURCE } from '../../../src/lib/algorithms/trichro/shaders.ts';
import { hexToHsl01 } from '../../../src/lib/color/index.ts';

const WEBGL_CONTRACT_TEST_TIMEOUT_MS = 20_000;
const RUN_SLOW_TRICHRO = process.env.RUN_SLOW_TRICHRO === '1';

function createFakeWebGL2Context() {
  const uniform = {} as WebGLUniformLocation;
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    TRIANGLE_STRIP: 0x0005,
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
    uniform2fv: vi.fn(),
    uniform2iv: vi.fn(),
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
    drawArrays: vi.fn(),
  };

  return gl as unknown as WebGL2RenderingContext & {
    uniform3f: ReturnType<typeof vi.fn>;
    clearColor: ReturnType<typeof vi.fn>;
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('trichro shader color safeguards', () => {
  it('uses normalized HSL units at the shader boundary', () => {
    expect(hexToHsl01('#ff0000')[0]).toBeCloseTo(0, 4);
    expect(hexToHsl01('#00ff00')[0]).toBeCloseTo(1 / 3, 4);
    expect(hexToHsl01('#0000ff')[0]).toBeCloseTo(2 / 3, 4);
  });

  it('desaturates low-lightness HSL shadows before RGB conversion', () => {
    expect(FRAGMENT_SHADER_SOURCE).toContain('vec3 constrainShadowHsl(vec3 hsl)');
    expect(FRAGMENT_SHADER_SOURCE).toContain('hsl.y *= smoothstep(0.02, 0.22, hsl.z);');
    expect(FRAGMENT_SHADER_SOURCE).toContain('color = constrainShadowHsl(vec3(');
    expect(FRAGMENT_SHADER_SOURCE).toContain('hsl2rgb(constrainShadowHsl(noisyBackground))');
    expect(FRAGMENT_SHADER_SOURCE).toContain('hsl2rgb(constrainShadowHsl(colorHsl))');
  });

});

describe.skipIf(!RUN_SLOW_TRICHRO)('trichro webgl color contract', () => {
  it('buildRenderData keeps a separate rgb clear color and hsl shader colors', () => {
    const params = createTrichroParams();
    params.structure.seed = 424242;

    const renderData = buildRenderData(generateScene(params), params);

    expect(renderData.backgroundColor).toHaveLength(4);
    expect(renderData.backgroundColor[3]).toBe(1);
    expect(renderData.backgroundHsl).toHaveLength(3);
    expect(renderData.highlightColor).toHaveLength(3);
    expect(renderData.lineColor).toHaveLength(3);
  }, WEBGL_CONTRACT_TEST_TIMEOUT_MS);

  it('uploads scene colors as vec3 uniforms and clears using the rgba background color', () => {
    const gl = createFakeWebGL2Context();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((contextId) =>
      contextId === 'webgl2' ? gl : null,
    );

    const params = createTrichroParams();
    params.structure.seed = 424242;
    const renderData = buildRenderData(generateScene(params), params);
    const canvas = document.createElement('canvas');
    const renderer = new TrichroWebGLRenderer(canvas);

    renderer.render(renderData, params);

    expect(gl.uniform3f).toHaveBeenCalledWith(
      expect.anything(),
      renderData.backgroundHsl[0],
      renderData.backgroundHsl[1],
      renderData.backgroundHsl[2],
    );
    expect(gl.uniform3f).toHaveBeenCalledWith(
      expect.anything(),
      renderData.highlightColor[0],
      renderData.highlightColor[1],
      renderData.highlightColor[2],
    );
    expect(gl.uniform3f).toHaveBeenCalledWith(
      expect.anything(),
      renderData.lineColor[0],
      renderData.lineColor[1],
      renderData.lineColor[2],
    );
    expect(gl.clearColor).toHaveBeenCalledWith(
      renderData.backgroundColor[0],
      renderData.backgroundColor[1],
      renderData.backgroundColor[2],
      renderData.backgroundColor[3],
    );
  }, WEBGL_CONTRACT_TEST_TIMEOUT_MS);

  it('removes dead stroke and single-palette shader uniforms', () => {
    expect(FRAGMENT_SHADER_SOURCE).toContain('uniform vec3 u_backgroundColor;');
    expect(FRAGMENT_SHADER_SOURCE).toContain('uniform vec3 u_highlightColor;');
    expect(FRAGMENT_SHADER_SOURCE).toContain('uniform vec3 u_lineColor;');
    expect(FRAGMENT_SHADER_SOURCE).not.toContain('u_strokeColor');
    expect(FRAGMENT_SHADER_SOURCE).not.toContain('u_singlePaletteMode');
  }, WEBGL_CONTRACT_TEST_TIMEOUT_MS);
});
