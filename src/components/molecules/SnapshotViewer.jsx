import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import { getFrameLabel, getLayoutLabel } from "../../lib/utils.js";
import { galleryButtonStyles } from "../../theme/styles/galleryPanel.js";
import {
  snapshotViewerDialogStyles,
  snapshotViewerStyles,
} from "../../theme/styles/snapshotViewer.js";

/**
 * SnapshotViewer — the full view of one saved snapshot, opened by clicking
 * its card: the photo centred in a fixed-size stage, its frame/layout/time
 * meta, and Save (download) / Delete actions.
 *
 * @param {object} props
 * @param {object|null} props.photo - The snapshot to show, or null when closed.
 * @param {() => void} props.onClose - Dismisses the viewer.
 * @param {(photo: object) => void} props.onDownload - Saves (downloads) the photo.
 * @param {(photo: object) => void} props.onDelete - Deletes the photo (caller confirms).
 */
export default function SnapshotViewer({ photo, onClose, onDownload, onDelete }) {
  return (
    <Dialog
      open={photo !== null}
      onClose={onClose}
      aria-labelledby="snapshot-view-title"
      maxWidth={false}
      scroll="paper"
      sx={snapshotViewerDialogStyles}
    >
      {photo && (
        <>
          <DialogTitle id="snapshot-view-title" sx={{ p: 2, pb: 0 }}>
            {getFrameLabel(photo.frame)} snapshot
          </DialogTitle>
          <DialogContent sx={{ p: 2 }}>
            <Box sx={snapshotViewerStyles.stage}>
              <Box
                component="img"
                src={photo.dataUrl}
                alt={`Snapshot from ${photo.takenAt}`}
                sx={snapshotViewerStyles.image}
              />
            </Box>
            <Box sx={snapshotViewerStyles.meta}>
              <Typography component="strong" sx={snapshotViewerStyles.frameLabel}>
                {getFrameLabel(photo.frame)}
              </Typography>
              <Typography component="small" sx={snapshotViewerStyles.detailLabel}>
                {getLayoutLabel(photo.layout || "single-horizontal")} · {photo.takenAt}
              </Typography>
            </Box>
            <Box sx={snapshotViewerStyles.actions}>
              <Button
                type="button"
                onClick={() => onDownload(photo)}
                aria-label={`Save photo from ${photo.takenAt}`}
                variant="contained"
                sx={{
                  ...galleryButtonStyles,
                  backgroundColor: "rgba(233,167,127,0.16)",
                  color: "#f2c2a3",
                  "&:hover": { backgroundColor: "rgba(233,167,127,0.27)" },
                }}
              >
                Save photo
              </Button>
              <Button
                type="button"
                onClick={() => onDelete(photo)}
                aria-label={`Delete photo from ${photo.takenAt}`}
                variant="text"
                sx={{
                  ...galleryButtonStyles,
                  color: "rgba(255,250,247,0.62)",
                  "&:hover": { backgroundColor: "rgba(255,255,255,0.08)" },
                }}
              >
                Delete photo
              </Button>
              <Button
                type="button"
                onClick={onClose}
                aria-label="Close photo viewer"
                variant="text"
                sx={{
                  ...galleryButtonStyles,
                  color: "rgba(255,250,247,0.62)",
                  "&:hover": { backgroundColor: "rgba(255,255,255,0.08)" },
                }}
              >
                Close
              </Button>
            </Box>
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
