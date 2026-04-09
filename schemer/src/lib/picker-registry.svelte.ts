/**
 * Simple registry to ensure only one ColorInput popover is open at a time.
 * Components register their picker's close function; when one opens, all others close.
 */

export interface PickerHandle {
  open(): void;
  close(): void;
}

let activePicker: (() => void) | null = $state(null);

export function registerPicker(closeFunc: () => void): PickerHandle {
  return {
    open() {
      if (activePicker && activePicker !== closeFunc) {
        activePicker();
      }
      activePicker = closeFunc;
    },
    close() {
      if (activePicker === closeFunc) {
        activePicker = null;
      }
    },
  };
}
