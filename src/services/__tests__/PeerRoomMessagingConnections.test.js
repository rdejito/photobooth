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
