import { PHONE } from "../breakpoints.js";

/**
 * MUI styles for the snapshot viewer (SnapshotViewer): the dialog chrome over
 * the gallery, the fixed-size stage the photo is centred in, and its meta /
 * action row. The stage never changes size between photos — every layout's
 * output is centred inside the same box.
 */
export const snapshotViewerDialogStyles = {
  "& .MuiBackdrop-root": {
    backgroundColor: "rgba(16,14,23,0.92)",
    backdropFilter: "blur(10px)",
  },
  "& .MuiDialog-paper": {
    width: "min(880px, calc(100% - 28px))",
    maxHeight: "calc(100% - 28px)",
    m: 1.75,
    overflow: "auto",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "16px",
    backgroundColor: "rgba(30,27,40,0.98)",
    color: "#fffaf7",
  },
  [PHONE]: {
    "& .MuiDialog-paper": {
      width: "calc(100% - 24px)",
      maxHeight: "calc(100% - 24px)",
      m: 1.5,
      borderRadius: "16px",
    },
  },
};

export const snapshotViewerStyles = {
  stage: {
    // Flex centering: a grid item's percentage max-height resolves against
    // an auto row (indefinite) and tall vertical photos overflow the stage.
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 0,
    width: "100%",
    height: "min(58dvh, 560px)",
    p: 2,
    boxSizing: "border-box",
    borderRadius: "11px",
    backgroundColor: "rgba(10,9,16,0.35)",
    [PHONE]: { height: "46dvh", p: 1.25 },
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
    border: "1px solid rgba(255,255,255,0.16)",
    borderRadius: "7px",
  },
  meta: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 1.5,
    px: 0.25,
    pt: 1.5,
  },
  frameLabel: {
    color: "rgba(255,250,247,0.88)",
    fontSize: 13,
    fontWeight: 600,
    [PHONE]: { fontSize: 14 },
  },
  detailLabel: {
    color: "rgba(255,250,247,0.52)",
    fontSize: 11,
    whiteSpace: "nowrap",
    [PHONE]: { fontSize: 12 },
  },
  actions: {
    display: "flex",
    gap: 1,
    mt: 1.75,
    [PHONE]: { flexDirection: "column" },
  },
};
