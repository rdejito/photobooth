import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import PickerOptionButton from "../molecules/PickerOptionButton.jsx";
import { FRAMES, FRAME_GROUPS } from "../../lib/constants.js";
import { getFrameThumbnail } from "../../rendering/frameThumbnail.js";
import {
  frameGroupTabsStyles,
  framePickerStyles,
  framePreviewBoxStyles,
  frameThumbnailImageStyles,
  frameThumbnailStyles,
} from "../../theme/styles/framePicker.js";

/**
 * FrameOption — a single frame tile: the live thumbnail (rendered with real
 * empty photo slots) inside a PickerOptionButton.
 *
 * @param {object} props
 * @param {string} props.frameKey - Frame id to render.
 * @param {string} props.label - Accessible and visible tile label.
 * @param {boolean} props.selected - Whether this frame is the current choice.
 * @param {(key: string) => void} props.onSelect - Selects the frame.
 * @param {boolean} props.compact - Smaller tile for the preview dialog.
 * @param {string} props.layout - Layout id the thumbnail should depict.
 */
function FrameOption({ frameKey, label, selected, onSelect, compact, layout }) {
  const [thumbnail, setThumbnail] = useState("");

  useEffect(() => {
    let active = true;
    getFrameThumbnail(frameKey, layout).then((dataUrl) => {
      if (active) setThumbnail(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [frameKey, layout]);

  return (
    <PickerOptionButton
      selected={selected}
      onClick={() => onSelect(frameKey)}
      ariaLabel={label}
      label={label}
      compact={compact}
      previewSx={{ ...frameThumbnailStyles(compact), ...framePreviewBoxStyles }}
    >
      {thumbnail ? (
        <Box component="img" src={thumbnail} alt="" sx={frameThumbnailImageStyles} />
      ) : null}
    </PickerOptionButton>
  );
}

/**
 * FramePicker — the host's frame chooser: a theme-group toggle (Classic /
 * Colour / Vintage) above a scrollable grid of frame thumbnails.
 *
 * @param {object} props
 * @param {string} props.frame - Currently selected frame key.
 * @param {(key: string) => void} props.setFrame - Selects a frame.
 * @param {boolean} [props.compact] - Smaller tiles for the preview dialog.
 * @param {string} [props.layout] - Current layout, so thumbnails match it.
 */
export default function FramePicker({
  frame,
  setFrame,
  compact = false,
  layout = "single-horizontal",
}) {
  const [activeGroup, setActiveGroup] = useState(
    () => FRAMES.find(({ key }) => key === frame)?.group || FRAME_GROUPS[0].key,
  );

  const frames = FRAMES.filter(({ group }) => group === activeGroup);

  return (
    <Box component="fieldset" sx={framePickerStyles.fieldset}>
      <Box component="legend">Pick a photo frame</Box>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={activeGroup}
        onChange={(event, next) => {
          if (next) setActiveGroup(next);
        }}
        aria-label="Frame theme group"
        sx={frameGroupTabsStyles}
      >
        {FRAME_GROUPS.map(({ key, label }) => (
          <ToggleButton key={key} type="button" value={key} aria-label={label}>
            {label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Box sx={framePickerStyles.optionsGrid}>
        {frames.map(({ key, label }) => (
          <FrameOption
            key={key}
            frameKey={key}
            label={label}
            selected={frame === key}
            onSelect={setFrame}
            compact={compact}
            layout={layout}
          />
        ))}
      </Box>
      <Typography component="p" sx={framePickerStyles.note}>
        Thumbnails show the real frame with empty photo slots.
      </Typography>
    </Box>
  );
}