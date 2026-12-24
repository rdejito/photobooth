import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { getFrameLabel, getLayoutLabel } from "../../lib/utils.js";
import {
  galleryCardStyles,
  galleryImageStyles,
} from "../../theme/styles/galleryCard.js";

/**
 * GalleryCard — a single saved snapshot: the image in a fixed-size stage
 * (the same container for every layout, so cards line up in equal rows),
 * its frame/layout/time meta, and a click target that opens the viewer,
 * where Save/Delete live.
 *
 * @param {object} props
 * @param {object} props.photo - A gallery entry (`dataUrl`, `takenAt`, ...).
 * @param {(photo: object) => void} [props.onView] - Opens the full-size viewer.
 */
export default function GalleryCard({ photo, onView }) {
  return (
    <Box component="article" sx={galleryCardStyles.card}>
      <ButtonBase
        type="button"
        onClick={() => onView?.(photo)}
        aria-label={`View photo from ${photo.takenAt}`}
        sx={galleryCardStyles.viewButton}
      >
        <Box sx={galleryCardStyles.stage}>
          <Box
            component="img"
            src={photo.dataUrl}
            alt=""
            sx={galleryImageStyles(photo.layout)}
          />
        </Box>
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
    </Box>
  );
}
