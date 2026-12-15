import { FRAMES, frameBorderWidth } from "../../lib/constants.js";
import { renderPhoto } from "../PhotoRenderer.js";
import { clearBackgroundCache, fontStack, fontsForFrame } from "../frames/shared.js";

/**
 * Canvas stub covering every 2D API the frame renderers touch, including
 * Path2D-free paths, gradients, shadows and offscreen background caching.
 */
function createContext() {
  const gradient = { addColorStop: vi.fn() };
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arcTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    closePath: vi.fn(),
    clip: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text) => ({ width: String(text).length * 10 })),
    setLineDash: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    font: "",
    textAlign: "",
    textBaseline: "",
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    lineJoin: "",
    lineCap: "",
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
  };
}

function createCanvas() {
  return {
    width: 0,
    height: 0,
    getContext: createContext,
    toDataURL: vi.fn(() => "data:image/png;base64,frame"),
  };
}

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
  });

  it("keeps the steampunk vertical date on-canvas", () => {
    const canvas = createCanvas();
    const context = createContext();

    renderPhoto({
      canvas,
      context,
      participants: [],
      frame: "steampunk",
      layout: "single-vertical",
      frameOptions: { eventName: "" },
    });

    const dateCall = contexts
      .flatMap((ctx) => ctx.fillText.mock.calls)
      .find(([text]) => /^\d{2} \w{3} \d{4}$/.test(String(text)));
    expect(dateCall).toBeDefined();
    const [text, x] = dateCall;
    expect(x - (String(text).length * 10) / 2).toBeGreaterThanOrEqual(0);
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
