import type { FillPatternConfig, FillResult, FillRuntime } from './types.ts';
import { generateContourFill } from './contour.ts';
import { generateFlowHatchFill } from './flow-hatch.ts';
import { generateCrossHatchFill, generateHatchFill, generateStripeFill } from './hatch.ts';
import { emptyFillResult } from './result.ts';
import { generateStippleFill } from './stipple.ts';
import { generateTileFill } from './tile.ts';

export function generateFill(pattern: FillPatternConfig, runtime?: FillRuntime): FillResult {
  switch (pattern.kind) {
    case 'hatch':
      return generateHatchFill(pattern.options as Parameters<typeof generateHatchFill>[0], runtime);
    case 'crossHatch':
      return generateCrossHatchFill(pattern.options as Parameters<typeof generateCrossHatchFill>[0], runtime);
    case 'stipple':
      return generateStippleFill(pattern.options as Parameters<typeof generateStippleFill>[0], runtime);
    case 'stripe':
      return generateStripeFill(pattern.options as Parameters<typeof generateStripeFill>[0], runtime);
    case 'tile':
      return generateTileFill(pattern.options as Parameters<typeof generateTileFill>[0], runtime);
    case 'contour':
      return generateContourFill(pattern.options as Parameters<typeof generateContourFill>[0]);
    case 'flowHatch':
      return generateFlowHatchFill(pattern.options as Parameters<typeof generateFlowHatchFill>[0], runtime);
    case 'materialMarks':
      return emptyFillResult();
  }
}
