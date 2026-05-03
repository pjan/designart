import type { PackedCircle } from '$lib/packing';
import type { ModuleLabParams } from '../params.ts';
import { buildPackingScene, type PackingSceneData } from './packing-scene.ts';

export interface PackingAnimationFrame {
  readonly scene: PackingSceneData;
  readonly visibleCircles: readonly PackedCircle[];
  readonly activeCircle?: PackedCircle;
  readonly activeRadiusScale: number;
  readonly progress: number;
  readonly total: number;
  readonly complete: boolean;
  readonly label: string;
}

export interface PackingAnimator {
  step(items: number): void;
  frame(): PackingAnimationFrame;
  reset(): void;
  destroy(): void;
}

interface OrderedCircle {
  readonly circle: PackedCircle;
  readonly originalIndex: number;
}

export function createPackingAnimator(params: Readonly<ModuleLabParams>): PackingAnimator {
  const scene = buildPackingScene(params);
  const fixedCircles = scene.circles.filter((circle) => circle.fixed);
  const generatedCircles = sortGeneratedCircles(scene.circles, params);
  let progress = 0;
  let destroyed = false;

  const total = generatedCircles.length;

  const clampProgress = (value: number): number => Math.min(total, Math.max(0, value));

  return {
    step(items: number) {
      if (destroyed || total <= 0) return;
      progress += Math.max(0, items);
      if (progress >= total) {
        if (params.packing.animation.loop) {
          progress %= total;
        } else {
          progress = total;
        }
      }
      progress = clampProgress(progress);
    },
    frame() {
      const wholeItems = Math.floor(progress);
      const activeFraction = progress - wholeItems;
      const activeCircle =
        params.packing.animation.growRadius && activeFraction > 0
          ? generatedCircles[wholeItems]
          : undefined;
      const fullyVisible = generatedCircles.slice(0, wholeItems);
      const visibleCircles = activeCircle
        ? [...fixedCircles, ...fullyVisible, activeCircle]
        : [...fixedCircles, ...fullyVisible];
      const accepted = Math.min(total, wholeItems + (activeCircle ? 1 : 0));
      const complete = total === 0 || progress >= total;
      return {
        scene,
        visibleCircles,
        activeCircle,
        activeRadiusScale: activeCircle ? Math.max(0.04, activeFraction) : 1,
        progress: accepted,
        total,
        complete,
        label: `${complete ? 'Complete' : activeCircle ? 'Growing' : 'Accepted'} ${accepted} / ${total}`,
      };
    },
    reset() {
      progress = 0;
    },
    destroy() {
      destroyed = true;
    },
  };
}

function sortGeneratedCircles(
  circles: readonly PackedCircle[],
  params: Readonly<ModuleLabParams>,
): PackedCircle[] {
  const generated: OrderedCircle[] = circles
    .map((circle, originalIndex) => ({ circle, originalIndex }))
    .filter(({ circle }) => !circle.fixed);

  generated.sort((a, b) => {
    if (params.packing.animation.order === 'radiusDesc') {
      return (
        b.circle.radius - a.circle.radius ||
        a.circle.attempt - b.circle.attempt ||
        a.originalIndex - b.originalIndex
      );
    }
    if (params.packing.animation.order === 'clearanceDesc') {
      return (
        b.circle.clearance - a.circle.clearance ||
        a.circle.attempt - b.circle.attempt ||
        a.originalIndex - b.originalIndex
      );
    }
    return a.circle.attempt - b.circle.attempt || a.originalIndex - b.originalIndex;
  });

  return generated.map(({ circle }) => circle);
}
