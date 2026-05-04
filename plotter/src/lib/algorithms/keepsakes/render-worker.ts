import type { SerializedParams, KeepsakesParams } from './params.ts';
import { generateScene } from './scene.ts';
import type { KeepsakesScene } from './scene.ts';

const CELL_STRIDE = 9;  // x, y, z, sizeX, sizeY, sizeZ, colorIndex, strokeBlend, strokeWeight
const MARK_STRIDE = 5;  // x, y, z, size, colorIndex

type WorkerRequest = { params: SerializedParams };

type SceneMetadata = Omit<KeepsakesScene, 'cells' | 'residue'> & {
  cellCount: number;
  markCount: number;
};

export type KeepsakesWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; metadata: SceneMetadata; cellsBuffer: Float32Array; marksBuffer: Float32Array }
  | { type: 'error'; error: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const params = event.data.params as Readonly<KeepsakesParams>;

    // Accumulate marks directly in a Float32Array (ArrayBuffer-backed, outside the V8
    // managed heap) — unlike a number[], this does NOT trigger GC on the main thread.
    let marksCapacity = 1_000_000 * MARK_STRIDE;
    let marksBuffer = new Float32Array(marksCapacity);
    let markWritePos = 0;

    const scene = generateScene(
      params,
      (phase) => { self.postMessage({ type: 'progress', phase } satisfies KeepsakesWorkerResponse); },
      (x, y, z, size, colorIndex) => {
        if (markWritePos + MARK_STRIDE > marksCapacity) {
          marksCapacity *= 2;
          const grown = new Float32Array(marksCapacity);
          grown.set(marksBuffer.subarray(0, markWritePos));
          marksBuffer = grown;
        }
        marksBuffer[markWritePos]     = x;
        marksBuffer[markWritePos + 1] = y;
        marksBuffer[markWritePos + 2] = z;
        marksBuffer[markWritePos + 3] = size;
        marksBuffer[markWritePos + 4] = colorIndex;
        markWritePos += MARK_STRIDE;
      },
    );

    // Pack cells into a Float32Array for zero-copy transfer
    const cellsBuffer = new Float32Array(scene.cells.length * CELL_STRIDE);
    for (let i = 0; i < scene.cells.length; i++) {
      const cell = scene.cells[i];
      if (!cell) continue;
      const base = i * CELL_STRIDE;
      cellsBuffer[base]     = cell.x;
      cellsBuffer[base + 1] = cell.y;
      cellsBuffer[base + 2] = cell.z;
      cellsBuffer[base + 3] = cell.sizeX;
      cellsBuffer[base + 4] = cell.sizeY;
      cellsBuffer[base + 5] = cell.sizeZ;
      cellsBuffer[base + 6] = cell.colorIndex;
      cellsBuffer[base + 7] = cell.strokeBlend;
      cellsBuffer[base + 8] = cell.strokeWeight;
    }

    const markCount = markWritePos / MARK_STRIDE;
    const metadata: SceneMetadata = {
      width: scene.width,
      height: scene.height,
      border: scene.border,
      cellScale: scene.cellScale,
      palette: scene.palette,
      rotation: scene.rotation,
      cellCount: scene.cells.length,
      markCount,
    };

    // Transfer ArrayBuffers zero-copy. marksBuffer may be larger than needed
    // (last doubling); the receiver reads only the first markCount entries.
    self.postMessage(
      { type: 'result', metadata, cellsBuffer, marksBuffer } satisfies KeepsakesWorkerResponse,
      { transfer: [cellsBuffer.buffer, marksBuffer.buffer] },
    );
  } catch (error) {
    self.postMessage({
      type: 'error',
      error: error instanceof Error ? error.message : 'Unknown keepsakes render failure',
    } satisfies KeepsakesWorkerResponse);
  }
};
