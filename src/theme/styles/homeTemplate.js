import {
  HOME_TABLET,
  HOME_TINY,
  PHONE,
  SHORT_LANDSCAPE,
  WIDE_SHORT,
  XL_WIDE,
} from "../breakpoints.js";

/**
 * MUI styles for the Home page shell (HomeTemplate): the full-height page,
 * the two-column hero grid and the footer strip.
 */

/** Page shell: full-height dark column with responsive gutters. */
export const homeShellStyles = {
  position: "relative",
  display: "flex",
  minHeight: "100vh",
  flexDirection: "column",
  overflow: "hidden",
  px: "clamp(22px, 7vw, 104px)",
  color: "#fffaf7",
  backgroundColor: "#1f2023",
  // Safe-area insets (viewport-fit=cover): top/bottom take the inset, and
  // each range's gutter is floored at its side inset via max() so content
  // clears a landscape notch without losing the gutter where there is none.
  [PHONE]: {
    minHeight: "100svh",
    overflow: "visible",
    px: "clamp(16px, 5vw, 24px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    paddingRight: "max(clamp(16px, 5vw, 24px), env(safe-area-inset-right, 0px))",
    paddingLeft: "max(clamp(16px, 5vw, 24px), env(safe-area-inset-left, 0px))",
  },
  [HOME_TINY]: {
    px: 2,
    paddingRight: "max(16px, env(safe-area-inset-right, 0px))",
    paddingLeft: "max(16px, env(safe-area-inset-left, 0px))",
  },
  [HOME_TABLET]: {
    minHeight: "100svh",
    overflow: "visible",
    px: "clamp(28px, 6vw, 56px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    paddingRight: "max(clamp(28px, 6vw, 56px), env(safe-area-inset-right, 0px))",
    paddingLeft: "max(clamp(28px, 6vw, 56px), env(safe-area-inset-left, 0px))",
  },
  [WIDE_SHORT]: { minHeight: "100vh" },
  // A landscape phone can be wider than 850px while only ~430px tall
  // (932×430): the wide-short rule above assumes a desktop window, so
  // without this the shell stays overflow:hidden around a two-column hero
  // taller than the viewport and the join card clips unreachable. Stack
  // and scroll instead, like the phone/tablet column ranges.
  [SHORT_LANDSCAPE]: {
    minHeight: "100svh",
    overflow: "visible",
    px: "clamp(20px, 6vw, 52px)",
    paddingTop: "env(safe-area-inset-top, 0px)",
    paddingBottom: "env(safe-area-inset-bottom, 0px)",
    paddingRight: "max(clamp(20px, 6vw, 52px), env(safe-area-inset-right, 0px))",
    paddingLeft: "max(clamp(20px, 6vw, 52px), env(safe-area-inset-left, 0px))",
  },
};

/** Hero: copy beside the join card, collapsing to a column on small screens. */
export const homeHeroStyles = {
  zIndex: 1,
  display: "grid",
  width: "min(1120px, 100%)",
  flex: 1,
  gridTemplateColumns: "minmax(0, 1fr) minmax(360px, 440px)",
  alignItems: "center",
  gap: "clamp(38px, 8vw, 112px)",
  mx: "auto",
  padding: "46px 0 64px",
  [HOME_TABLET]: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 3,
    padding: "35px 0 40px",
  },
  [PHONE]: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 0,
    padding: "30px 0 28px",
  },
  [WIDE_SHORT]: { padding: "22px 0 30px" },
  [XL_WIDE]: {
    width: "min(1320px, 100%)",
    gridTemplateColumns: "minmax(0, 1fr) minmax(400px, 480px)",
    gap: "clamp(72px, 8vw, 140px)",
  },
  // Short landscape stacks like the tablet column range (see shell note).
  [SHORT_LANDSCAPE]: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 3,
    padding: "35px 0 40px",
  },
};

/** Footer: a centred hairline-separated note. */
export const homeFooterStyles = {
  display: "flex",
  minHeight: 52,
  alignItems: "center",
  justifyContent: "center",
  gap: 1.25,
  borderTop: "1px solid rgba(255,255,255,0.08)",
  color: "rgba(255,250,247,0.55)",
  fontSize: 11,
  letterSpacing: 0.2,
  [PHONE]: { minHeight: 48, fontSize: 11 },
  [HOME_TINY]: { gap: 0.75, fontSize: 11 },
};

/** Footer separator dot, tinted warmer than the surrounding note. */
export const homeFooterAccentStyles = {
  color: "#df987f",
};
