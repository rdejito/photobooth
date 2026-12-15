/**
 * Session teardown, split out of `PeerRoomLifecycle.js` so the lifecycle
 * module stays within the size ceiling. Re-exported there for callers.
 */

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
  for (const entry of session.cameraBroadcasts?.values() ?? []) {
    if (entry.timer) clearTimeout(entry.timer);
  }
  session.cameraBroadcasts?.clear();
  session.disconnectedPeers.clear();
  if (session.isHost) {
    // Membership-filtered like every broadcast: a connection that opened
    // but never joined is closed below without being told the room ended.
    for (const [peerId, connection] of session.connections) {
      if (connection.open && session.members.includes(peerId)) {
        connection.send({ type: "room-closed" });
      }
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
