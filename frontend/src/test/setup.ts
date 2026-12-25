// Vitest runs this file once before any test file. It adds extra matchers
// like `toBeInTheDocument()` on top of the plain `expect()` Vitest already
// has, so assertions about rendered HTML read naturally.
import '@testing-library/jest-dom';

// jsdom has no ResizeObserver, which Chakra's Slider (used by the photo
// cropper) needs. An empty stand-in is enough: the tests never resize anything.
if (!('ResizeObserver' in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverStub;
}
