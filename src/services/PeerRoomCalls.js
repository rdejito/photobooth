/**
 * Media-call wiring for a `PeerRoomSession`, split out so the session class
 * stays focused on lifecycle. Every function takes session first.
 */

/** Answers an incoming media call from a seated member, ignoring others. */
export function attachIncomingCall(session, call) {
  if (!session.members.includes(call.peer)) {
    call.close();
    return;
  }
  attachCall(session, call);
  call.answer(session.stream);
}

export function attachCall(session, call) {
  const existingCall = session.calls.get(call.peer);
  if (existingCall && existingCall !== call) existingCall.close();
  session.calls.set(call.peer, call);
  call.on("stream", (stream) => {
    if (session.calls.get(call.peer) !== call) return;
    session.remoteStreams.set(call.peer, stream);
    session.markPeerConnected(call.peer);
    session.publishParticipants();
  });
  // `close` is the authoritative teardown signal: PeerJS follows every
  // MediaConnection `error` with `close` (see the IceNegotiator), so treating
  // the error itself as a disconnect would only risk acting on a transient
  // negotiation failure. Unhandled `error` events are safe to omit because
  // PeerJS uses eventemitter3, which does not throw on them.
  call.on("close", () => {
    if (session.calls.get(call.peer) !== call) return;
    // Drop the closed entry here: during disconnect grace the disconnect
    // handler returns early, and a stale entry would make later reconnect
    // attempts skip this peer as if a call were still live.
    session.calls.delete(call.peer);
    session.handlePeerDisconnected(call.peer);
  });
}
