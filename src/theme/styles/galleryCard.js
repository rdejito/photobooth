import { PHONE } from "../breakpoints.js";

/**
 * MUI styles for a single saved snapshot card (GalleryCard): the article frame,
 * the image, its frame/layout/time meta and the Download / Remove actions.
 */
export const galleryCardStyles = {
  card: {
    minWidth: 0,
    p: 1,
    border: "1px solid rgba(255,255,255,0.09)",
    borderRadius: "11px",
    backgroundColor: "rgba(10,9,16,0.24)",
    [PHONE]: { p: 0.75, borderRadius: "13px" },
  },
  image: {
    display: "block",
    width: "100%",
    // Fallback only: galleryImageStyles below sets the entry's own layout
    // aspect, since the strip canvases are nothing like 4:3.
    aspectRatio: "4 / 3",
    objectFit: "cover",
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: "7px",
  },
  meta: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    px: 0.25,
    py: 1.125,
    [PHONE]: { py: 0.875 },
  },
  frameLabel: {
    color: "rgba(255,250,247,0.86)",
    fontSize: 10,
    fontWeight: 600,
    [PHONE]: { fontSize: 12 },
  },
  layoutLabel: {
    color: "rgba(255,250,247,0.48)",
    fontSize: 10,
    [PHONE]: { fontSize: 11 },
  },
  timeLabel: {
    color: "rgba(255,250,247,0.48)",
    fontSize: 10,
    [PHONE]: { fontSize: 11 },
  },
  actions: { display: "flex", gap: 0.75 },
  downloadButton: {
    backgroundColor: "rgba(233,167,127,0.16)",
    color: "#f2c2a3",
    "&:hover": { backgroundColor: "rgba(233,167,127,0.27)" },
  },
  removeButton: {
    color: "rgba(255,250,247,0.62)",
    "&:hover": { backgroundColor: "rgba(255,255,255,0.08)" },
  },
};

/**
 * Thumbnail aspect per layout, mirroring the design canvas sizes in
 * `rendering/frames/units/designUnits.js` (a regression test pins the two
 * together). Strip layouts need their true aspect: forcing 4:3 cover cropped
 * single-horizontal to its centre quarter and single-vertical to a fifth of
 * its height. Unknown/legacy layouts keep the 4:3 fallback.
 */
const LAYOUT_ASPECTS = {
  "single-horizontal": "1280 / 360",
  "single-vertical": "340 / 1090",
  "grid-2x2": "720 / 696",
};

export function galleryImageStyles(layout = "single-horizontal") {
  return {
    ...galleryCardStyles.image,
    aspectRatio: LAYOUT_ASPECTS[layout] ?? galleryCardStyles.image.aspectRatio,
  };
}
