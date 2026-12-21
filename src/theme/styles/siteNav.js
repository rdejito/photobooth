import {
  HOME_TABLET,
  HOME_TINY,
  PHONE,
  SHORT_LANDSCAPE,
  WIDE_SHORT,
} from "../breakpoints.js";

/**
 * MUI styles for the Home page navigation bar (SiteNav): the brand lockup and
 * the "live" status note.
 */
export const siteNavStyles = {
  nav: {
    zIndex: 1,
    display: "flex",
    minHeight: 82,
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.09)",
    [HOME_TABLET]: { minHeight: 68 },
    [PHONE]: { minHeight: 62 },
    [WIDE_SHORT]: { minHeight: 64 },
    [SHORT_LANDSCAPE]: { minHeight: 62 },
  },
  brand: {
    display: "inline-flex",
    alignItems: "center",
    gap: 1.25,
    color: "#fffaf7",
    fontSize: 17,
    fontWeight: 600,
    letterSpacing: "-0.5px",
    textDecoration: "none",
    "&:focus-visible": { outline: "2px solid #f4c66d", outlineOffset: 3 },
    [PHONE]: { gap: 1, fontSize: 15 },
    [HOME_TINY]: { fontSize: 13 },
  },
  brandIcon: {
    display: "grid",
    width: 30,
    height: 30,
    placeItems: "center",
    border: "1px solid rgba(255,208,170,0.45)",
    borderRadius: "9px",
    color: "#ffc59d",
    fontSize: 18,
    "& svg": { width: 21, height: 18 },
  },
  navNote: {
    display: "flex",
    alignItems: "center",
    gap: 1.125,
    color: "rgba(255,250,247,0.58)",
    fontSize: 12,
    [PHONE]: { maxWidth: 138, fontSize: 10 },
    [HOME_TINY]: { maxWidth: 118, gap: 0.75, fontSize: 10 },
  },
  // The live dot itself is a StatusDot atom sized/coloured by SiteNav.
};
