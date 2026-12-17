import { drawSlotPhoto } from "./units.js";
import { beginFrame } from "./shared.js";
import { frameBorderWidth } from "../../lib/constants.js";

/** Plain unframed photos on a soft dark background — the literal "no frame". */
export function renderNone(canvas, context, participants, options = {}) {
  const { width, height, slots, frames } = beginFrame(canvas, context, participants, options);
  context.fillStyle = "#202124";
  context.fillRect(0, 0, width, height);

  slots.forEach((slot, index) => {
    drawSlotPhoto(context, slot, frames[index], {
      label: `PHOTO ${index + 1}`,
      borderColor: "#f4f5f7",
      borderWidth: options.borderWidth ?? frameBorderWidth(options.frameKey),
      borderRadius: 0,
      placeholderFill: "#3a3d44",
      placeholderInk: "#aeb3ba",
      labelColor: "#d3d6db",
      labelFont: "400 18px monospace",
    });
  });
}