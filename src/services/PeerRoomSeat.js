import { clearCameraBroadcast } from "./PeerRoomBroadcast.js";

/**
 * Seat reclaim mechanics for a returning guest, split out of
 * `PeerRoomLifecycle.js` so the join path stays focused on admission
 * policy. Every function takes session first.
 */

/**
 * Finds the still-seated peer that a rejoin id belongs to, if any. Matching is
 * scoped to `members` so a stale id left over after a removal cannot resurrect.
 */
export function findSeatByDeviceId(session, deviceId) {
  for (const [peerId, id] of session.deviceIds) {
    if (id === deviceId && session.members.includes(peerId)) return peerId;
  }
  return null;
}

/**
 * Hands a returning guest's old seat to its new peer id. The roster slot is
 * carried over (so the tile resumes in place instead of the roster dipping and
 * reflowing) and the pending disconnect removal is cancelled. The camera state
 * is adopted from the fresh join message — that is the camera's real state in
 * the new session, not the departed session's historical one.
 */
export function seatReturningGuest(session, returningId, newPeerId, cameraEnabled) {
  const timer = session.disconnectTimers.get(returningId);
  if (timer) {
    clearTimeout(timer);
    session.disconnectTimers.delete(returningId);
  }
  session.disconnectedPeers.delete(returningId);
  const index = session.members.indexOf(returningId);
  if (index !== -1) session.members[index] = newPeerId;
  session.cameraStates.set(newPeerId, cameraEnabled);
  session.cameraStates.delete(returningId);
  session.calls.get(returningId)?.close();
  session.calls.delete(returningId);
  session.remoteStreams.delete(returningId);
  const oldConnection = session.connections.get(returningId);
  if (oldConnection?.open) oldConnection.close();
  session.connections.delete(returningId);
  session.deviceIds.delete(returningId);
  session.rejoinTokens?.delete(returningId);
  session.lastJoinAt?.delete(returningId);
  clearCameraBroadcast(session, returningId);
}
