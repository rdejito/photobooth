import { FRAMES, frameBorderWidth } from "../../lib/constants.js";
import { renderPhoto } from "../PhotoRenderer.js";
import {
  clearBackgroundCache,
  fontStack,
  formatFrameDate,
  fontsForFrame,
} from "../frames/shared.js";
import { createCanvas, createContext } from "./frameRenderStub.js";

describe("frame text layout", () => {
  let contexts;

  beforeEach(() => {
    contexts = [];
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
      const context = createContext();
      contexts.push(context);
      return context;
    });
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,frame");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("throws for a border width lookup of an unknown frame", () => {
    expect(() => frameBorderWidth("does-not-exist")).toThrow('Unknown frame "does-not-exist".');
  });

  it.each([undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "throws for a registered frame with an invalid border width (%s)",
    (borderWidth) => {
      const classic = FRAMES.find(({ key }) => key === "classic");
      const original = classic.borderWidth;
      try {
        if (borderWidth === undefined) delete classic.borderWidth;
        else classic.borderWidth = borderWidth;
        expect(() => frameBorderWidth("classic")).toThrow('Unknown frame "classic".');
      } finally {
        classic.borderWidth = original;
      }
      expect(frameBorderWidth("classic")).toBe(7);
    },
  );

  it("loads every webfont family each frame's renderer uses", () => {
    // Derived from the fontStack(...) call sites in each renderer; frames
    // using only system fonts (polaroid, none) need no specs.
    const expectedFamilies = {
      classic: ["DM Mono"],
      arcade: ["DM Mono"],
      polaroid: [],
      film: ["Playfair Display", "DM Mono"],
      none: [],
      pop: ["Archivo Black", "DM Mono"],
      blush: ["Archivo Black", "DM Mono"],
      noir: ["Archivo Black", "DM Mono"],
      mint: ["Archivo Black", "DM Mono"],
      scrapbook: ["Caveat", "Special Elite"],
      darkVictorian: ["UnifrakturCook", "IM Fell English"],
      steampunk: ["Rye", "Special Elite"],
      cyberpunk: ["Orbitron", "Share Tech Mono"],
    };
    for (const { key } of FRAMES) {
      const specs = fontsForFrame(key);
      for (const family of expectedFamilies[key]) {
        expect(specs.some((spec) => spec.includes(family)), `${key} loads ${family}`).toBe(true);
      }
    }
  });

  it("loads the bold DM Mono face used by slot and sticker labels", () => {
    for (const key of ["classic", "arcade", "pop", "blush", "noir", "mint", "film"]) {
      expect(
        fontsForFrame(key).some((spec) => spec.startsWith("700") && spec.includes("'DM Mono'")),
        key,
      ).toBe(true);
    }
  });

  it("keeps the IM Fell stack free of an embedded size", () => {
    // Callers prepend style and size; an embedded size makes the composed
    // font shorthand invalid and canvas silently keeps the previous font.
    expect(fontStack("imFellItalic")).not.toContain("px");
  });

  it.each([
    "classic",
    "arcade",
    "polaroid",
    "film",
    "pop",
    "blush",
    "scrapbook",
    "darkVictorian",
    "steampunk",
    "cyberpunk",
  ])("keeps a 40-char event on-canvas in the vertical layout: %s", (frameKey) => {
    const canvas = createCanvas();
    const context = createContext();

    renderPhoto({
      canvas,
      context,
      participants: [],
      frame: frameKey,
      layout: "single-vertical",
      frameOptions: { eventName: "X".repeat(40) },
    });

    const eventCalls = contexts
      .flatMap((ctx) => ctx.fillText.mock.calls)
      .filter(([text]) => String(text).includes("XXX"));
    expect(eventCalls.length).toBeGreaterThan(0);
    for (const [text] of eventCalls) {
      expect(String(text).length * 10).toBeLessThanOrEqual(340);
    }
    if (frameKey === "pop" || frameKey === "blush") {
      // The pill (text plus 14px padding per side) must stay on-canvas:
      // its center is clamped from the truncated text, not the original.
      const [text, x] = eventCalls[0];
      const halfPill = (String(text).length * 10) / 2 + 14;
      expect(x - halfPill).toBeGreaterThanOrEqual(0);
      expect(x + halfPill).toBeLessThanOrEqual(340);
    }
  });

  it("keeps the steampunk vertical date on-canvas", () => {
    const canvas = createCanvas();
    const context = createContext();
    const takenAt = new Date("2026-09-15T00:00:00Z");

    renderPhoto({
      canvas,
      context,
      participants: [],
      frame: "steampunk",
      layout: "single-vertical",
      frameOptions: { takenAt, eventName: "" },
    });

    const dateCall = contexts
      .flatMap((ctx) => ctx.fillText.mock.calls)
      .find(([text]) => String(text) === formatFrameDate(takenAt));
    expect(dateCall).toBeDefined();
    const [text, x] = dateCall;
    expect(x - (String(text).length * 10) / 2).toBeGreaterThanOrEqual(0);
  });

  it("does not paint the arcade horizontal event over the date", () => {
    const canvas = createCanvas();
    const context = createContext();

    renderPhoto({
      canvas,
      context,
      participants: [],
      frame: "arcade",
      layout: "single-horizontal",
      frameOptions: { eventName: "Birthday Party" },
    });

    const calls = contexts.flatMap((ctx) => ctx.fillText.mock.calls);
    const footerCall = calls.find(([text]) => String(text).includes("PHOTO PARTY"));
    const eventCall = calls.find(([text]) => String(text).includes("Birthday Party"));
    expect(footerCall).toBeDefined();
    expect(eventCall).toBeDefined();
    if (footerCall !== eventCall) {
      const [footerText, footerX] = footerCall;
      const [eventText, eventX] = eventCall;
      const footerHalf = (String(footerText).length * 10) / 2;
      const eventHalf = (String(eventText).length * 10) / 2;
      const overlaps =
        eventX - eventHalf < footerX + footerHalf &&
        footerX - footerHalf < eventX + eventHalf;
      expect(overlaps).toBe(false);
    }
  });

  it("applies the film strip tilt exactly once", () => {
    clearBackgroundCache();
    const canvas = createCanvas();
    const context = createContext();

    renderPhoto({
      canvas,
      context,
      participants: [],
      frame: "film",
      layout: "grid-2x2",
      frameOptions: { eventName: "" },
    });

    const filmTilt = -0.6 * (Math.PI / 180);
    const tilts = contexts
      .flatMap((ctx) => ctx.rotate.mock.calls)
      .filter(([angle]) => Math.abs(angle - filmTilt) < 1e-9);
    expect(tilts).toHaveLength(1);
  });

});
