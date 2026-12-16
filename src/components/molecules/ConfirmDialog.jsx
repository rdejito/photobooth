import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";

/**
 * ConfirmDialog — a small modal confirm for destructive actions (deleting a
 * saved snapshot, discarding an unsaved photo). Replaces native
 * `window.confirm` so the prompt is styled, focus-trapped, and announced
 * like every other dialog in the app.
 *
 * @param {object} props
 * @param {boolean} props.open - Whether the dialog is showing.
 * @param {string} props.title - Heading naming the action.
 * @param {string} props.body - Supporting explanation text.
 * @param {string} props.confirmLabel - Label for the destructive action.
 * @param {() => void} props.onConfirm - Runs the destructive action.
 * @param {() => void} props.onCancel - Dismisses without acting.
 */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-body"
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id="confirm-dialog-body">{body}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" color="error" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
