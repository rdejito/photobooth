import {
  PHONE,
  PHONE_PORTRAIT,
  SHORT_LANDSCAPE,
  TINY_PORTRAIT,
} from "../breakpoints.js";

/**
 * MUI styles for the booth intro band (BoothIntro) and the room-code card
 * (RoomCodeCard) it contains.
 *
 * On a portrait phone the intro moves below the stage (via `order`) and stays
 * at its content height so the stage can take the leftover height. On a short
 * landscape phone the headline is dropped and the code card fills the
 * right-hand rail.
 */
export const boothIntroStyles = {
  intro: {
    order: 1,
    display: "flex",
    minHeight: 104,
    alignItems: "center",
    justifyContent: "space-between",
    gap: 3,
    py: 1.5,
    "@media (max-height: 720px) and (min-width: 641px)": { minHeight: 84, py: 0.875 },
    [PHONE]: {
      minHeight: 0,
      gap: 1,
      py: 0.75,
      "& > div:first-of-type": { minWidth: 0, flex: 1 },
    },
    [PHONE_PORTRAIT]: {
      order: 2,
      minHeight: 0,
      flexDirection: "column",
      alignItems: "stretch",
      justifyContent: "flex-start",
      gap: 0.75,
      p: 1,
      border: "1px solid rgba(255,255,255,0.10)",
      borderRadius: "14px",
      backgroundColor: "rgba(255,255,255,0.035)",
      "& > div:first-of-type": { flex: "0 0 auto" },
    },
    [TINY_PORTRAIT]: {
      p: 0.75,
      gap: 0.5,
      "& > div:first-of-type": { display: "none" },
    },
    [SHORT_LANDSCAPE]: {
      order: 1,
      display: "block",
      minHeight: 0,
      py: 0,
      overflow: "visible",
      border: 0,
      backgroundColor: "transparent",
      "& > div:first-of-type": { display: "none" },
    },
  },
  kicker: {
    mb: 1,
    color: "#e9b69a",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: 1.8,
    [PHONE]: { mb: 0.5, fontSize: 11 },
    [SHORT_LANDSCAPE]: { display: "none" },
  },
  title: {
    m: 0,
    color: "#fffaf7",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: "clamp(32px, 4vw, 45px)",
    fontWeight: 400,
    letterSpacing: "-1px",
    "@media (max-height: 720px) and (min-width: 641px)": {
      fontSize: "clamp(28px, 3.4vw, 38px)",
    },
    [PHONE]: { fontSize: "clamp(21px, 6vw, 30px)", letterSpacing: "-0.6px" },
    [PHONE_PORTRAIT]: { fontSize: 24 },
    [SHORT_LANDSCAPE]: { display: "none" },
  },
  description: {
    mt: 1,
    mb: 0,
    color: "rgba(255,250,247,0.6)",
    fontSize: 12,
    lineHeight: 1.6,
    "@media (max-height: 720px) and (min-width: 641px)": { mt: 0.5, fontSize: 11 },
    [PHONE]: { display: "none" },
    [PHONE_PORTRAIT]: {
      display: "block",
      mt: 1,
      maxWidth: "52ch",
      fontSize: 13,
      lineHeight: 1.55,
    },
  },
};

/** Styles for the room-code card, including its embedded copy button. */
export const roomCodeCardStyles = {
  display: "flex",
  minWidth: 184,
  flexDirection: "column",
  gap: 0.375,
  px: 1.625,
  py: 1.125,
  border: "1px solid rgba(255,255,255,0.11)",
  borderRadius: "13px",
  backgroundColor: "rgba(255,255,255,0.045)",
  "& > span": { color: "#e9b69a", fontSize: 11, fontWeight: 700, letterSpacing: 1.5 },
  "& > strong": {
    color: "#fffaf7",
    fontFamily: 'Georgia, "Times New Roman", serif',
    fontSize: 20,
    fontWeight: 400,
    letterSpacing: 3,
    userSelect: "all",
  },
  "& > small": { color: "rgba(255,250,247,0.55)", fontSize: 11 },
  "& .MuiButton-root": {
    alignSelf: "flex-start",
    mt: 0.25,
    px: 1,
    py: 0.5,
    borderColor: "rgba(233,182,154,0.26)",
    borderRadius: "7px",
    backgroundColor: "rgba(233,182,154,0.09)",
    color: "#f0c4a8",
    fontSize: 11,
    "&:disabled": { cursor: "default", opacity: 0.5 },
  },
  [PHONE]: {
    width: 124,
    minWidth: 124,
    gap: 0.25,
    px: 1.125,
    py: 0.875,
    borderRadius: "12px",
    "& > span": { fontSize: 11 },
    "& > strong": { fontSize: 17 },
    "& > small": { display: "none" },
    "& .MuiButton-root": { mt: 0.125, px: 0.75, py: 0.375, fontSize: 11, minHeight: 44 },
  },
  [PHONE_PORTRAIT]: {
    display: "grid",
    width: "100%",
    minWidth: 0,
    gridTemplateColumns: "minmax(0, 1fr) auto",
    gridTemplateRows: "auto auto",
    columnGap: 1,
    rowGap: 0.125,
    px: 1.25,
    py: 0.875,
    "& > span": { gridColumn: 1, gridRow: 1, fontSize: 11 },
    "& > strong": { gridColumn: 1, gridRow: 2, fontSize: 21, letterSpacing: 2 },
    "& > small": { display: "none" },
    "& .MuiButton-root": {
      gridColumn: 2,
      gridRow: "1 / span 2",
      alignSelf: "center",
      mt: 0,
      minHeight: 44,
      px: 1.5,
      py: 0,
      fontSize: 12,
    },
  },
  [SHORT_LANDSCAPE]: {
    width: "100%",
    minWidth: 0,
    gap: 0.125,
    px: 0.875,
    py: 0.75,
    borderRadius: "12px",
    "& > span": { fontSize: 11 },
    "& > strong": { fontSize: 15 },
    "& > small": { display: "none" },
    "& .MuiButton-root": {
      alignSelf: "stretch",
      minHeight: 44,
      px: 0.75,
      py: 0.5,
      fontSize: 11,
    },
  },
};

/** Focus ring for the room-code copy button. */
export const roomCodeCopyButtonStyles = {
  "&:focus-visible": { outline: "2px solid currentColor", outlineOffset: 2 },
};

/** Visually hidden live region announcing the copy-code result. */
export const roomCodeCopyStatusStyles = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};
