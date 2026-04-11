/**
 * Coordinates multiple ColorInput pickers so only one is open at a time.
 *
 * Usage:
 *   const coordinator = createPickerCoordinator();
 *
 *   // For each picker:
 *   const handle = coordinator.register(() => picker.close());
 *
 *   // When opening:
 *   handle.open();        // closes any other active picker
 *   picker.open(anchor);  // opens this picker
 *
 *   // When the picker self-closes:
 *   handle.close();       // clears it as the active picker
 *
 * Each application that uses multiple ColorInput pickers should create one
 * coordinator and share it across all picker registrations.
 */

export interface PickerHandle {
  /** Call before opening the picker — closes any other currently active picker. */
  open(): void;
  /** Call when the picker closes — clears it as the active picker. */
  close(): void;
}

export function createPickerCoordinator(): { register(closeFn: () => void): PickerHandle } {
  let activeClose: (() => void) | null = null;

  return {
    register(closeFn: () => void): PickerHandle {
      return {
        open() {
          if (activeClose && activeClose !== closeFn) {
            activeClose();
          }
          activeClose = closeFn;
        },
        close() {
          if (activeClose === closeFn) {
            activeClose = null;
          }
        },
      };
    },
  };
}
