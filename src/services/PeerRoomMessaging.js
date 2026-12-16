import {
  MAX_PARTICIPANTS,
  MAX_PEER_STRING_LENGTH,
  MAX_ROSTER_PEER_ID_LENGTH,
  PHOTO_SHOT_COUNT,
} from "../lib/constants.js";
import {
  broadcastCameraStateCoalesced,
  broadcastRoster,
  sendCameraStates,
} from "./PeerRoomBroadcast.js";
import { clearJoinTimeout, handleGuestJoin } from "./PeerRoomLifecycle.js";

// Shown when ICE gives up: signaling reached the host, but neither network let
// the data/media path through. This is the case a TURN relay exists to fix.
export const DIRECT_CONNECTION_FAILED_MESSAGE =
  "The direct connection to that room failed — one of the two networks is blocking peer-to-peer traffic. Try another network or mobile data.";

export function attachRoomConnection(session, connection) {
  // Replace any previous connection for this peer and close it: its handlers
  // must not act after the handover (a late close from the stale connection
  // would otherwise disconnect the live peer). Every handler below checks
  // currency by identity, mirroring the media-call stale guards.
  const previous = session.connections.get(connection.peer);
  session.connections.set(connection.peer, connection);
  if (previous && previous !== connection) previous.close?.();
  const isCurrentConnection = () =>
    session.connections.get(connection.peer) === connection;
  connection.on("open", () => {
    if (!isCurrentConnection()) return;
    if (!session.isHost) {
      connection.send({
        type: "join",
        cameraEnabled: session.cameraStates.get(session.peerId) ?? true,
        deviceId: session.deviceId,
        rejoinToken: session.rejoinToken ?? null,
      });
    }
  });
  // PeerJS emits `negotiation-failed` the moment ICE reaches `failed`, which is
  // well before the join timeout, so a guest hears the real reason instead of
  // waiting out the generic "couldn't reach that room" message.
  connection.on("iceStateChanged", (state) => {
    if (!isCurrentConnection()) return;
    if (state !== "failed" || session.isHost || session.joined) return;
    session.failJoin(DIRECT_CONNECTION_FAILED_MESSAGE, "ice-failed");
  });
  connection.on("data", (message) => {
    if (isCurrentConnection()) handleRoomMessage(session, connection, message);
  });
  connection.on("close", () => {
    if (!isCurrentConnection()) return;
    if (!session.isHost && !session.joined) {
      session.failJoin(
        "The connection closed before joining. Check the room code and make sure the host's booth is still open.",
        "connection-closed",
      );
    }
    dropUnauthenticatedConnection(session, connection);
    session.handlePeerDisconnected(connection.peer);
  });
  connection.on("error", (error) => {
    if (!isCurrentConnection()) return;
    if (!session.isHost && !session.joined) {
      const message = error.type === "peer-unavailable"
        ? "Couldn't find that room. Check the code and make sure the host's booth is still open."
        : error.type === "negotiation-failed"
          ? DIRECT_CONNECTION_FAILED_MESSAGE
          : "Couldn't connect to that room. Check your network and try again.";
      session.failJoin(message, error.type === "negotiation-failed" ? "ice-failed" : error.type);
    }
    dropUnauthenticatedConnection(session, connection);
    session.handlePeerDisconnected(connection.peer);
  });
}

/**
 * Drops a connection that never joined (not a seated member) so unauthenticated
 * peers cannot accumulate in the session map. Identity-guarded: a late
 * close/error from a replaced connection must not evict the current one.
 * Members keep their entry through the disconnect grace period; removal
 * proper happens in `removeMemberFromRoom`.
 */
function dropUnauthenticatedConnection(session, connection) {
  if (session.members.includes(connection.peer)) return;
  if (session.connections.get(connection.peer) !== connection) return;
  session.connections.delete(connection.peer);
  session.photoTransfer?.removePeer?.(connection.peer);
}

function handleRoomMessage(session, connection, message) {
  if (!message || typeof message !== "object") return;
  if (
    (session.isHost && (message.type === "room-full" || message.type === "room-closed")) ||
    (session.isHost && !session.members.includes(connection.peer) && message.type !== "join") ||
    (!session.isHost && connection.peer !== session.roomHostId)
  ) return;
  if (message.type === "rejoin-token" && !session.isHost) {
    if (typeof message.rejoinToken === "string" && message.rejoinToken) {
      session.rejoinToken = message.rejoinToken;
      session.onRejoinToken?.(message.rejoinToken);
    }
    return;
  }
  if (message.type === "join" && session.isHost) {
    if (handleGuestJoin(session, connection, message)) {
      broadcastRoster(session);
      sendCameraStates(session, connection);
      session.connectMembers();
    }
    return;
  }
  if (message.type === "leave" && session.isHost) {
    session.removeMember(connection.peer);
    return;
  }
  // An unload is a known departure, but the tile still shows the disconnected
  // status for the grace period before the roster reflows.
  if (message.type === "departing" && session.isHost) {
    session.handlePeerDisconnected(connection.peer);
    return;
  }
  if (message.type === "roster" && !session.isHost) {
    session.receiveRoster(message.peerIds || []);
    return;
  }
  if (message.type === "room-full") {
    // Terminal like the roster-omission path: fire once, disarm the timeout.
    if (session.joinFailed) return;
    session.joinFailed = true;
    clearJoinTimeout(session);
    session.onRoomFull();
    session.onStatus("This room is full. The limit is four participants.");
    return;
  }
  if (message.type === "camera-state") {
    if (typeof message.enabled !== "boolean") return;
    if (session.isHost) {
      const previous = session.cameraStates.get(connection.peer);
      session.cameraStates.set(connection.peer, message.enabled);
      // Unchanged announcements are no-ops; changes publish immediately but
      // rebroadcast coalesced so flip spam cannot churn the whole room.
      if (previous !== message.enabled) {
        session.publishParticipants();
        broadcastCameraStateCoalesced(session, connection.peer);
      }
    } else if (
      connection.peer === session.roomHostId &&
      typeof message.peerId === "string" &&
      session.members.includes(message.peerId)
    ) {
      session.cameraStates.set(message.peerId, message.enabled);
      session.publishParticipants();
    }
    return;
  }
  // Photos flow host → guests only; the host never receives photos.
  if (message.type === "photo-start" || message.type === "photo-chunk") {
    if (!session.isHost) session.photoTransfer.receive(connection, message);
    return;
  }
  // Only the host can dismiss a pending preview, and only guests act on it.
  if (message.type === "photo-cleared") {
    if (
      !session.isHost &&
      typeof message.captureId === "string" &&
      message.captureId.length <= MAX_PEER_STRING_LENGTH
    ) {
      session.onPhoto?.({ cleared: true, captureId: message.captureId });
    }
    return;
  }
  if (message.type === "room-closed") {
    session.onStatus("The room creator ended the photobooth.");
    session.onRoomClosed();
    return;
  }
  if (message.type === "countdown" && !session.isHost) {
    const parsed = parseCountdownMessage(message);
    if (parsed) session.onCountdown(parsed.value, parsed.meta);
  }
}

/**
 * Validates a countdown message and normalizes it for the UI layer.
 *
 * The countdown "clear" messages are sent without a `shot`, and PeerJS's
 * binary serializer turns sent `undefined` values into `null` on the wire, so
 * both must be treated as "shot not given" — otherwise guests would drop the
 * clearing message and keep a stale countdown on screen.
 */
export function parseCountdownMessage(message) {
  if (!message || message.type !== "countdown") return null;
  const validValue = message.value === null ||
    message.value === "📸" ||
    (Number.isInteger(message.value) && message.value >= 0 && message.value <= 3);
  const shotAbsent = message.shot === undefined || message.shot === null;
  const shotValid = Number.isInteger(message.shot) &&
    message.shot >= 0 &&
    message.shot <= PHOTO_SHOT_COUNT;
  const totalValid = message.total === undefined ||
    message.total === null ||
    message.total === PHOTO_SHOT_COUNT;
  if (!validValue || (!shotAbsent && !shotValid) || !totalValid) return null;
  if (shotAbsent) return { value: message.value };
  return {
    value: message.value,
    meta: { shot: message.shot, total: message.total ?? PHOTO_SHOT_COUNT },
  };
}

export function receiveRoster(session, peerIds) {
  // A failed (or room-full-terminated) join is terminal: a late roster must
  // not resurrect it, and a destroyed session must ignore everything.
  if (session.destroyed || session.joinFailed) return;
  if (
    !Array.isArray(peerIds) ||
    peerIds.length > MAX_PARTICIPANTS ||
    peerIds.some(
      (peerId) =>
        typeof peerId !== "string" ||
        peerId.length === 0 ||
        peerId.length > MAX_ROSTER_PEER_ID_LENGTH,
    ) ||
    new Set(peerIds).size !== peerIds.length
  ) {
    session.onStatus("Couldn't read the photobooth's participant list.");
    return;
  }
  if (!peerIds.includes(session.peerId)) {
    session.joinFailed = true;
    clearJoinTimeout(session);
    session.onRoomFull();
    session.onStatus("This room is full. The limit is four participants.");
    return;
  }
  session.markJoined();
  const departed = session.members.filter((memberId) => !peerIds.includes(memberId));
  session.members = peerIds;
  departed.forEach((memberId) => {
    session.calls.get(memberId)?.close();
    session.removeCall(memberId);
    session.cameraStates.delete(memberId);
  });
  session.publishParticipants();
  session.connectMembers();
}
