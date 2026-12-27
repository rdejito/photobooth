import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import BoothHeader from "../components/organisms/BoothHeader.jsx";
import BoothIntro from "../components/organisms/BoothIntro.jsx";
import CameraStage from "../components/organisms/CameraStage.jsx";
import PhotoControls from "../components/organisms/PhotoControls.jsx";
import PhotoCustomizePanel from "../components/organisms/PhotoCustomizePanel.jsx";
import PhotoPreview from "../components/organisms/PhotoPreview.jsx";
import GalleryDialog from "../components/organisms/GalleryDialog.jsx";
import { downloadDataUrl, littleMomentsFilename } from "../lib/download.js";
import {
  boothShellStyles,
  boothSideStyles,
  boothWorkspaceStyles,
} from "../theme/styles/boothTemplate.js";

/**
 * BoothTemplate — the complete in-room screen layout: header, intro band,
 * camera stage, control bar, host customization, the photo preview and the
 * snapshots dialog. This is the largest composition in the app; every section
 * is an organism/molecule so each part stays under the line budget and is
 * individually reusable.
 *
 * All room/capture state flows in from the page via props — the template owns
 * only the ephemeral copy-code status and the download naming.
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
export default function BoothTemplate({
  participants,
  participantVideosRef,
  canvasRef,
  roomCode,
  connected,
  isHost,
  cameraEnabled,
  toggleCamera,
  canCapture,
  callStatus,
  frame,
  setFrame,
  layout,
  setLayout,
  eventName,
  setEventName,
  countdown,
  shotNumber,
  totalShots,
  showPreview,
  canCustomizePreview,
  photoPending,
  photoDataUrl,
  galleryStatus,
  takePhoto,
  savePhoto,
  leaveRoom,
  hidePreview,
  gallery,
  showGallery,
  setShowGallery,
  deletePhoto,
}) {
  const [copyStatus, setCopyStatus] = useState("");

  // A stale "Copied"/failure label must not survive into a different room,
  // and neither must a clipboard write that was still pending when the room
  // changed: the completion is ignored unless its code is still current.
  const currentRoomCodeRef = useRef(roomCode);
  useEffect(() => {
    currentRoomCodeRef.current = roomCode;
    setCopyStatus("");
  }, [roomCode]);

  // Clipboard copy needs a status line on success or failure. Each result
  // is announced by clearing the status first and setting it next frame, so
  // a repeated identical result (Copied again) still mutates the live region.
  const copyRoomCode = async () => {
    const requestedCode = roomCode;
    const announce = (text) => {
      if (currentRoomCodeRef.current !== requestedCode) return;
      setCopyStatus("");
      requestAnimationFrame(() => {
        if (currentRoomCodeRef.current === requestedCode) setCopyStatus(text);
      });
    };
    try {
      await navigator.clipboard.writeText(requestedCode);
      announce("Copied");
    } catch {
      announce("Copy failed — select the code and copy it manually.");
    }
  };

  // Gallery downloads use the app-wide naming so files never collide.
  const downloadPhoto = (photo) => {
    downloadDataUrl(photo.dataUrl, littleMomentsFilename(photo.id));
  };

  return (
    <Box component="section" className="room-shell" sx={boothShellStyles}>
      <BoothHeader connected={connected} participantCount={participants.length} />
      <Box sx={boothWorkspaceStyles}>
        <CameraStage
          participants={participants}
          participantVideosRef={participantVideosRef}
          connected={connected}
          callStatus={callStatus}
          countdown={countdown}
          shotNumber={shotNumber}
          totalShots={totalShots}
          layout={layout}
          frame={frame}
        />
        <Box sx={boothSideStyles}>
          <BoothIntro
            connected={connected}
            roomCode={roomCode}
            copyStatus={copyStatus}
            onCopy={copyRoomCode}
          />
          <PhotoControls
            isHost={isHost}
            cameraEnabled={cameraEnabled}
            toggleCamera={toggleCamera}
            capturing={countdown !== null || shotNumber > 0 || photoPending}
            canCapture={canCapture}
            participantCount={participants.length}
            takePhoto={takePhoto}
            leaveRoom={leaveRoom}
            galleryCount={gallery.length}
            toggleGallery={() => setShowGallery((visible) => !visible)}
          />
          {canCustomizePreview && !showPreview && (
            <PhotoCustomizePanel
              frame={frame}
              setFrame={setFrame}
              layout={layout}
              setLayout={setLayout}
            />
          )}
        </Box>
      </Box>
      <PhotoPreview
        canvasRef={canvasRef}
        imageData={photoDataUrl}
        visible={showPreview}
        canCustomize={canCustomizePreview}
        photoPending={photoPending}
        frame={frame}
        setFrame={setFrame}
        layout={layout}
        setLayout={setLayout}
        eventName={eventName}
        setEventName={setEventName}
        savePhoto={savePhoto}
        hidePreview={hidePreview}
        galleryStatus={galleryStatus}
      />
      <GalleryDialog
        open={showGallery}
        onClose={() => setShowGallery(false)}
        gallery={gallery}
        deletePhoto={deletePhoto}
        downloadPhoto={downloadPhoto}
      />
    </Box>
  );
}