import { NARROW } from "../breakpoints.js";

/**
 * MUI styles for the layout picker (LayoutPicker): its fieldset, the options
 * grid and the miniature layout-sample illustrations drawn inside each option.
 */
export const layoutPickerStyles = {
  fieldset: {
    width: "100%",
    minWidth: 0,
    m: 0,
    p: 0,
    border: 0,
    "& legend": {
      mb: 1.25,
      px: 0.125,
      color: "rgba(255,250,247,0.86)",
      fontSize: 13,
      fontWeight: 600,
    },
  },
  options: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1.125,
  },
  compactOptions: {
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    [NARROW]: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
  },
  previewBox: {
    backgroundColor: "rgba(255,255,255,0.07)",
  },
};

export function layoutSampleBoxStyles(compact) {
  return { height: compact ? 64 : 52 };
}

/**
 * The miniature stage for a layout sample: a box at the layout's real canvas
 * aspect (DESIGN_UNITS), sized to fill the preview window along its long
 * axis. The wide horizontal strip is width-driven; the tall vertical and
 * near-square grid are height-driven.
 */
export function layoutSampleStageStyles(layoutKey, units, selected) {
  return {
    position: "relative",
    aspectRatio: `${units.width} / ${units.height}`,
    ...(layoutKey === "single-horizontal"
      ? { width: "92%" }
      : { height: "92%" }),
    borderRadius: "6px",
    backgroundColor: "rgba(255,250,247,0.09)",
    boxShadow: selected
      ? "0 0 0 1px rgba(233,167,127,0.45)"
      : "0 0 0 1px rgba(255,255,255,0.14)",
  };
}

/** One photo slot inside the sample, positioned from its design-unit rect
 * as percentages of the canvas so the miniature keeps the real geometry. */
export function layoutSampleSlotStyles(rect, units) {
  return {
    position: "absolute",
    left: `${(rect.x / units.width) * 100}%`,
    top: `${(rect.y / units.height) * 100}%`,
    width: `${(rect.width / units.width) * 100}%`,
    height: `${(rect.height / units.height) * 100}%`,
    background: "linear-gradient(145deg, rgba(233,167,127,0.85), rgba(196,150,228,0.72))",
    borderRadius: "3px",
  };
}
