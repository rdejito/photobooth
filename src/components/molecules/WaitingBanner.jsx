import Box from "@mui/material/Box";
import CameraIcon from "../atoms/CameraIcon.jsx";
import {
  waitingBannerIconStyles,
  waitingBannerStatusStyles,
  waitingBannerStyles,
} from "../../theme/styles/cameraStage.js";

/**
 * WaitingBanner — the bottom pill over the stage explaining that guests have
 * not all arrived yet. The message also lives in a persistent visually
 * hidden live region (always mounted, even while empty) so the first
 * announcement is a text change rather than an insertion; the visual pill
 * is aria-hidden to avoid duplicating it.
 *
 * @param {object} props
 * @param {string} props.message - The status line to show (or a default hint).
 */
export default function WaitingBanner({ message }) {
  const text = message || "Share the photobooth code. Guests will appear here as they join.";
  return (
    <>
      <Box component="span" role="status" sx={waitingBannerStatusStyles}>
        {message}
      </Box>
      {message && (
        <Box component="div" aria-hidden="true" sx={waitingBannerStyles}>
          <Box component="span" sx={waitingBannerIconStyles}>
            <CameraIcon />
          </Box>
          <span>{text}</span>
        </Box>
      )}
    </>
  );
}