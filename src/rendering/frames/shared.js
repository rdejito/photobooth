/**
 * Shared helpers for the themed frame renderers: no-photo placeholders,
 * label text/date/event formatting, font loading and a cached offscreen
 * background painter.
 */
import { MAX_EVENT_NAME_LENGTH } from "../../lib/constants.js";
import { getDesignUnits, getSlotRects, getTemplateAnchors } from "./units.js";

export function formatFrameDate(date = new Date()) {
  const parsedDate = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "";
  // The printed date is the host's local calendar day (no forced UTC), so a
  // shot taken near local midnight still shows that day.
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(parsedDate);
  } catch {
    return parsedDate.toLocaleDateString("en-GB");
  }
}



/**
 * Normalises the label inputs for a frame. The event name is optional and is
 * omitted cleanly when empty (see `hasEvent`), so a layout never looks broken.
 * Peer-supplied names are capped to the same length as the input field.
 */
export function resolveFrameLabels({ takenAt, eventName } = {}) {
  const date = takenAt === undefined || takenAt === null || takenAt === ""
    ? new Date()
    : takenAt;
  const event = (typeof eventName === "string" ? eventName.trim() : "")
    .slice(0, MAX_EVENT_NAME_LENGTH)
    .trim();
  return {
    date: formatFrameDate(date),
    title: "Little Moments",
    event,
    hasEvent: event.length > 0,
  };
}

/**
 * Truncates `text` with an ellipsis so it measures no wider than `maxWidth`
 * at the context's current font. Returns the text unchanged when it fits,
 * or "" when not even the ellipsis fits. Callers set `context.font` first.
 */
export function clampTextToWidth(context, text, maxWidth) {
  if (!text || context.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  if (context.measureText(ellipsis).width > maxWidth) return "";
  let end = text.length;
  while (end > 0 && context.measureText(text.slice(0, end) + ellipsis).width > maxWidth) {
    end -= 1;
  }
  return text.slice(0, end).trimEnd() + ellipsis;
}

const FONT_STACKS = {
  archivoBlack: "'Archivo Black', 'Arial Black', Impact, sans-serif",
  dmMono: "'DM Mono', 'Courier New', monospace",
  playfairItalic: "italic 600 32px 'Playfair Display', Georgia, serif",
  playfair: "'Playfair Display', Georgia, serif",
  caveat: "'Caveat', 'Segoe Script', cursive",
  specialElite: "'Special Elite', 'Courier New', monospace",
  unifraktur: "'UnifrakturCook', 'Old English Text MT', Georgia, serif",
  imFellItalic: "'IM Fell English', Georgia, serif",
  rye: "'Rye', 'Bookman Old Style', Georgia, serif",
  orbitron: "'Orbitron', 'Arial Black', sans-serif",
  shareTechMono: "'Share Tech Mono', 'Courier New', monospace",
};

export function fontStack(name) {
  return FONT_STACKS[name] || "sans-serif";
}

/** The Pop family (pop/blush/noir/mint) shares one renderer and its fonts. */
const POP_FAMILY_FONT_SPECS = [
  "700 20px 'Archivo Black'",
  "700 20px 'DM Mono'",
  "400 16px 'DM Mono'",
];

/** fontset/family pairs awaiting `document.fonts.load` before a render. */
export const FRAME_FONT_SPECS = {
  classic: ["700 18px 'DM Mono'"],
  arcade: ["700 18px 'DM Mono'"],
  pop: POP_FAMILY_FONT_SPECS,
  blush: POP_FAMILY_FONT_SPECS,
  noir: POP_FAMILY_FONT_SPECS,
  mint: POP_FAMILY_FONT_SPECS,
  film: [
    "italic 600 32px 'Playfair Display'",
    "700 15px 'DM Mono'",
    "400 14px 'DM Mono'",
  ],
  scrapbook: ["700 40px 'Caveat'", "400 18px 'Special Elite'"],
  darkVictorian: ["700 40px 'UnifrakturCook'", "italic 20px 'IM Fell English'"],
  steampunk: ["700 32px 'Rye'", "400 18px 'Special Elite'"],
  cyberpunk: ["800 40px 'Orbitron'", "400 16px 'Share Tech Mono'"],
};

export function fontsForFrame(frameKey) {
  return FRAME_FONT_SPECS[frameKey] || [];
}

/**
 * Waits for every font a frame uses to be ready. Never rejects: a font that
 * fails to load falls back to the frame's fallback stack, and rendering must
 * not block forever on a missing font.
 */
export async function loadFrameFonts(frameKey) {
  const specs = fontsForFrame(frameKey);
  if (!specs.length) return;
  if (typeof document === "undefined" || !document.fonts?.load) return;
  await Promise.all(
    specs.map((spec) => Promise.resolve(document.fonts.load(spec)).catch(() => undefined)),
  );
}

/* ------------------------------------------------------------------ */
/* Offscreen cached backgrounds                                        */
/* ------------------------------------------------------------------ */

const backgroundCache = new Map();

export function getCachedBackground({ key, width, height, draw }) {
  const cacheKey = `${key}:${Math.round(width)}x${Math.round(height)}`;
  const cached = backgroundCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering context is unavailable.");
  draw(context, canvas.width, canvas.height);
  backgroundCache.set(cacheKey, canvas);
  return canvas;
}

export function clearBackgroundCache() {
  backgroundCache.clear();
}

/** Deterministic pseudo-random in [0, 1) so ornaments never jitter between renders. */
export function seededNoise(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Draws a small "sparkle" (four-point star) at x/y with radius r.
 */
export function drawSparkle(context, x, y, r, color) {
  context.save();
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(x, y - r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.quadraticCurveTo(x, y, x, y + r);
  context.quadraticCurveTo(x, y, x - r, y);
  context.quadraticCurveTo(x, y, x, y - r);
  context.closePath();
  context.fill();
  context.restore();
}

/**
 * Draws a pill with an outlined border around a label, centered at x/y.
 * Returns the measured width so callers can lay out adjacent content.
 */
export function drawOutlinedPill(
  context,
  text,
  { x, y, font, textColor, borderColor, fillColor = "transparent", padX = 14, padY = 9, radius = 999 },
) {
  context.save();
  context.font = font;
  const width = context.measureText(text).width + padX * 2;
  const height = padY * 2 + 16;
  context.beginPath();
  const r = Math.min(radius, height / 2);
  context.moveTo(x - width / 2 + r, y - height / 2);
  context.arcTo(x + width / 2, y - height / 2, x + width / 2, y + height / 2, r);
  context.arcTo(x + width / 2, y + height / 2, x - width / 2, y + height / 2, r);
  context.arcTo(x - width / 2, y + height / 2, x - width / 2, y - height / 2, r);
  context.arcTo(x - width / 2, y - height / 2, x + width / 2, y - height / 2, r);
  context.closePath();
  if (fillColor !== "transparent") {
    context.fillStyle = fillColor;
    context.fill();
  }
  if (borderColor) {
    context.lineWidth = 2;
    context.strokeStyle = borderColor;
    context.stroke();
  }
  context.fillStyle = textColor;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, x, y + 1);
  context.restore();
  return width;
}

/**
 * Common frame render entry: creates the placeholder participant list so a
 * frame renders identically with or without photos (used by picker thumbs).
 */
export function normalizeParticipants(participants) {
  return Array.from({ length: 4 }, (_, index) => participants[index] || null);
}

/**
 * Common frame preamble: resolves the layout's design size, labels, slots
 * and anchors, adopts the burst group shots (or placeholder-padded
 * participants), and sizes/clears the canvas at design size.
 */
export function beginFrame(canvas, context, participants, options = {}) {
  const layout = options.layout;
  const { width, height } = getDesignUnits(layout);
  const labels = resolveFrameLabels(options);
  const slots = getSlotRects(layout);
  const anchors = getTemplateAnchors(layout);
  const frames = options.groupShots?.length
    ? options.groupShots
    : normalizeParticipants(participants);

  canvas.width = width;
  canvas.height = height;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);

  return { layout, width, height, labels, slots, anchors, frames };
}

/** Paints the vertical side rails flanking the slot row with `paintRail`. */
export function drawSlotRails(context, slots, width, inset, paintRail) {
  const top = slots[0].y;
  const bottom = Math.max(...slots.map((slot) => slot.y + slot.height));
  const railWidth = 14;
  paintRail(context, inset, top, railWidth, bottom - top);
  paintRail(context, width - inset - railWidth, top, railWidth, bottom - top);
}
