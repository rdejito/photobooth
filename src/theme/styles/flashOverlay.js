/**
 * MUI styles for the FlashOverlay atom: a full-screen white veil that fades
 * out over the capture moment without intercepting clicks.
 */
export const flashOverlayStyles = {
  position: "fixed",
  inset: 0,
  background: "#fff",
  opacity: 0.9,
  pointerEvents: "none",
  zIndex: 99,
  transition: "opacity .4s",
  "@media (prefers-reduced-motion: reduce)": { transition: "none" },
};
