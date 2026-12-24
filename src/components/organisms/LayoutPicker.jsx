import Box from "@mui/material/Box";
import PickerOptionButton from "../molecules/PickerOptionButton.jsx";
import { LAYOUTS } from "../../lib/constants.js";
import {
  layoutPickerStyles,
  layoutSampleBoxStyles,
  layoutSampleSlotStyles,
  layoutSampleStageStyles,
} from "../../theme/styles/layoutPicker.js";
import {
  DESIGN_UNITS,
  getSlotRects,
} from "../../rendering/frames/units/designUnits.js";

/**
 * LayoutOption — a single layout tile whose preview is a miniature of the
 * real arrangement: the layout's four photo slots drawn at their design-unit
 * positions inside a stage at the canvas's true aspect (row, column, 2×2).
 *
 * @param {object} props
 * @param {string} props.layoutKey - Layout id this tile selects.
 * @param {string} props.label - Accessible and visible tile label.
 * @param {boolean} props.selected - Whether this layout is current.
 * @param {(key: string) => void} props.onSelect - Select handler.
 * @param {boolean} props.compact - Compact (preview-dock) presentation.
 */
function LayoutOption({ layoutKey, label, selected, onSelect, compact }) {
  const units = DESIGN_UNITS[layoutKey];
  return (
    <PickerOptionButton
      selected={selected}
      onClick={() => onSelect(layoutKey)}
      ariaLabel={label}
      label={label}
      compact={compact}
      previewSx={{ ...layoutSampleBoxStyles(compact), ...layoutPickerStyles.previewBox }}
    >
      <Box sx={layoutSampleStageStyles(layoutKey, units, selected)}>
        {getSlotRects(layoutKey).map((rect, slot) => (
          <Box key={slot} sx={layoutSampleSlotStyles(rect, units)} />
        ))}
      </Box>
    </PickerOptionButton>
  );
}

/**
 * LayoutPicker — the host's layout chooser (single horizontal / single
 * vertical / 2x2 grid), identical to FramePicker's shell via
 * PickerOptionButton.
 *
 * @param {object} props
 * @param {string} props.layout - Currently selected layout key.
 * @param {(key: string) => void} props.setLayout - Selects a layout.
 * @param {boolean} [props.compact] - Smaller tiles for the preview dialog.
 */
export default function LayoutPicker({ layout, setLayout, compact = false }) {
  return (
    <Box component="fieldset" sx={layoutPickerStyles.fieldset}>
      <Box component="legend">Pick a photo layout</Box>
      <Box
        sx={{
          ...layoutPickerStyles.options,
          ...(compact ? layoutPickerStyles.compactOptions : {}),
        }}
      >
        {LAYOUTS.map(({ key, label }) => (
          <LayoutOption
            key={key}
            layoutKey={key}
            label={label}
            selected={layout === key}
            onSelect={setLayout}
            compact={compact}
          />
        ))}
      </Box>
    </Box>
  );
}