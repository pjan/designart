import { describe, it, expect, vi } from 'vitest';
import { createPickerCoordinator } from '../../src/lib/components/primitives/picker-coordinator.js';

describe('createPickerCoordinator', () => {
  it('returns an object with a register method', () => {
    const coordinator = createPickerCoordinator();
    expect(typeof coordinator.register).toBe('function');
  });

  it('register returns a handle with open and close methods', () => {
    const coordinator = createPickerCoordinator();
    const handle = coordinator.register(vi.fn());
    expect(typeof handle.open).toBe('function');
    expect(typeof handle.close).toBe('function');
  });

  it('opening one picker closes another that is currently active', () => {
    const coordinator = createPickerCoordinator();
    const closeA = vi.fn();
    const closeB = vi.fn();
    const handleA = coordinator.register(closeA);
    const handleB = coordinator.register(closeB);

    handleA.open();
    expect(closeA).not.toHaveBeenCalled();
    expect(closeB).not.toHaveBeenCalled();

    handleB.open();
    expect(closeA).toHaveBeenCalledOnce();
    expect(closeB).not.toHaveBeenCalled();
  });

  it('opening the same picker twice does not call its own close', () => {
    const coordinator = createPickerCoordinator();
    const closeA = vi.fn();
    const handleA = coordinator.register(closeA);

    handleA.open();
    handleA.open();
    expect(closeA).not.toHaveBeenCalled();
  });

  it('closing a handle clears it as the active picker', () => {
    const coordinator = createPickerCoordinator();
    const closeA = vi.fn();
    const closeB = vi.fn();
    const handleA = coordinator.register(closeA);
    const handleB = coordinator.register(closeB);

    handleA.open();
    handleA.close();

    // B opens — A should not be called since it was already closed
    handleB.open();
    expect(closeA).not.toHaveBeenCalled();
  });

  it('closing a non-active handle has no effect', () => {
    const coordinator = createPickerCoordinator();
    const closeA = vi.fn();
    const closeB = vi.fn();
    const handleA = coordinator.register(closeA);
    const handleB = coordinator.register(closeB);

    handleA.open();
    // Close B without it ever being opened
    handleB.close();

    // A is still active
    handleB.open();
    expect(closeA).toHaveBeenCalledOnce();
  });

  it('each coordinator instance is independent', () => {
    const c1 = createPickerCoordinator();
    const c2 = createPickerCoordinator();

    const close1 = vi.fn();
    const close2 = vi.fn();

    const h1 = c1.register(close1);
    const h2 = c2.register(close2);

    h1.open();
    h2.open();

    expect(close1).not.toHaveBeenCalled();
    expect(close2).not.toHaveBeenCalled();
  });
});
