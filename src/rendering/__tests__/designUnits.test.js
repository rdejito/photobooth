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
});
