import fs from "node:fs/promises";
import {
  actionButtonBaseStyles,
  actionButtonVariants,
} from "../../theme/styles/actionButton.js";
import { flashOverlayStyles } from "../../theme/styles/flashOverlay.js";
import { optionButtonStyles } from "../../theme/styles/pickerOptionButton.js";
import { cameraStageStyles } from "../../theme/styles/cameraStage.js";
import { boothWorkspaceStyles } from "../../theme/styles/boothTemplate.js";
import { photoControlsPanelStyles } from "../../theme/styles/photoControls.js";
import { videoPreviewStyles } from "../../theme/styles/videoPreview.js";
import {
  homeHeroStyles,
  homeShellStyles,
} from "../../theme/styles/homeTemplate.js";
import { joinActionsGridStyles } from "../../theme/styles/joinRoomPanel.js";
import { boothShellStyles as boothAppShellStyles } from "../../theme/styles/boothShell.js";
import { galleryImageStyles } from "../../theme/styles/galleryCard.js";
import { DESIGN_UNITS } from "../../rendering/frames/units/designUnits.js";

describe("MUI setup docs and build coverage", () => {
  it("documents MUI/Emotion and retains the developer build instructions", async () => {
    const md = await fs.readFile(`${process.cwd()}/README.md`, "utf8");

    expect(md).toMatch(/\bMUI\b/i);
    expect(md).toMatch(/Emotion/i);
    expect(md).toMatch(/npm install/i);
    expect(md).toMatch(/npm run dev/i);
    expect(md).toMatch(/npm run build/i);
    expect(md).toMatch(/npm run preview/i);
  });
});

describe("camera stage breakpoint regression", () => {
  const { stage, videoGroup } = cameraStageStyles;

  it("uses centred equal tracks so rows cannot fit more tiles than scored", () => {
    expect(videoGroup.display).toBe("grid");
    expect(videoGroup.flexWrap).toBeUndefined();
    expect(videoGroup.justifyItems).toBe("center");
    expect(videoGroup.alignItems).toBe("center");
    expect(videoGroup.alignContent).toBe("center");
    expect(videoGroup.justifyContent).toBe("center");
    expect(videoGroup.minWidth).toBe(0);
    expect(videoGroup.minHeight).toBe(0);
  });

  it("keeps each tile at its computed size inside its grid track", () => {
    const tile = videoPreviewStyles.tile;
    expect(tile.width).toBe("100%");
    expect(tile.minWidth).toBe(0);
    expect(tile.minHeight).toBe(0);
  });

  it("tightens the stage gap and padding from desktop to phone", () => {
    expect(videoGroup.gap).toBe(1.5);
    expect(videoGroup["@media (min-width: 641px) and (max-width: 1024px)"]).toEqual({
      gap: 1.25,
    });
    expect(videoGroup["@media (max-width: 640px)"]).toEqual({ gap: 0.75 });
    expect(videoGroup["@media (max-width: 380px)"]).toEqual({ gap: 0.5 });

    expect(stage["@media (min-width: 641px) and (max-width: 1024px)"]).toMatchObject({
      p: 1.375,
    });
    expect(stage["@media (max-width: 640px)"]).toMatchObject({ p: 1.125 });
  });

  it("adapts the stage gap and padding to very large and very small viewports", () => {
    expect(videoGroup["@media (min-width: 1600px)"]).toEqual({ gap: 2 });
    expect(
      videoGroup["@media (max-width: 360px) and (orientation: portrait)"],
    ).toEqual({ gap: 0.375, "--tile-max-height": "52dvh" });

    expect(stage["@media (min-width: 1600px)"]).toEqual({ p: 1.75 });
    expect(stage["@media (max-width: 360px) and (orientation: portrait)"]).toEqual({
      p: 1,
    });
  });

  it("hugs the tile grid on portrait phones instead of stretching over dead bands", () => {
    const portrait = "@media (max-width: 640px) and (orientation: portrait)";
    const tiny = "@media (max-width: 360px) and (orientation: portrait)";

    expect(stage[portrait]).toMatchObject({ alignSelf: "start" });
    expect(videoGroup[portrait]).toMatchObject({
      flex: "none",
      "--tile-max-height": "42dvh",
    });
    expect(videoGroup[tiny]).toMatchObject({ "--tile-max-height": "52dvh" });
  });

  it("keeps name labels inside narrow mixed-ratio tiles", () => {
    const label = videoPreviewStyles.label;
    expect(label.maxWidth).toBe("calc(100% - 22px)");
    expect(label["@media (max-width: 640px)"].maxWidth).toBe("calc(100% - 10px)");
  });
});

describe("booth workspace mobile regression", () => {
  it("keeps portrait phones in one column with the stage taking leftover height", () => {
    expect(boothWorkspaceStyles["@media (max-width: 380px)"]).toBeUndefined();
    const portrait =
      boothWorkspaceStyles["@media (max-width: 640px) and (orientation: portrait)"];

    expect(portrait).toMatchObject({
      gridTemplateRows: "minmax(0, 1fr) auto auto",
      gap: 0.75,
    });
    expect(portrait.gridTemplateColumns).toBeUndefined();
  });

  it("moves the controls into a right-hand rail only on short landscape", () => {
    expect(
      boothWorkspaceStyles[
        "@media (orientation: landscape) and (max-height: 500px)"
      ].gridTemplateColumns,
    ).toBe("minmax(0, 1fr) 168px");
  });
});

describe("booth button theme regression", () => {
  it("keeps secondary buttons on the dark theme instead of white", () => {
    expect(actionButtonVariants.secondary.sx.backgroundColor).toBe(
      "rgba(255,255,255,0.06)",
    );
    expect(actionButtonVariants.secondary.sx.color).toBe("#fffaf7");
  });

  it("gives leave booth a destructive outline", () => {
    expect(actionButtonVariants.quiet.variant).toBe("outlined");
    expect(actionButtonVariants.quiet.sx.color).toBe("#e5736b");
  });

  it("never lets a dock label wrap beside its icon", () => {
    expect(photoControlsPanelStyles["& .MuiButton-root"].whiteSpace).toBe("nowrap");
  });
});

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
  it("matches each layout's design canvas aspect instead of forcing 4:3", () => {
    for (const [layout, { width, height }] of Object.entries(DESIGN_UNITS)) {
      expect(galleryImageStyles(layout).aspectRatio).toBe(`${width} / ${height}`);
    }
    expect(galleryImageStyles("unknown-layout").aspectRatio).toBe("4 / 3");
    expect(galleryImageStyles().aspectRatio).toBe(
      galleryImageStyles("single-horizontal").aspectRatio,
    );
  });
});

describe("reduced motion and focus visibility", () => {
  const reduceMotion = "@media (prefers-reduced-motion: reduce)";

  it("disables transitions under prefers-reduced-motion", () => {
    expect(flashOverlayStyles[reduceMotion].transition).toBe("none");
    expect(actionButtonBaseStyles[reduceMotion].transition).toBe("none");
    const picker = optionButtonStyles(false, false);
    expect(picker[reduceMotion].transition).toBe("none");
    expect(picker[reduceMotion]["&:hover"].transform).toBe("none");
  });

  it("gives shared buttons a visible focus ring", () => {
    const ring = { outline: "2px solid currentColor", outlineOffset: 2 };
    expect(actionButtonBaseStyles["&:focus-visible"]).toEqual(ring);
    expect(optionButtonStyles(false, false)["&:focus-visible"]).toEqual(ring);
  });
});