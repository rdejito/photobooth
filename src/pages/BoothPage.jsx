import BoothTemplate from "../templates/BoothTemplate.jsx";

/**
 * BoothPage — the in-room photobooth screen.
 *
 * Thin page shell over BoothTemplate. All the room/capture wiring originates in
 * App and flows down through this page as props; keeping the page stateless
 * means the whole booth layout can be tested and reused independently.
 *
 * @param {object} props
 * @param {Array} props.participants - Room participants shown as tiles.
 * @param {React.RefObject} props.participantVideosRef - Map ref of live video elements.
 * @param {React.RefObject} props.canvasRef - Hidden composition canvas ref.
 * @param {string} props.roomCode - Current room code.
 * @param {boolean} props.connected - Whether any guest is connected.
 * @param {boolean} props.isHost - Whether this client hosts the room.
 * @param {boolean} props.cameraEnabled - Whether the local camera is on.
 * @param {() => void} props.toggleCamera - Toggles the local camera.
 * @param {boolean} props.canCapture - Whether a burst may start now.
 * @param {string} props.callStatus - Status/error line for the stage.
 * @param {string} props.frame - Selected frame key.
 * @param {(frame: string) => void} props.setFrame - Selects a frame.
 * @param {string} props.layout - Selected layout key.
 * @param {(layout: string) => void} props.setLayout - Selects a layout.
 * @param {string} props.eventName - Custom event name for the photo.
 * @param {(value: string) => void} props.setEventName - Updates the event name.
 * @param {number|string|null} props.countdown - Countdown value, flash moment, or null.
 * @param {number} props.shotNumber - Current burst shot number.
 * @param {number} props.totalShots - Total burst length.
 * @param {boolean} props.showPreview - Whether the preview dialog is open.
 * @param {boolean} props.canCustomizePreview - Whether frame/layout may change.
 * @param {boolean} props.photoPending - Whether a composed photo is pending.
 * @param {string} props.photoDataUrl - Composed photo data URL, or "".
 * @param {string} props.galleryStatus - Gallery storage status line.
 * @param {() => void} props.takePhoto - Starts a four-shot burst.
 * @param {() => void} props.savePhoto - Saves the preview to the gallery.
 * @param {() => void} props.leaveRoom - Leaves the booth.
 * @param {() => void} props.hidePreview - Dismisses the preview dialog.
 * @param {Array} props.gallery - Saved snapshot entries.
 * @param {boolean} props.showGallery - Whether the snapshots dialog is open.
 * @param {(show: boolean) => void} props.setShowGallery - Opens/closes the dialog.
 * @param {(id: string) => void} props.deletePhoto - Deletes a saved snapshot.
 */
export default function BoothPage(props) {
  return <BoothTemplate {...props} />;
}