import { describe, expect, it, vi } from "vitest";
import { attachRoomConnection } from "../PeerRoomMessaging.js";

describe("attachRoomConnection rejoin handling", () => {
  function createConnection(peer) {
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
      peerId: "host",
      joined: true,
      members: ["host"],
      deviceIds: new Map(),
      rejoinTokens: new Map(),
      cameraStates: new Map([["host", true]]),
      calls: new Map(),
      remoteStreams: new Map(),
      connections: new Map(),
      disconnectTimers: new Map(),
      disconnectedPeers: new Set(),
      onStatus: vi.fn(),
      publishParticipants: vi.fn(),
      markPeerConnected: vi.fn(),
      removeMember: vi.fn(),
      handlePeerDisconnected: vi.fn(),
      failJoin: vi.fn(),
      connectMembers: vi.fn(),
    };
  }

  it("admits a new guest, records its rejoin id, and broadcasts the roster", () => {
    const session = createHostSession();
    const connection = createConnection("guest-1");
    attachRoomConnection(session, connection);

    connection.handlers.data({ type: "join", deviceId: "device-1" });

    expect(session.members).toEqual(["host", "guest-1"]);
    expect(session.deviceIds.get("guest-1")).toBe("device-1");
    expect(connection.send).toHaveBeenCalledWith({
      type: "roster",
      peerIds: ["host", "guest-1"],
    });
    expect(session.connectMembers).toHaveBeenCalled();
  });

  it("drops an unverified same-peer re-join without roster-syncing it", () => {
    const session = createHostSession();
    session.members = ["host", "guest-1"];
    session.deviceIds.set("guest-1", "device-1");
    session.rejoinTokens.set("guest-1", "token-1");
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");
    attachRoomConnection(session, connection);

    connection.handlers.data({
      type: "join",
      deviceId: "device-1",
      rejoinToken: "forged-token",
      cameraEnabled: false,
    });

    expect(session.members).toEqual(["host", "guest-1"]);
    expect(session.cameraStates.get("guest-1")).toBe(true);
    expect(session.rejoinTokens.get("guest-1")).toBe("token-1");
    expect(connection.send).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "roster" }),
    );
    expect(session.connectMembers).not.toHaveBeenCalled();
    // The replacement connection is dropped, so it retains no authority:
    // later messages on it are not current and never reach the router.
    expect(connection.close).toHaveBeenCalledOnce();
    expect(session.connections.has("guest-1")).toBe(false);
    expect(session.handlePeerDisconnected).toHaveBeenCalledWith("guest-1");
    connection.handlers.data({ type: "camera-state", enabled: false });
    expect(session.cameraStates.get("guest-1")).toBe(true);
  });

  it("corrects a join snapshot that diverged from the coalesced broadcast", () => {
    vi.useFakeTimers();
    try {
      const session = createHostSession();
      session.members = ["host", "guest-1"];
      session.cameraStates.set("guest-1", true);
      const announced = createConnection("guest-1");
      attachRoomConnection(session, announced);

      // false broadcasts immediately; true is coalesced behind it.
      announced.handlers.data({ type: "camera-state", enabled: false });
      vi.advanceTimersByTime(100);
      announced.handlers.data({ type: "camera-state", enabled: true });

      // A new member joins and snapshots the intermediate `true`.
      const lateJoiner = createConnection("guest-3");
      attachRoomConnection(session, lateJoiner);
      lateJoiner.handlers.data({ type: "join", deviceId: "device-3" });
      const snapshotForGuest1 = () =>
        lateJoiner.send.mock.calls
          .map(([message]) => message)
          .filter((m) => m.type === "camera-state" && m.peerId === "guest-1");
      expect(snapshotForGuest1()).toEqual([
        { type: "camera-state", peerId: "guest-1", enabled: true },
      ]);

      // Flipping back before the flush must still correct the snapshot.
      announced.handlers.data({ type: "camera-state", enabled: false });
      vi.advanceTimersByTime(150);
      expect(snapshotForGuest1()).toEqual([
        { type: "camera-state", peerId: "guest-1", enabled: true },
        { type: "camera-state", peerId: "guest-1", enabled: false },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("sends this device's rejoin id when a guest announces itself", () => {
    const session = {
      ...createHostSession(),
      isHost: false,
      peerId: "self",
      cameraStates: new Map([["self", true]]),
      deviceId: "device-1",
      rejoinToken: "token-1",
    };
    const connection = createConnection("host");
    attachRoomConnection(session, connection);

    connection.handlers.open();

    expect(connection.send).toHaveBeenCalledWith({
      type: "join",
      cameraEnabled: true,
      deviceId: "device-1",
      rejoinToken: "token-1",
    });
  });
});
