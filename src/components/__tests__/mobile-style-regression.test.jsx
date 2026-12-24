/**
 * Mobile responsiveness regression guards split out of
 * style-regression.test.jsx when the audit describes (#66-#71) pushed it
 * past the 250-line ceiling.
 */
import { cameraStageStyles } from "../../theme/styles/cameraStage.js";
import { photoControlsPanelStyles } from "../../theme/styles/photoControls.js";
import { videoPreviewStyles } from "../../theme/styles/videoPreview.js";
import {
  homeHeroStyles,
  homeShellStyles,
} from "../../theme/styles/homeTemplate.js";
import { joinActionsGridStyles } from "../../theme/styles/joinRoomPanel.js";
import { boothShellStyles as boothAppShellStyles } from "../../theme/styles/boothShell.js";
import {
  galleryCardStyles,
  galleryImageStyles,
} from "../../theme/styles/galleryCard.js";
import { roomCodeCardStyles } from "../../theme/styles/boothIntro.js";
import { framePickerStyles } from "../../theme/styles/framePicker.js";
import { galleryPanelStyles } from "../../theme/styles/galleryPanel.js";
import {
  photoPreviewActionsStyles,
  photoPreviewDialogStyles,
  photoPreviewEditorStyles,
  photoPreviewControlsStyles,
  photoPreviewStageStyles,
} from "../../theme/styles/photoPreview.js";
import { DESIGN_UNITS } from "../../rendering/frames/units/designUnits.js";

describe("home short landscape regression", () => {
  const shortLandscape = "@media (orientation: landscape) and (max-height: 500px)";

  it("scrolls instead of clipping the hero on wide short landscape phones", () => {
    expect(homeShellStyles[shortLandscape]).toMatchObject({
      overflow: "visible",
      minHeight: "100svh",
    });
    expect(homeHeroStyles[shortLandscape]).toMatchObject({
      display: "flex",
      flexDirection: "column",
    });
  });

  it("switches home phone layout at the booth 640px step, not 680px", () => {
    expect(homeHeroStyles["@media (max-width: 640px)"]).toMatchObject({
      display: "flex",
    });
    expect(homeHeroStyles["@media (max-width: 680px)"]).toBeUndefined();
    expect(joinActionsGridStyles["@media (min-width: 641px)"]).toMatchObject({
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    });
  });
});

describe("safe-area padding regression", () => {
  it("adds booth insets to the base padding instead of replacing it", () => {
    const phone = boothAppShellStyles["@media (max-width: 640px)"];
    expect(phone.paddingRight).toContain("clamp(12px, 2vw, 28px)");
    expect(phone.paddingRight).toContain("env(safe-area-inset-right");
    expect(phone.paddingLeft).toContain("env(safe-area-inset-left");
    expect(phone.paddingBottom).toContain("10px");
    expect(phone.paddingBottom).toContain("env(safe-area-inset-bottom");
    expect(phone.paddingTop).toContain("env(safe-area-inset-top");
  });

  it("floors home gutters at the side insets on phone ranges", () => {
    const phone = homeShellStyles["@media (max-width: 640px)"];
    expect(phone.paddingTop).toContain("env(safe-area-inset-top");
    expect(phone.paddingRight).toContain("env(safe-area-inset-right");
    expect(phone.paddingLeft).toContain("max(clamp(16px, 5vw, 24px)");
    const shortLandscape =
      homeShellStyles["@media (orientation: landscape) and (max-height: 500px)"];
    expect(shortLandscape.paddingRight).toContain("env(safe-area-inset-right");
  });
});

describe("gallery thumbnail aspect regression", () => {
  it("gives every card the same fixed stage, sized like the 2x2 canvas", () => {
    const { width, height } = DESIGN_UNITS["grid-2x2"];
    expect(galleryCardStyles.stage.aspectRatio).toBe(`${width} / ${height}`);
    // The photo letterboxes inside the stage at its own aspect, uncropped,
    // for every layout — including unknown/legacy ones.
    for (const layout of [...Object.keys(DESIGN_UNITS), "unknown-layout", undefined]) {
      expect(galleryImageStyles(layout)).toMatchObject({
        maxWidth: "100%",
        maxHeight: "100%",
        objectFit: "contain",
      });
    }
  });
});

describe("mobile polish nits regression", () => {
  const phone = "@media (max-width: 640px)";
  const shortLandscape = "@media (orientation: landscape) and (max-height: 500px)";
  const compact =
    "@media (max-width: 640px), (orientation: landscape) and (max-height: 500px)";

  it("keeps phone touch targets at least 44px tall", () => {
    expect(roomCodeCardStyles[phone]["& .MuiButton-root"].minHeight).toBe(44);
    expect(
      roomCodeCardStyles[shortLandscape]["& .MuiButton-root"].minHeight,
    ).toBe(44);
    expect(
      photoControlsPanelStyles[shortLandscape]["& .MuiButton-root"].minHeight,
    ).toBe(44);
  });

  it("keeps the compact stage label at a readable size", () => {
    expect(cameraStageStyles.stageLabel[compact].fontSize).toBe(10);
  });

  it("lets the preview sheet own phone scrolling and the gallery header stick", () => {
    expect(framePickerStyles.optionsGrid[phone]).toMatchObject({
      maxHeight: "none",
      overflowY: "visible",
    });
    expect(galleryPanelStyles.header[phone]).toMatchObject({
      position: "sticky",
    });
  });

  it("splits the host preview only on desktop widths", () => {
    const desktop = "@media (min-width: 1025px)";
    const paper =
      photoPreviewDialogStyles[desktop][
        "&[data-customize='true'] .MuiDialog-paper"
      ];
    expect(paper).toMatchObject({
      maxWidth: 1180,
      alignContent: "start",
      backgroundColor: "#201c2a",
      borderRadius: "24px",
    });

    const split = photoPreviewEditorStyles[desktop]["&[data-split='true']"];
    expect(split.gridTemplateColumns).toContain("minmax(360px");
    // Fixed stage for every layout: same height, picture centred inside.
    expect(split["& [data-photo]"]).toMatchObject({
      position: "sticky",
      gridColumn: 1,
      gridRow: 1,
      alignSelf: "start",
      height: "calc(100dvh - 190px)",
      borderRadius: "20px",
    });
    expect(photoPreviewStageStyles).toMatchObject({
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      height: "min(36dvh, 390px)",
    });
    expect(split["& [data-controls]"]).toMatchObject({ gridColumn: 2, gridRow: 1 });
    expect(split["& [data-event='true']"]).toMatchObject({ width: "100%" });
    // Caption/actions flow inside the controls column (not separate grid
    // rows), so the tall photo's span cannot push them down the column.
    expect(split["& [data-controls]"]).toMatchObject({ alignSelf: "stretch" });
    expect(photoPreviewControlsStyles[desktop]["& [data-actions='true']"]).toMatchObject({
      justifyContent: "flex-start",
      mt: "auto",
    });
  });

  it("keeps preview actions in flow on phones instead of floating sticky", () => {
    expect(photoPreviewActionsStyles[phone].position).toBeUndefined();
    expect(photoPreviewActionsStyles[phone].flexDirection).toBe("column");
  });

  it("ellipsises long participant names inside tile labels", () => {
    expect(videoPreviewStyles.labelText).toMatchObject({
      textOverflow: "ellipsis",
      minWidth: 0,
    });
  });
});
