/**
 * Outgoing room messages: roster, camera state, countdowns and photos.
 *
 * Split out of `PeerRoomMessaging` so that file stays the inbound router and
 * below the project's line budget. Every function takes the session first,
 * mirroring the other `PeerRoom*` helpers.
 */
import { PHOTO_SHOT_COUNT } from "../lib/constants.js";

export function sendRoster(session, connection) {
  if (connection.open) connection.send({ type: "roster", peerIds: session.members });
}

export function broadcastRoster(session) {
  // Membership-filtered like the other broadcasts: a connection that opened
  // but never successfully joined must not receive the roster (peer ids).
  for (const [peerId, connection] of session.connections) {
    if (session.members.includes(peerId)) sendRoster(session, connection);
  }
}

export function broadcastCountdown(session, value, meta = {}) {
  if (!session.isHost) return;
  for (const connection of session.connections.values()) {
    if (session.members.includes(connection.peer) && connection.open) {
      const message = {
        type: "countdown",
        value,
        total: meta.total ?? PHOTO_SHOT_COUNT,
      };
      if (Number.isInteger(meta.shot)) message.shot = meta.shot;
      connection.send(message);
    }
  }
}

export function broadcastCameraState(session, peerId, enabled) {
  if (!session.isHost) return;
  for (const [memberId, connection] of session.connections) {
    if (
      memberId !== peerId &&
      session.members.includes(memberId) &&
      connection.open
    ) {
      connection.send({ type: "camera-state", peerId, enabled });
    }
  }
}

const CAMERA_BROADCAST_INTERVAL_MS = 250;

/**
 * Broadcasts a member's latest camera state, coalescing rapid flips: at
 * most one broadcast per peer per interval, with a trailing flush of the
 * latest value. A member flipping faster than that cannot churn roster
 * publishes and rebroadcasts across the room.
 */
export function broadcastCameraStateCoalesced(session, peerId) {
  session.cameraBroadcasts ??= new Map();
  const now = Date.now();
  const entry = session.cameraBroadcasts.get(peerId);
  const value = session.cameraStates.get(peerId);
  if (!entry || now - entry.at >= CAMERA_BROADCAST_INTERVAL_MS) {
    if (entry?.timer) clearTimeout(entry.timer);
    session.cameraBroadcasts.set(peerId, { value, at: now, timer: null });
    broadcastCameraState(session, peerId, value);
    return;
  }
  if (entry.timer) clearTimeout(entry.timer);
  entry.timer = setTimeout(() => {
    const current = session.cameraBroadcasts.get(peerId);
    if (!current) return;
    current.timer = null;
    // Always deliver the latest value: a member who joined mid-window got a
    // snapshot of it, which can differ from the last coalesced broadcast.
    current.value = session.cameraStates.get(peerId);
    current.at = Date.now();
    broadcastCameraState(session, peerId, current.value);
  }, CAMERA_BROADCAST_INTERVAL_MS - (now - entry.at));
}

/** Drops a peer's coalescing state and its pending trailing timer. */
export function clearCameraBroadcast(session, peerId) {
  const entry = session.cameraBroadcasts?.get(peerId);
  if (entry?.timer) clearTimeout(entry.timer);
  session.cameraBroadcasts?.delete(peerId);
}

export function sendCameraStates(session, connection) {
  if (!session.isHost || !connection.open) return;
  for (const peerId of session.members) {
    connection.send({
      type: "camera-state",
      peerId,
      enabled: session.cameraStates.get(peerId) ?? true,
    });
  }
}

export function sendPhotoToMembers(session, photo, exceptPeer = null) {
  for (const [peerId, connection] of session.connections) {
    if (
      session.members.includes(peerId) &&
      peerId !== exceptPeer &&
      connection.open
    ) {
      try {
        session.photoTransfer.send(connection, photo);
      } catch (error) {
        console.error(`Could not share the photo with ${peerId}:`, error);
        session.onStatus("Photo saved here, but could not be shared with everyone.");
      }
    }
  }
}

export function broadcastPhoto(session, photo) {
  // A clear dismisses the host's unsaved preview on guests. Only the host can
  // send one; guests ignore another guest's attempt.
  if (photo?.cleared) {
    if (!session.isHost || typeof photo.captureId !== "string") return;
    for (const [peerId, connection] of session.connections) {
      if (session.members.includes(peerId) && connection.open) {
        connection.send({ type: "photo-cleared", captureId: photo.captureId });
      }
    }
    return;
  }
  try {
    if (session.isHost) {
      sendPhotoToMembers(session, photo);
      return;
    }
    const hostConnection = session.connections.get(session.roomHostId);
    if (hostConnection?.open) session.photoTransfer.send(hostConnection, photo);
    else session.onStatus("Photo was captured, but could not be shared with the room.");
  } catch (error) {
    console.error("Could not share the group photo:", error);
    session.onStatus("Photo saved here, but could not be shared with the room.");
  }
}
