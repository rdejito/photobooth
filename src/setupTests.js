import '@testing-library/jest-dom/vitest';

// Node 26 reserves a global localStorage even when it is unavailable, so
// Vitest skips copying jsdom's working one onto globalThis. Restore it here.
if (globalThis.jsdom?.window.localStorage) {
  Object.defineProperty(globalThis, "localStorage", {
    value: globalThis.jsdom.window.localStorage,
    configurable: true,
  });
}

// jsdom has no ResizeObserver, but the camera-stage sizing hook needs one.
// Tests that assert on observer behaviour install their own stub over this.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
