import { DESKTOP, PHONE } from "../breakpoints.js";

/**
 * MUI styles for the photo preview dialog (PhotoPreview): the transparent
 * dialog chrome, the framed image, the optional event-name field and the
 * save/download/take-another action row. On a phone the dialog becomes a
 * full-width bottom sheet and the actions stack full-width at its end. On
 * desktop widths the host view splits (picture left sticky, choices right);
 * guests keep the centred stack at every size.
 */
export const photoPreviewEditorStyles = {
  display: "grid",
  width: "min(720px, 100%)",
  justifyItems: "center",
  gap: 1.25,
  [PHONE]: { width: "100%", gap: 1.125 },
  [DESKTOP]: {
    "&[data-split='true']": {
      gridTemplateColumns: "minmax(0, 1.05fr) minmax(360px, 0.95fr)",
      justifyItems: "stretch",
      alignItems: "start",
      width: "100%",
      gap: 3.5,
      p: 3.5,
      boxSizing: "border-box",
      // Fixed-size matte stage pinned to the top of its column while the
      // choices column scrolls beside it: the same viewport-height box for
      // every layout, with the picture centred inside it, so switching
      // frames/layouts never resizes the preview area.
      "& [data-photo]": {
        gridColumn: 1,
        gridRow: 1,
        position: "sticky",
        top: "28px",
        alignSelf: "start",
        justifySelf: "stretch",
        boxSizing: "border-box",
        height: "calc(100dvh - 190px)",
        p: "20px",
        backgroundColor: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.09)",
        borderRadius: "20px",
      },
      "& [data-controls]": {
        gridColumn: 2,
        gridRow: 1,
        minWidth: 0,
        alignSelf: "stretch",
      },
      "& [data-event='true']": { width: "100%" },
    },
  },
};

/**
 * The host's choice stack (frame, layout, event name). Invisible (contents)
 * in the stacked phone/guest layout so the grid gap above still spaces its
 * children; a real left-aligned column in the desktop split.
 */
export const photoPreviewControlsStyles = {
  display: "contents",
  [DESKTOP]: {
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2.5,
    textAlign: "left",
    "& [data-caption='true']": { textAlign: "left" },
    // Pinned to the column's bottom edge (the column stretches to the row
    // height beside the photo), so the actions sit at the same place for
    // every frame/layout instead of drifting with the photo's height.
    "& [data-actions='true']": { justifyContent: "flex-start", mt: "auto" },
  },
};

/**
 * Fixed-size stage the finished photo sits in (stacked layout): the box
 * never changes size when the layout/frame changes — the picture is
 * centred inside it at whatever aspect the layout produces.
 */
export const photoPreviewStageStyles = {
  // Flex (not grid placeItems): the image's percentage max-height must
  // resolve against this box's definite height — against an auto-sized
  // grid row it resolves to nothing and tall vertical frames overflow.
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 0,
  width: "100%",
  height: "min(36dvh, 390px)",
  [PHONE]: { height: "32dvh" },
};

export const photoPreviewImageStyles = {
  display: "block",
  boxSizing: "border-box",
  minWidth: 0,
  minHeight: 0,
  maxWidth: "100%",
  maxHeight: "100%",
  width: "auto",
  height: "auto",
  mx: "auto",
  border: "5px solid #fffaf7",
  borderRadius: "13px",
  boxShadow: "0 22px 60px rgba(0,0,0,0.35)",
  [PHONE]: {
    borderWidth: 4,
    borderRadius: "10px",
  },
};

export const photoPreviewDialogStyles = {
  "& .MuiBackdrop-root": {
    backgroundColor: "rgba(16,14,23,0.93)",
    backdropFilter: "blur(12px)",
  },
  "& .MuiDialog-paper": {
    display: "grid",
    width: "min(720px, calc(100% - 40px))",
    maxWidth: 720,
    maxHeight: "calc(100% - 40px)",
    alignContent: "center",
    justifyItems: "center",
    m: "20px",
    overflow: "auto",
    backgroundColor: "transparent",
    boxShadow: "none",
  },
  [PHONE]: {
    "& .MuiDialog-container": { alignItems: "flex-end" },
    "& .MuiDialog-paper": {
      width: "100%",
      maxWidth: "100%",
      maxHeight: "94dvh",
      alignContent: "start",
      justifyItems: "stretch",
      m: 0,
      px: 1.75,
      pt: 1.5,
      pb: "calc(10px + env(safe-area-inset-bottom, 0px))",
      overflowY: "auto",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: "20px 20px 0 0",
      backgroundColor: "#201c2a",
      boxShadow: "0 -18px 50px rgba(0,0,0,0.4)",
    },
  },
  // Wide host split (data-customize only set for the host): a solid editor
  // panel like the phone sheet, widened, with the sticky picture pinned
  // while the choices column scrolls. Guests keep the centred stack above.
  [DESKTOP]: {
    "&[data-customize='true'] .MuiDialog-paper": {
      width: "min(1180px, calc(100% - 48px))",
      maxWidth: 1180,
      maxHeight: "calc(100% - 48px)",
      m: "24px",
      alignContent: "start",
      justifyItems: "stretch",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: "24px",
      backgroundColor: "#201c2a",
      boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
    },
  },
};

/** Screen-reader-only heading that gives the dialog its accessible name. */
export const photoPreviewTitleStyles = {
  position: "absolute",
  width: "1px",
  height: "1px",
  m: "-1px",
  p: 0,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
};

export const photoPreviewContentStyles = {
  display: "grid",
  justifyItems: "center",
  p: 0,
  overflow: "visible",
  [PHONE]: { justifyItems: "stretch" },
};

export const photoPreviewEventFieldStyles = {
  width: "min(320px, 100%)",
  "& .MuiInputBase-root": {
    borderRadius: "11px",
    backgroundColor: "rgba(255,255,255,0.05)",
    color: "#fffaf7",
    fontSize: 12,
  },
  "& .MuiInputLabel-root": { color: "rgba(255,250,247,0.6)", fontSize: 12 },
  "& .MuiInputLabel-root.Mui-focused": { color: "#e9b69a" },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(255,255,255,0.14)" },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(233,167,127,0.45)" },
  "& .MuiInputBase-input::placeholder": { color: "rgba(255,250,247,0.35)", opacity: 1 },
  [PHONE]: {
    width: "100%",
    // 16px keeps iOS Safari from zooming the sheet when the field focuses.
    "& .MuiInputBase-root": { fontSize: 16, minHeight: 48 },
    "& .MuiInputLabel-root": { fontSize: 14 },
  },
};

export const photoPreviewActionsStyles = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: 1,
  mt: 0.25,
  // In flow at the end of the sheet: a sticky bar floated over the pickers
  // while scrolling (inset from the sheet edges, caption sliding under it)
  // and read as broken rather than docked.
  [PHONE]: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 0.75,
    pt: 1,
    pb: 0.25,
    mt: 0,
    "& .MuiButton-root": { minHeight: 48, fontSize: 14 },
  },
};

export const photoPreviewCaptionStyles = {
  mt: -0.5,
  color: "rgba(255,250,247,0.58)",
  fontSize: 10,
  lineHeight: 1.5,
  textAlign: "center",
  [PHONE]: { mt: 0, fontSize: 11 },
};
