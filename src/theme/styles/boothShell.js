import { PHONE, SHORT_LANDSCAPE } from "../breakpoints.js";

/**
 * MUI styles for the locked booth screen shell in App: the full-viewport
 * dark gradient frame with safe-area padding on phone breakpoints.
 *
 * Insets are added to the base padding (0 / clamp(12px, 2vw, 28px) / 10px),
 * never substituted for it: a plain `env(..., 0px)` override collapsed the
 * gutters on notch-free devices and let a landscape notch inset (~47px)
 * replace the intended 12px clamp wholesale.
 */
const boothSafeAreaStyles = {
  paddingTop: "calc(0px + env(safe-area-inset-top, 0px))",
  paddingRight:
    "calc(clamp(12px, 2vw, 28px) + env(safe-area-inset-right, 0px))",
  paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
  paddingLeft:
    "calc(clamp(12px, 2vw, 28px) + env(safe-area-inset-left, 0px))",
};

export const boothShellStyles = {
  position: "relative",
  width: "100%",
  height: "100vh",
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "stretch",
  padding: "0 clamp(12px, 2vw, 28px) 10px",
  overflow: "hidden",
  color: "#fffaf7",
  background:
    "radial-gradient(ellipse at 80% 20%, rgba(102,57,77,0.24), transparent 38%), radial-gradient(ellipse at 12% 85%, rgba(95,67,116,0.16), transparent 36%), #171423",
  fontFamily: '"Avenir Next", Avenir, "Segoe UI", sans-serif',
  "@supports (height: 100dvh)": { height: "100dvh" },
  [PHONE]: boothSafeAreaStyles,
  [SHORT_LANDSCAPE]: boothSafeAreaStyles,
};
