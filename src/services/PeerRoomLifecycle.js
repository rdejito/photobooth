import { DISCONNECT_GRACE_MS, MAX_PARTICIPANTS } from "../lib/constants.js";
import { createRejoinToken } from "../lib/rejoin.js";
import { findSeatByDeviceId, seatReturningGuest } from "./PeerRoomSeat.js";

/**
 * Presence and teardown helpers for a `PeerRoomSession` (split out so the
 * class stays focused on room wiring). Every function takes session first.
 */

/** Clears the pending join timeout, if any. */
export function clearJoinTimeout(session) {
  clearTimeout(session.joinTimeout);
  session.joinTimeout = null;
}

/** Marks a join complete so the timeout stops watching it; no-op after failure. */
export function markJoined(session) {
  if (session.joinFailed) return;
  session.joined = true;
  clearJoinTimeout(session);
}

/**
 * Abandons a join that never completed. `reason` names the layer that failed —
 * `timeout`, `ice-failed`, or a PeerJS error type — so a failure caused by the
 * network path can be told apart from a missing room.
 *
 * @param {object} session - The joining session.
 * @param {string} message - User-facing explanation.
 * @param {string} [reason] - Which layer failed; defaults to the join timeout.
 */
export function failJoin(session, message, reason = "timeout") {
  if (session.destroyed || session.joined || session.joinFailed) return;
  session.joinFailed = true;
  clearJoinTimeout(session);
  if (reason === "ice-failed") {
    console.info(
      "Direct connection failed: both networks refused the peer-to-peer path. Configure TURN to relay through it (see README).",
    );
  }
  session.onConnectionFailed(message, reason);
}

/** Marks a peer reconnected, cancelling pending removal (fresh stream arrived). */
export function markPeerConnected(session, peerId) {
  const timer = session.disconnectTimers.get(peerId);
  if (timer) {
    clearTimeout(timer);
    session.disconnectTimers.delete(peerId);
  }
  session.disconnectedPeers.delete(peerId);
}

/**
 * Handles a peer's connection dropping without an explicit `leave`. The stale
 * stream is detached immediately so the tile shows the "Reconnecting…"
 * placeholder instead of a frozen frame; the tile is only removed (and the
 * roster reflowed) once the grace period lapses without a reconnect.
 */
export function handlePeerDisconnected(session, peerId) {
  if (session.destroyed) return;
  if (peerId === session.peerId || !session.members.includes(peerId)) return;
  session.photoTransfer?.removePeer?.(peerId);
  // Close the dead call before dropping it: reconnect helpers skip peers still
  // in `calls`, and the close handler ignores a call that is no longer current.
  const call = session.calls.get(peerId);
  session.calls.delete(peerId);
  call?.close();
  session.remoteStreams.delete(peerId);
  session.disconnectedPeers.add(peerId);
  session.publishParticipants();
  if (session.disconnectTimers.has(peerId)) return;
  const timer = setTimeout(() => {
    session.disconnectTimers.delete(peerId);
    session.disconnectedPeers.delete(peerId);
    session.removeMember(peerId);
  }, DISCONNECT_GRACE_MS);
  session.disconnectTimers.set(peerId, timer);
}

/**
 * Removes a seated guest, closing its call and dropping any transfer it left
 * in flight. `broadcastRoster` is injected to keep this module free of a cycle
 * with the messaging layer.
 */
export function removeMemberFromRoom(session, peerId, broadcastRoster) {
  if (peerId === session.peerId || !session.members.includes(peerId)) return;
  session.markPeerConnected(peerId);
  session.members = session.members.filter((id) => id !== peerId);
  session.photoTransfer?.removePeer?.(peerId);
  const connection = session.connections.get(peerId);
  session.connections.delete(peerId);
  connection?.close();
  session.cameraStates.delete(peerId);
  session.calls.get(peerId)?.close();
  session.removeCall(peerId);
  session.deviceIds.delete(peerId);
  session.rejoinTokens?.delete(peerId);
  if (session.isHost) {
    broadcastRoster(session);
    session.connectMembers();
  }
}

/**
 * Admits a guest (or re-admits a refreshed one) to the host's room. A returning
 * guest sends the same `deviceId` it used before plus the token the host issued
 * at admission, so its new peer id reclaims the departed seat rather than being
 * appended as an extra participant. A missing or wrong token is treated as a
 * new guest and never evicts the seated peer. A re-join from an already-seated
 * peer id must present that peer's stored token (when the host holds one) or
 * the re-join is refused and its connection dropped; a peer admitted without
 * a token bootstraps its first binding on re-join. When the same device
 * reconnects (a reload or a second
 * tab), the newest session wins the seat; its predecessor's connection is
 * closed. Every admitted guest receives a rotated token for the next rejoin.
 *
 * @returns {boolean} False when the room is full and the guest was rejected.
 */
export function handleGuestJoin(session, connection, message) {
  const deviceId =
    typeof message.deviceId === "string" && message.deviceId ? message.deviceId : null;
  const rejoinToken =
    typeof message.rejoinToken === "string" && message.rejoinToken
      ? message.rejoinToken
      : null;
  const cameraEnabled =
    typeof message.cameraEnabled === "boolean" ? message.cameraEnabled : true;
  const existing = session.members.includes(connection.peer);
  // Reclaim any seated peer this device id already owns. Deliberately not gated
  // on the disconnect grace window: on a fast reload the rejoin can beat the
  // host's processing of the old tab's drop, and gating on it would append a
  // duplicate seat (or reject the returning guest once the room is full).
  // The seat is only handed over when the host-issued token matches, so a
  // leaked or guessed device id cannot evict its owner; an unverified rejoin
  // falls through to the normal admission path as a new guest.
  const returningId =
    deviceId && !existing ? findSeatByDeviceId(session, deviceId) : null;
  const verifiedId =
    returningId && rejoinToken && session.rejoinTokens?.get(returningId) === rejoinToken
      ? returningId
      : null;
  // An already-seated peer re-joining (a duplicate delivery, or a reclaimed
  // peer id) must prove it owns the seat with the token the host issued it.
  // A peer admitted without a token yet bootstraps its first binding here;
  // once a token exists the check is strict. An unverified re-join is ignored
  // outright — it never refreshes, binds, rotates, or evicts the seat.
  const storedToken = session.rejoinTokens?.get(connection.peer);
  if (existing && storedToken && rejoinToken !== storedToken) {
    // Drop the replacement connection too: attachRoomConnection already made
    // it current, and broadcasts/inbound member actions key off the
    // connections map — refusing the join alone would leave it receiving
    // room traffic and acting as the seated peer. Seat and token stay
    // untouched for the real owner to reclaim. When the refused connection
    // was the current one and no live media call remains, explicitly start
    // disconnect grace: deleting the map entry makes the async close handler
    // return early, which would otherwise strand the seat as connected.
    const wasCurrent = session.connections.get(connection.peer) === connection;
    if (wasCurrent) {
      session.connections.delete(connection.peer);
    }
    connection.close();
    if (wasCurrent && !session.calls?.get(connection.peer)) {
      session.handlePeerDisconnected?.(connection.peer);
    }
    return false;
  }
  const deviceOwnerId =
    existing && deviceId ? findSeatByDeviceId(session, deviceId) : null;

  if (!existing && !verifiedId && session.members.length >= MAX_PARTICIPANTS) {
    // The rejected guest is told directly; don't overwrite the host's banner.
    connection.send({ type: "room-full" });
    session.connections.delete(connection.peer);
    connection.close();
    return false;
  }

  if (verifiedId) {
    seatReturningGuest(session, verifiedId, connection.peer, cameraEnabled);
  } else if (existing) {
    session.markPeerConnected(connection.peer);
    session.cameraStates.set(connection.peer, cameraEnabled);
  } else {
    session.members = [...session.members, connection.peer];
    session.cameraStates.set(connection.peer, cameraEnabled);
  }
  // Never bind a device id owned by a different seat (or to an unverified new
  // peer): it would let that peer inherit the real owner's seat once that
  // seat is freed. A seated peer may only bind its own id or an unowned one.
  // A verified same-peer re-join presenting the device id it is already
  // bound to keeps its current token: no new party is admitted, and rotating
  // would strand the guest if the replacement token's delivery were lost.
  const unchangedBinding =
    existing && storedToken && deviceOwnerId === connection.peer;
  const canBindDevice =
    deviceId &&
    !unchangedBinding &&
    (existing
      ? deviceOwnerId === null || deviceOwnerId === connection.peer
      : !returningId || verifiedId);
  if (canBindDevice) {
    session.deviceIds.set(connection.peer, deviceId);
    const token = createRejoinToken();
    session.rejoinTokens.set(connection.peer, token);
    connection.send({ type: "rejoin-token", rejoinToken: token });
  }
  session.publishParticipants();
  return true;
}

/**
 * Tears the session down: signals departure, closes every call/connection and
 * stops the local camera. An explicit "Leave booth" sends `leave`; an unload
 * (tab close/reload/navigation) sends `departing` instead, so remote peers
 * show the "Reconnecting…" status on the tile before the roster reflows
 * rather than dropping it instantly.
 *
 * @param {object} session - The session being torn down.
 * @param {object} [options]
 * @param {boolean} [options.unload] - True when tearing down for a page unload.
 */
export function destroyRoom(session, { unload = false } = {}) {
  if (session.destroyed) return;
  session.destroyed = true;
  clearTimeout(session.joinTimeout);
  session.joinTimeout = null;
  for (const timer of session.disconnectTimers.values()) clearTimeout(timer);
  session.disconnectTimers.clear();
  session.disconnectedPeers.clear();
  if (session.isHost) {
    for (const connection of session.connections.values()) {
      if (connection.open) connection.send({ type: "room-closed" });
    }
  } else {
    const hostConnection = session.connections.get(session.roomHostId);
    if (hostConnection?.open) {
      hostConnection.send(unload ? { type: "departing" } : { type: "leave" });
    }
  }
  for (const call of session.calls.values()) call.close();
  for (const connection of session.connections.values()) connection.close();
  session.peer?.destroy();
  session.stream.getTracks().forEach((track) => track.stop());
  session.connections.clear();
  session.calls.clear();
  session.remoteStreams.clear();
  session.cameraStates.clear();
  session.photoTransfer.clear();
}
