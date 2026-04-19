import type { TrichroParams } from '../params.ts';
import type { TrichroRenderData, TrichroRenderLayer } from '../render-data.ts';
import { QUAD_VERTEX_COUNT } from '../render-limits.ts';
import { createProgram } from './program.ts';

export class TrichroWebGLRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly #program: WebGLProgram;
  readonly #buffer: WebGLBuffer;
  readonly #positionLocation: number;
  readonly #resolutionUniform: WebGLUniformLocation;
  readonly #backgroundUniform: WebGLUniformLocation;
  readonly #highlightUniform: WebGLUniformLocation;
  readonly #lineColorUniform: WebGLUniformLocation;
  readonly #strokeColorUniform: WebGLUniformLocation | null;
  readonly #numPolygonsUniform: WebGLUniformLocation;
  readonly #polyVerticesUniform: WebGLUniformLocation;
  readonly #polyIndexDataUniform: WebGLUniformLocation;
  readonly #polyColorsUniform: WebGLUniformLocation;
  readonly #polyAltColorsUniform: WebGLUniformLocation;
  readonly #isBackgroundUniform: WebGLUniformLocation;
  readonly #drawOutlinesUniform: WebGLUniformLocation;
  readonly #strokeBorderUniform: WebGLUniformLocation;
  readonly #drawGridUniform: WebGLUniformLocation;
  readonly #seedUniform: WebGLUniformLocation;
  readonly #shadingUniform: WebGLUniformLocation;
  readonly #lineContrastUniform: WebGLUniformLocation;
  readonly #lineThicknessUniform: WebGLUniformLocation;
  readonly #gridWidthUniform: WebGLUniformLocation;
  readonly #gridMarginXUniform: WebGLUniformLocation;
  readonly #gridMarginYUniform: WebGLUniformLocation;
  readonly #gridLineWeightUniform: WebGLUniformLocation;
  readonly #gridDivisionsUniform: WebGLUniformLocation;
  readonly #gridBleedThroughUniform: WebGLUniformLocation;
  readonly #enableWarpUniform: WebGLUniformLocation;
  readonly #uvWarpScaleUniform: WebGLUniformLocation;
  readonly #uvWarpStrengthUniform: WebGLUniformLocation;
  readonly #enableSpiralUniform: WebGLUniformLocation;
  readonly #spiralScaleUniform: WebGLUniformLocation;
  readonly #spiralStrengthUniform: WebGLUniformLocation;
  readonly #enablePaletteSwapUniform: WebGLUniformLocation;
  readonly #paletteSwapScaleUniform: WebGLUniformLocation;
  readonly #paletteSwapNoiseUniform: WebGLUniformLocation;
  readonly #paletteSwapArmUniform: WebGLUniformLocation;
  readonly #waveNoiseMapUniform: WebGLUniformLocation;
  readonly #waveWarpXUniform: WebGLUniformLocation;
  readonly #waveWarpYUniform: WebGLUniformLocation;
  readonly #waveOffAxisYUniform: WebGLUniformLocation;
  readonly #waveOffAxisXUniform: WebGLUniformLocation;
  readonly #waveWarpXMultUniform: WebGLUniformLocation;
  readonly #waveWarpYMultUniform: WebGLUniformLocation;
  readonly #waveWarpDivisorUniform: WebGLUniformLocation;
  readonly #singlePaletteUniform: WebGLUniformLocation | null;
  readonly #desaturateUniform: WebGLUniformLocation;
  readonly #randomValuesUniform: WebGLUniformLocation;
  readonly #uvSpiralMapUniform: WebGLUniformLocation;
  readonly #polyDetailDataUniform: WebGLUniformLocation;
  readonly #marginUniform: WebGLUniformLocation;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
      // premultipliedAlpha: false,
    });
    if (gl && 'drawingBufferColorSpace' in gl) {
      (gl as WebGL2RenderingContext & { drawingBufferColorSpace: string }).drawingBufferColorSpace =
        'display-p3';
    }
    if (!gl) {
      throw new Error('Trichro requires WebGL2');
    }

    this.gl = gl;
    this.#program = createProgram(gl);
    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(this.#program);
      throw new Error('Failed to create Trichro vertex buffer');
    }
    this.#buffer = buffer;

    this.#positionLocation = gl.getAttribLocation(this.#program, 'a_position');
    this.#resolutionUniform = this.#requireUniform('u_resolution');
    this.#backgroundUniform = this.#requireUniform('u_backgroundColor');
    this.#highlightUniform = this.#requireUniform('u_highlightColor');
    this.#lineColorUniform = this.#requireUniform('u_lineColor');
    this.#strokeColorUniform = this.#getOptionalUniform('u_strokeColor');
    this.#numPolygonsUniform = this.#requireUniform('u_numPolygons');
    this.#polyVerticesUniform = this.#requireUniform('u_polyVertices[0]');
    this.#polyIndexDataUniform = this.#requireUniform('u_polyIndexData[0]');
    this.#polyColorsUniform = this.#requireUniform('u_polyColors[0]');
    this.#polyAltColorsUniform = this.#requireUniform('u_polyAltColors[0]');
    this.#isBackgroundUniform = this.#requireUniform('u_isBackground');
    this.#drawOutlinesUniform = this.#requireUniform('u_drawOutlines');
    this.#strokeBorderUniform = this.#requireUniform('u_strokeBorder');
    this.#drawGridUniform = this.#requireUniform('u_drawGrid');
    this.#seedUniform = this.#requireUniform('u_seed');
    this.#shadingUniform = this.#requireUniform('u_shadingStrength');
    this.#lineContrastUniform = this.#requireUniform('u_lineContrast');
    this.#lineThicknessUniform = this.#requireUniform('u_lineThickness');
    this.#gridWidthUniform = this.#requireUniform('u_gridWidth');
    this.#gridMarginXUniform = this.#requireUniform('u_gridMarginX');
    this.#gridMarginYUniform = this.#requireUniform('u_gridMarginY');
    this.#gridLineWeightUniform = this.#requireUniform('u_gridLineWeight');
    this.#gridDivisionsUniform = this.#requireUniform('u_gridDivisions');
    this.#gridBleedThroughUniform = this.#requireUniform('u_gridBleedThrough');
    this.#enableWarpUniform = this.#requireUniform('u_enableWarpLayer');
    this.#uvWarpScaleUniform = this.#requireUniform('u_uvWarpScale');
    this.#uvWarpStrengthUniform = this.#requireUniform('u_uvWarpStrength');
    this.#enableSpiralUniform = this.#requireUniform('u_enableUvSpiralize');
    this.#spiralScaleUniform = this.#requireUniform('u_uvSpiralizeScale');
    this.#spiralStrengthUniform = this.#requireUniform('u_uvSpiralizeStrength');
    this.#enablePaletteSwapUniform = this.#requireUniform('u_enablePaletteSwapWarp');
    this.#paletteSwapScaleUniform = this.#requireUniform('u_paletteSwapWarpScale');
    this.#paletteSwapNoiseUniform = this.#requireUniform('u_paletteSwapNoiseOffset');
    this.#paletteSwapArmUniform = this.#requireUniform('u_paletteSwapArmWidth');
    this.#waveNoiseMapUniform = this.#requireUniform('u_waveNoiseMapEnabled');
    this.#waveWarpXUniform = this.#requireUniform('u_waveWarpX');
    this.#waveWarpYUniform = this.#requireUniform('u_waveWarpY');
    this.#waveOffAxisYUniform = this.#requireUniform('u_waveOffAxisY');
    this.#waveOffAxisXUniform = this.#requireUniform('u_waveOffAxisX');
    this.#waveWarpXMultUniform = this.#requireUniform('u_waveWarpXMult');
    this.#waveWarpYMultUniform = this.#requireUniform('u_waveWarpYMult');
    this.#waveWarpDivisorUniform = this.#requireUniform('u_waveWarpDivisor');
    this.#singlePaletteUniform = this.#getOptionalUniform('u_singlePaletteMode');
    this.#desaturateUniform = this.#requireUniform('u_desaturate');
    this.#randomValuesUniform = this.#requireUniform('u_randomValues[0]');
    this.#uvSpiralMapUniform = this.#requireUniform('u_uvSpiralMap[0]');
    this.#polyDetailDataUniform = this.#requireUniform('u_polyDetailData[0]');
    this.#marginUniform = this.#requireUniform('u_margin');

    if (this.#positionLocation < 0) {
      gl.deleteBuffer(this.#buffer);
      gl.deleteProgram(this.#program);
      throw new Error('Failed to locate Trichro shader attributes');
    }

    gl.useProgram(this.#program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  #requireUniform(name: string): WebGLUniformLocation {
    const uniform = this.gl.getUniformLocation(this.#program, name);
    if (uniform === null) {
      throw new Error(`Failed to locate Trichro uniform: ${name}`);
    }
    return uniform;
  }

  #getOptionalUniform(name: string): WebGLUniformLocation | null {
    return this.gl.getUniformLocation(this.#program, name);
  }

  #applySharedUniforms(data: TrichroRenderData, params: Readonly<TrichroParams>): void {
    const gl = this.gl;
    gl.uniform2f(this.#resolutionUniform, this.canvas.width, this.canvas.height);
    gl.uniform4f(
      this.#backgroundUniform,
      data.backgroundColor[0],
      data.backgroundColor[1],
      data.backgroundColor[2],
      data.backgroundColor[3],
    );
    gl.uniform4f(
      this.#highlightUniform,
      data.highlightColor[0],
      data.highlightColor[1],
      data.highlightColor[2],
      data.highlightColor[3],
    );
    gl.uniform4f(
      this.#lineColorUniform,
      data.lineColor[0],
      data.lineColor[1],
      data.lineColor[2],
      data.lineColor[3],
    );
    if (this.#strokeColorUniform) {
      gl.uniform4f(
        this.#strokeColorUniform,
        data.strokeColor[0],
        data.strokeColor[1],
        data.strokeColor[2],
        data.strokeColor[3],
      );
    }
    gl.uniform1i(this.#drawOutlinesUniform, 0); // overridden per-layer in #drawLayer
    gl.uniform1i(this.#strokeBorderUniform, params.line.strokeBorder ? 1 : 0);
    gl.uniform1i(this.#drawGridUniform, params.overlay.drawGrid ? 1 : 0);
    gl.uniform1f(
      this.#seedUniform,
      params.structure.seed + params.palette.seed * 0.17 + params.line.seed * 0.031,
    );
    gl.uniform1f(this.#shadingUniform, params.line.shadingStrength);
    gl.uniform1f(this.#lineContrastUniform, params.line.lineContrast);
    gl.uniform1f(this.#lineThicknessUniform, params.line.lineThickness);
    gl.uniform1f(this.#gridWidthUniform, data.gridWidth);
    gl.uniform1f(this.#gridMarginXUniform, data.gridMarginX);
    gl.uniform1f(this.#gridMarginYUniform, data.gridMarginY);
    gl.uniform1f(this.#gridLineWeightUniform, params.overlay.gridLineWeight);
    gl.uniform1f(this.#gridDivisionsUniform, params.overlay.drawGridDivisions);
    gl.uniform1f(this.#gridBleedThroughUniform, 0.0); // overridden per-layer in #drawLayer
    gl.uniform1i(this.#enableWarpUniform, params.displacement.enableWarpLayer ? 1 : 0);
    gl.uniform1f(this.#uvWarpScaleUniform, params.displacement.uvWarpScale);
    gl.uniform1f(this.#uvWarpStrengthUniform, params.displacement.uvWarpStrength);
    gl.uniform1i(this.#enableSpiralUniform, params.displacement.enableUvSpiralize ? 1 : 0);
    gl.uniform1f(this.#spiralScaleUniform, params.displacement.uvSpiralizeScale);
    gl.uniform1f(this.#spiralStrengthUniform, params.displacement.uvSpiralizeStrength);
    gl.uniform1i(this.#enablePaletteSwapUniform, params.overlay.enablePaletteSwapWarp ? 1 : 0);
    gl.uniform1f(this.#paletteSwapScaleUniform, params.overlay.paletteSwapWarpScale);
    gl.uniform1f(this.#paletteSwapNoiseUniform, params.overlay.paletteSwapNoiseOffset);
    gl.uniform1f(this.#paletteSwapArmUniform, params.overlay.paletteSwapArmWidth);
    gl.uniform1i(this.#waveNoiseMapUniform, params.displacement.enableWaveNoiseMap ? 1 : 0);
    gl.uniform1i(this.#waveWarpXUniform, params.displacement.enableWaveWarpX ? 1 : 0);
    gl.uniform1i(this.#waveWarpYUniform, params.displacement.enableWaveWarpY ? 1 : 0);
    gl.uniform1i(this.#waveOffAxisYUniform, params.displacement.enableWaveOffAxisY ? 1 : 0);
    gl.uniform1i(this.#waveOffAxisXUniform, params.displacement.enableWaveOffAxisX ? 1 : 0);
    gl.uniform1f(this.#waveWarpXMultUniform, params.displacement.waveWarpXMultiplier);
    gl.uniform1f(this.#waveWarpYMultUniform, params.displacement.waveWarpYMultiplier);
    gl.uniform1f(this.#waveWarpDivisorUniform, params.displacement.waveWarpDivisor);
    if (this.#singlePaletteUniform) {
      gl.uniform1i(this.#singlePaletteUniform, params.palette.singlePaletteMode ? 1 : 0);
    }
    gl.uniform1i(this.#desaturateUniform, params.palette.paletteMode === 'bw' ? 1 : 0);
    gl.uniform1fv(this.#randomValuesUniform, data.randomValues);
    gl.uniform1fv(this.#uvSpiralMapUniform, data.uvSpiralMap);
    gl.uniform1f(this.#marginUniform, data.frameMargin);
  }

  #drawLayer(
    layer: TrichroRenderLayer,
    params: Readonly<TrichroParams>,
    data: TrichroRenderData,
  ): void {
    const gl = this.gl;
    gl.useProgram(this.#program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffer);
    gl.bufferData(gl.ARRAY_BUFFER, layer.quadVertices, gl.STATIC_DRAW);
    this.#applySharedUniforms(data, params);
    gl.uniform1i(this.#numPolygonsUniform, layer.polygonCount);
    gl.uniform2fv(this.#polyVerticesUniform, layer.polygonVertices);
    gl.uniform2iv(this.#polyIndexDataUniform, layer.polygonIndexData);
    gl.uniform3fv(this.#polyColorsUniform, layer.polygonColors);
    gl.uniform3fv(this.#polyAltColorsUniform, layer.polygonAltColors);
    gl.uniform1i(this.#isBackgroundUniform, layer.isBackground ? 1 : 0);
    gl.uniform1i(
      this.#drawOutlinesUniform,
      layer.drawOutlines && params.line.lineThickness > 0 ? 1 : 0,
    );
    gl.uniform1f(this.#gridBleedThroughUniform, layer.gridBleedThrough ? 1.0 : 0.0);
    gl.uniform1iv(this.#polyDetailDataUniform, layer.polygonDetailData);

    gl.enableVertexAttribArray(this.#positionLocation);
    gl.vertexAttribPointer(this.#positionLocation, 2, gl.FLOAT, false, 8, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT);
  }

  render(data: TrichroRenderData, params: Readonly<TrichroParams>): void {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(
      data.backgroundColor[0],
      data.backgroundColor[1],
      data.backgroundColor[2],
      data.backgroundColor[3],
    );
    gl.clear(gl.COLOR_BUFFER_BIT);

    for (const layer of data.layers) {
      this.#drawLayer(layer, params, data);
    }
  }

  destroy(): void {
    this.gl.deleteBuffer(this.#buffer);
    this.gl.deleteProgram(this.#program);
  }
}
