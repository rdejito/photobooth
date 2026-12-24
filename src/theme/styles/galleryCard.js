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
  // Fixed stage for every card — sized like the 2×2 grid canvas — so all
  // containers in the gallery are the same size regardless of the photo's
  // layout; the picture is centred inside at its own aspect.
  stage: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    aspectRatio: "720 / 696",
    minHeight: 0,
    overflow: "hidden",
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: "7px",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  viewButton: {
    display: "block",
    width: "100%",
    borderRadius: "7px",
    cursor: "zoom-in",
    "& img": { transition: "transform 160ms ease, filter 160ms ease" },
    "&:hover img": { transform: "scale(1.02)", filter: "brightness(1.06)" },
    "&:focus-visible": { outline: "2px solid #f4c66d", outlineOffset: 2 },
    "@media (prefers-reduced-motion: reduce)": {
      "& img": { transition: "none" },
      "&:hover img": { transform: "none" },
    },
  },
  image: {
    display: "block",
    boxSizing: "border-box",
    minWidth: 0,
    minHeight: 0,
    maxWidth: "100%",
    maxHeight: "100%",
    width: "auto",
    height: "auto",
    objectFit: "contain",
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
};

/**
 * The saved photo itself, centred in the fixed stage above: capped by the
 * stage's width and height (flex centering, so the percentage caps resolve
 * against the stage's definite size) and letterboxed with `contain`, never
 * cropped — every layout's full output stays visible at the same container
 * size. The layout argument is accepted for call-site symmetry and ignored.
 */
export function galleryImageStyles() {
  return galleryCardStyles.image;
}
