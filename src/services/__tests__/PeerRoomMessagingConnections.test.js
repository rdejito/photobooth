import { describe, expect, it, vi } from "vitest";
import { attachRoomConnection } from "../PeerRoomMessaging.js";

/**
 * Unauthenticated connections: the host registers every incoming connection
 * before admission, so entries for peers that never join must be dropped on
 * close/error — without evicting members (grace period) or a current
 * replacement connection.
 */
describe("unauthenticated connection cleanup", () => {
  function createConnection(peer = "guest-1") {
    const handlers = {};
    return {
      peer,
      open: true,
      handlers,
      send: vi.fn(),
      close: vi.fn(),
      on: (event, handler) => {
        handlers[event] = handler;
      },
    };
  }

  function createHostSession() {
    return {
      isHost: true,
      joined: true,
      members: ["host", "guest-1"],
      connections: new Map(),
      photoTransfer: { removePeer: vi.fn() },
      removeMember: vi.fn(),
      handlePeerDisconnected: vi.fn(),
      failJoin: vi.fn(),
    };
  }

  it("drops a never-admitted connection from the map when it closes", () => {
    const session = createHostSession();
    const connection = createConnection("stranger-1");
    attachRoomConnection(session, connection);
    expect(session.connections.has("stranger-1")).toBe(true);

    connection.handlers.close();

    expect(session.connections.has("stranger-1")).toBe(false);
    expect(session.photoTransfer.removePeer).toHaveBeenCalledWith("stranger-1");
  });

  it("drops a never-admitted connection from the map when it errors", () => {
    const session = createHostSession();
    const connection = createConnection("stranger-1");
    attachRoomConnection(session, connection);

    connection.handlers.error({ type: "socket-error" });

    expect(session.connections.has("stranger-1")).toBe(false);
    expect(session.photoTransfer.removePeer).toHaveBeenCalledWith("stranger-1");
  });

  it("keeps a member's connection during the disconnect grace period", () => {
    const session = createHostSession();
    const connection = createConnection();
    attachRoomConnection(session, connection);

    connection.handlers.close();

    expect(session.connections.get("guest-1")).toBe(connection);
    expect(session.photoTransfer.removePeer).not.toHaveBeenCalled();
  });

  it("closes the previous connection when a replacement attaches for the same peer", () => {
    const session = createHostSession();
    const stale = createConnection();
    const current = createConnection();
    attachRoomConnection(session, stale);

    attachRoomConnection(session, current);

    expect(stale.close).toHaveBeenCalledTimes(1);
    expect(session.connections.get("guest-1")).toBe(current);
  });

  it("ignores data, close, and error events from a replaced connections", () => {
    const session = createHostSession();
    const stale = createConnection();
    const current = createConnection();
    attachRoomConnection(session, stale);
    attachRoomConnection(session, current);
    session.handlePeerDisconnected.mockClear();

    stale.handlers.data({ type: "departing" });
    stale.handlers.close();
    stale.handlers.error({ type: "socket-error" });

    expect(session.handlePeerDisconnected).not.toHaveBeenCalled();
  });

  it("still handles events from the current connection", () => {
    const session = createHostSession();
    const stale = createConnection();
    const current = createConnection();
    attachRoomConnection(session, stale);
    attachRoomConnection(session, current);
    session.handlePeerDisconnected.mockClear();

    current.handlers.data({ type: "departing" });
    current.handlers.close();

    expect(session.handlePeerDisconnected).toHaveBeenCalledWith("guest-1");
  });

  it("ignores stale open and ICE-failure events on a pending guest session", () => {
    const session = {
      isHost: false,
      joined: false,
      destroyed: false,
      peerId: "self",
      roomHostId: "host",
      members: ["self"],
      cameraStates: new Map([["self", true]]),
      deviceId: "device-1",
      rejoinToken: null,
      connections: new Map(),
      photoTransfer: { removePeer: vi.fn() },
      failJoin: vi.fn(),
      handlePeerDisconnected: vi.fn(),
    };
    const stale = createConnection("host");
    const current = createConnection("host");
    attachRoomConnection(session, stale);
    attachRoomConnection(session, current);

    stale.handlers.open();
    stale.handlers.iceStateChanged("failed");
    expect(stale.send).not.toHaveBeenCalled();
    expect(session.failJoin).not.toHaveBeenCalled();

    current.handlers.open();
    expect(current.send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "join", deviceId: "device-1" }),
    );
    current.handlers.iceStateChanged("failed");
    expect(session.failJoin).toHaveBeenCalledWith(
      expect.any(String),
      "ice-failed",
    );
  });

  it("does not drop the current connection when a replaced connection closes late", () => {
    const session = createHostSession();
    const stale = createConnection("stranger-1");
    const current = createConnection("stranger-1");
    attachRoomConnection(session, stale);
    attachRoomConnection(session, current);

    stale.handlers.close();

    expect(session.connections.get("stranger-1")).toBe(current);
    expect(session.photoTransfer.removePeer).not.toHaveBeenCalled();
  });
});
