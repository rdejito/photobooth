import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { getFrameLabel, getLayoutLabel } from "../../lib/utils.js";
import { galleryButtonStyles } from "../../theme/styles/galleryPanel.js";
import {
  galleryCardStyles,
  galleryImageStyles,
} from "../../theme/styles/galleryCard.js";

/**
 * GalleryCard — a single saved snapshot: the image, its frame/layout/time meta
 * and the Download / Remove actions.
 *
 * @param {object} props
 * @param {object} props.photo - A gallery entry (`dataUrl`, `takenAt`, ...).
 * @param {(photo: object) => void} props.onDownload - Download handler.
 * @param {(id: string) => void} props.onDelete - Delete handler.
 * @param {(photo: object) => void} [props.onView] - Opens the full-size viewer.
 */
export default function GalleryCard({ photo, onDownload, onDelete, onView }) {
  return (
    <Box component="article" sx={galleryCardStyles.card}>
      <ButtonBase
        type="button"
        onClick={() => onView?.(photo)}
        aria-label={`View photo from ${photo.takenAt}`}
        sx={{
          display: "block",
          width: "100%",
          borderRadius: "7px",
          cursor: "zoom-in",
          "& img": { transition: "transform 160ms ease, filter 160ms ease" },
          "&:hover img": { transform: "scale(1.02)", filter: "brightness(1.06)" },
          "&:focus-visible": { outline: "2px solid #f4c66d", outlineOffset: 2 },
          "@media (prefers-reduced-motion: reduce)": {
            "& img": { transition: "none" },
            "&:hover img": { transform: "none" },
          },
        }}
      >
        <Box
          component="img"
          src={photo.dataUrl}
          alt=""
          sx={galleryImageStyles(photo.layout)}
        />
      </ButtonBase>
      <Box sx={galleryCardStyles.meta}>
        <Typography component="strong" sx={galleryCardStyles.frameLabel}>
          {getFrameLabel(photo.frame)}
        </Typography>
        <Typography component="small" sx={galleryCardStyles.layoutLabel}>
          {getLayoutLabel(photo.layout || "single-horizontal")}
        </Typography>
        <Typography component="time" sx={galleryCardStyles.timeLabel}>
          {photo.takenAt}
        </Typography>
      </Box>
      <Box sx={galleryCardStyles.actions}>
        <Button
          type="button"
          onClick={() => onDownload(photo)}
          aria-label={`Download photo from ${photo.takenAt}`}
          variant="contained"
          sx={{ ...galleryButtonStyles, ...galleryCardStyles.downloadButton }}
        >
          Download
        </Button>
        <Button
          type="button"
          onClick={() => onDelete(photo.id)}
          aria-label={`Delete photo from ${photo.takenAt}`}
          variant="text"
          sx={{ ...galleryButtonStyles, ...galleryCardStyles.removeButton }}
        >
          Remove
        </Button>
      </Box>
    </Box>
  );
}