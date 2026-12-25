import { describe, expect, it } from 'vitest';
import {
  MAX_ZOOM,
  clampView,
  cropRectFor,
  initialView,
  scaleFor,
  zoomView,
} from './avatar';

// A landscape photo (800x600) in a 400px frame: the short side (600) fills the
// frame, so at zoom 1 the photo is 533x400 and 133px of it stick out sideways.
const W = 800;
const H = 600;
const FRAME = 400;

describe('crop maths', () => {
  it('starts centred: the middle square of the photo', () => {
    const rect = cropRectFor(W, H, FRAME, initialView(W, H, FRAME));
    expect(rect.side).toBeCloseTo(600);
    expect(rect.sx).toBeCloseTo(100); // (800 - 600) / 2
    expect(rect.sy).toBeCloseTo(0);
  });

  it('starts centred for a tall photo as well', () => {
    const rect = cropRectFor(600, 800, FRAME, initialView(600, 800, FRAME));
    expect(rect.side).toBeCloseTo(600);
    expect(rect.sx).toBeCloseTo(0);
    expect(rect.sy).toBeCloseTo(100);
  });

  it('dragging the photo moves the cut-out the opposite way', () => {
    const start = initialView(W, H, FRAME);
    const s = scaleFor(W, H, FRAME, 1);
    // Drag the photo 30px to the left: we now see more of its right side.
    const dragged = clampView(W, H, FRAME, { ...start, x: start.x - 30 });
    const rect = cropRectFor(W, H, FRAME, dragged);
    expect(rect.sx).toBeCloseTo(100 + 30 / s);
  });

  it('never lets the photo be dragged off the frame', () => {
    const start = initialView(W, H, FRAME);
    const far = clampView(W, H, FRAME, { ...start, x: -5000, y: 5000 });
    const rect = cropRectFor(W, H, FRAME, far);
    expect(rect.sx + rect.side).toBeCloseTo(800); // right edge of the photo
    expect(rect.sy).toBeCloseTo(0); // top edge of the photo
    const farOther = clampView(W, H, FRAME, { ...start, x: 5000, y: -5000 });
    expect(cropRectFor(W, H, FRAME, farOther).sx).toBeCloseTo(0);
  });

  it('zooming in keeps the middle of the picture in the middle', () => {
    const start = initialView(W, H, FRAME);
    const zoomed = zoomView(W, H, FRAME, start, 2);
    const rect = cropRectFor(W, H, FRAME, zoomed);
    expect(rect.side).toBeCloseTo(300); // half the size: twice as close
    expect(rect.sx + rect.side / 2).toBeCloseTo(400); // still the photo's centre
    expect(rect.sy + rect.side / 2).toBeCloseTo(300);
  });

  it('keeps zoom between 1 and the maximum', () => {
    const start = initialView(W, H, FRAME);
    expect(zoomView(W, H, FRAME, start, 0.2).zoom).toBe(1);
    expect(zoomView(W, H, FRAME, start, 99).zoom).toBe(MAX_ZOOM);
  });

  it('keeps the cut-out inside the photo at every zoom', () => {
    let view = initialView(W, H, FRAME);
    for (const zoom of [1, 1.5, 2.5, MAX_ZOOM]) {
      view = zoomView(W, H, FRAME, view, zoom);
      view = clampView(W, H, FRAME, { ...view, x: view.x - 200, y: view.y + 200 });
      const r = cropRectFor(W, H, FRAME, view);
      expect(r.sx).toBeGreaterThanOrEqual(-0.001);
      expect(r.sy).toBeGreaterThanOrEqual(-0.001);
      expect(r.sx + r.side).toBeLessThanOrEqual(W + 0.001);
      expect(r.sy + r.side).toBeLessThanOrEqual(H + 0.001);
    }
  });
});
