/**
 * Camera acquisition for the booth: the permission-failure copy and the
 * front-facing stream request (retrying video-only if the mic is
 * unavailable). Split out of `usePeerRoom` so the hook stays focused on
 * session lifecycle.
 */

export const getCameraPermissionMessage = (error) => {
  if (!error) return "We couldn’t access your camera or microphone. Please allow camera access in your browser and try again.";

  switch (error.name) {
    case "NotAllowedError":
      return "Camera access was blocked. Please allow the camera and microphone in your browser, then try again.";
    case "NotFoundError":
      return "No camera or microphone was detected. Connect a device or check your browser settings, then try again.";
    case "NotReadableError":
      return "Your camera is already in use by another app. Close it and try again.";
    case "OverconstrainedError":
      return "Your device does not support the required camera settings. Try a different device or browser.";
    default:
      return "We couldn’t access your camera or microphone. Please make sure you’re on a secure connection and your browser has permission to use your camera.";
  }
};

/**
 * Requests a front-facing, 4:3-ish camera plus the mic, retrying video-only if
 * the mic is unavailable. A blocked camera fails both and shows the usual
 * permission message.
 */
export async function requestBoothStream() {
  const video = { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 960 } };
  try {
    return await navigator.mediaDevices.getUserMedia({ video, audio: true });
  } catch {
    return navigator.mediaDevices.getUserMedia({ video, audio: false });
  }
}
