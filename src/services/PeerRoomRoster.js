/**
 * Inbound roster handling for guests, split out of `PeerRoomMessaging.js`
 * so the message router stays within the size ceiling. Re-exported there.
 */
import {
  MAX_PARTICIPANTS,
  MAX_ROSTER_PEER_ID_LENGTH,
} from "../lib/constants.js";
import { clearJoinTimeout } from "./PeerRoomLifecycle.js";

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
  // The host is the roster authority and always lists itself; a list
  // without it is malformed, not a room-full signal.
  if (session.roomHostId && !peerIds.includes(session.roomHostId)) {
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
