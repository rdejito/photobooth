// @vitest-environment node
import { createCanvas as napiCreateCanvas } from "@napi-rs/canvas";
import { renderPhoto } from "../PhotoRenderer.js";
import { clearBackgroundCache } from "../frames/shared.js";

/**
 * Real-canvas render smoke test: the mock-canvas suites assert call shapes,
 * this one rasterizes with @napi-rs/canvas and checks actual pixels —
 * frame background at the corner and a cover-cropped photo at the slot
 * centre — for rotation/clipping-prone frames (pop, film).
 */
globalThis.document = {
  createElement: () => napiCreateCanvas(1, 1),
};

function solidParticipant(color) {
  const canvas = napiCreateCanvas(320, 240);
  const context = canvas.getContext("2d");
  context.fillStyle = color;
  context.fillRect(0, 0, 320, 240);
  return { video: canvas, label: "Solo" };
}

function pixelAt(canvas, x, y) {
  return canvas.getContext("2d").getImageData(x, y, 1, 1).data;
}

function closeToRgb(pixel, [r, g, b], tolerance = 24) {
  return (
    Math.abs(pixel[0] - r) <= tolerance &&
    Math.abs(pixel[1] - g) <= tolerance &&
    Math.abs(pixel[2] - b) <= tolerance
  );
}

describe("real-canvas frame rendering", () => {
  beforeEach(() => {
    clearBackgroundCache();
  });

  it("rasterizes the pop frame with the photo cover-cropped into its slot", () => {
    const canvas = napiCreateCanvas(1, 1);
    const context = canvas.getContext("2d");
    const shots = Array.from({ length: 4 }, () => [solidParticipant("#ff0000")]);

    renderPhoto({
      canvas,
      context,
      participants: [],
      burstShots: shots,
      frame: "pop",
      layout: "single-horizontal",
      frameOptions: { eventName: "" },
    });

    expect([canvas.width, canvas.height]).toEqual([1280, 360]);
    // Frame background (pop blue) at the corner...
    expect(closeToRgb(pixelAt(canvas, 4, 4), [43, 63, 224])).toBe(true);
    // ...and the red photo at the first slot's centre (30+286/2, 78+200/2).
    expect(closeToRgb(pixelAt(canvas, 173, 178), [255, 0, 0])).toBe(true);
  });

  it("rasterizes the film frame at its grid design size", () => {
    const canvas = napiCreateCanvas(1, 1);
    const context = canvas.getContext("2d");
    const shots = Array.from({ length: 4 }, () => [solidParticipant("#00ff00")]);

    renderPhoto({
      canvas,
      context,
      participants: [],
      burstShots: shots,
      frame: "film",
      layout: "grid-2x2",
      frameOptions: { eventName: "" },
    });

    expect([canvas.width, canvas.height]).toEqual([720, 696]);
    // Table backdrop (film beige) outside the tilted strip.
    expect(closeToRgb(pixelAt(canvas, 2, 2), [207, 203, 190], 32)).toBe(true);
    // Green photo at the first grid slot's centre.
    const slotCentreX = 44 + Math.round(307 / 2);
    const slotCentreY = 104 + Math.round(230 / 2);
    expect(closeToRgb(pixelAt(canvas, slotCentreX, slotCentreY), [0, 255, 0])).toBe(true);
  });
});
