import {
  HOME_TABLET,
  HOME_TINY,
  PHONE,
  SHORT_LANDSCAPE,
  WIDE_SHORT,
  XL_WIDE,
} from "../breakpoints.js";

/**
 * MUI styles for the Home hero copy block (HomeHeroCopy): eyebrow, title,
 * description and the numbered "how it works" points.
 */
export const homeHeroCopyStyles = {
  copy: {
    maxWidth: 600,
    pb: 2.25,
    [HOME_TABLET]: { maxWidth: 680, p: 0 },
    [PHONE]: { p: 0 },
    [SHORT_LANDSCAPE]: { maxWidth: 680, p: 0 },
  },
  eyebrow: {
    display: "inline-flex",
    alignItems: "center",
    gap: 1.125,
    color: "#e9b69a",
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 2,
    "& span": { color: "#f4c66d", fontSize: 16 },
    [HOME_TINY]: { fontSize: 10, letterSpacing: 1.4 },
  },
  title: {
    margin: "22px 0 18px",
    color: "#fffaf7",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: "clamp(48px, 6.3vw, 78px)",
    fontWeight: 400,
    letterSpacing: "-2.8px",
    lineHeight: 0.99,
    "& span": { color: "#f1b995", fontStyle: "italic" },
    [HOME_TABLET]: {
      mt: 2.125,
      mb: 1.625,
      fontSize: "clamp(48px, 7vw, 64px)",
    },
    [PHONE]: {
      mt: 2.125,
      fontSize: "clamp(42px, 11.5vw, 60px)",
      letterSpacing: "-2px",
    },
    [HOME_TINY]: { fontSize: "clamp(39px, 11vw, 48px)" },
    [WIDE_SHORT]: {
      mt: 2,
      mb: 1.5,
      fontSize: "clamp(46px, 5.5vw, 68px)",
    },
    [XL_WIDE]: { fontSize: "clamp(72px, 5.5vw, 92px)" },
  },
  description: {
    maxWidth: 450,
    m: 0,
    color: "rgba(255,250,247,0.67)",
    fontSize: 15,
    lineHeight: 1.85,
    [HOME_TABLET]: { maxWidth: 560, fontSize: 14 },
    [PHONE]: { maxWidth: 440, fontSize: 13, lineHeight: 1.65 },
  },
  points: {
    display: "flex",
    flexDirection: "column",
    gap: 2.125,
    mt: 4.125,
    [HOME_TABLET]: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 2.25,
      mt: 2.75,
    },
    [PHONE]: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 1.5,
      mt: 2.375,
    },
    [HOME_TINY]: { gridTemplateColumns: "minmax(0, 1fr)", gap: 1.25 },
    [WIDE_SHORT]: { gap: 1.5, mt: 2.875 },
  },
};

/** Styles for a single numbered point row. */
export const homePointStyles = {
  point: {
    display: "flex",
    alignItems: "center",
    gap: 1.625,
    [PHONE]: { alignItems: "flex-start", gap: 1 },
  },
  pointIcon: {
    display: "grid",
    width: 37,
    height: 37,
    flex: "0 0 auto",
    placeItems: "center",
    border: "1px solid rgba(244,198,109,0.2)",
    borderRadius: 3,
    backgroundColor: "rgba(244,198,109,0.07)",
    color: "#f4c66d",
    fontSize: 19,
    [PHONE]: { width: 30, height: 30, borderRadius: 2.25, fontSize: 16 },
  },
  pointTitle: {
    display: "block",
    color: "rgba(255,250,247,0.94)",
    fontSize: 12,
    fontWeight: 600,
    [PHONE]: { fontSize: 10 },
  },
  pointDescription: {
    display: "block",
    mt: 0.375,
    color: "rgba(255,250,247,0.48)",
    fontSize: 11,
    [PHONE]: { fontSize: 10, lineHeight: 1.4 },
  },
};
