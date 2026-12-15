import {
  DESIGN_LAYOUT_KEYS,
  getDesignUnits,
  getSlotRects,
  getTemplateAnchors,
} from "../frames/units/designUnits.js";

describe("design units", () => {
  it.each(DESIGN_LAYOUT_KEYS)("resolves the %s layout", (layout) => {
    expect(getDesignUnits(layout)).toMatchObject({
      width: expect.any(Number),
      height: expect.any(Number),
    });
    expect(getSlotRects(layout)).toHaveLength(4);
    expect(getTemplateAnchors(layout)).toBeTypeOf("object");
  });

  it.each([
    ["getDesignUnits", getDesignUnits],
    ["getSlotRects", getSlotRects],
    ["getTemplateAnchors", getTemplateAnchors],
  ])("%s throws for an unknown layout", (_name, resolve) => {
    expect(() => resolve("unsupported")).toThrow('Unknown layout "unsupported".');
  });

  it.each(["toString", "constructor", "__proto__"])(
    "throws for the inherited key %s instead of reading Object.prototype",
    (layout) => {
      expect(() => getDesignUnits(layout)).toThrow(`Unknown layout "${layout}".`);
      expect(() => getSlotRects(layout)).toThrow(`Unknown layout "${layout}".`);
      expect(() => getTemplateAnchors(layout)).toThrow(`Unknown layout "${layout}".`);
    },
  );
});
