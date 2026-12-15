import { describe, expect, it, vi } from "vitest";
import { handleGuestJoin, handlePeerDisconnected } from "../PeerRoomLifecycle.js";
import { createConnection, createHostSession } from "./lifecycleTestHelpers.js";

describe("handleGuestJoin same-peer re-join tokens", () => {
  it.each([
    ["missing", undefined],
    ["wrong", "forged-token"],
  ])("drops a same-peer re-join when the rejoin token is %s", (_label, rejoinToken) => {
    const session = createHostSession(["host", "guest-1"]);
    session.deviceIds.set("guest-1", "device-1");
    session.rejoinTokens.set("guest-1", "token-1");
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");
    session.connections.set("guest-1", connection);

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      rejoinToken,
      cameraEnabled: false,
    });

    expect(admitted).toBe(false);
    // The seat is untouched: no refresh, bind, rotation, or publish. The
    // replacement connection is dropped so it keeps no room authority.
    expect(session.members).toEqual(["host", "guest-1"]);
    expect(session.cameraStates.get("guest-1")).toBe(true);
    expect(session.markPeerConnected).not.toHaveBeenCalled();
    expect(session.deviceIds.get("guest-1")).toBe("device-1");
    expect(session.rejoinTokens.get("guest-1")).toBe("token-1");
    expect(connection.send).not.toHaveBeenCalled();
    expect(session.publishParticipants).not.toHaveBeenCalled();
    expect(connection.close).toHaveBeenCalledOnce();
    expect(session.connections.has("guest-1")).toBe(false);
    expect(session.handlePeerDisconnected).toHaveBeenCalledWith("guest-1");
  });

  it("preserves a newer current connection when dropping a refused re-join", () => {
    const session = createHostSession(["host", "guest-1"]);
    session.deviceIds.set("guest-1", "device-1");
    session.rejoinTokens.set("guest-1", "token-1");
    const newer = createConnection("guest-1");
    session.connections.set("guest-1", newer);
    const refusing = createConnection("guest-1");

    const admitted = handleGuestJoin(session, refusing, {
      type: "join",
      deviceId: "device-1",
      rejoinToken: "forged-token",
      cameraEnabled: false,
    });

    expect(admitted).toBe(false);
    expect(refusing.close).toHaveBeenCalledOnce();
    expect(newer.close).not.toHaveBeenCalled();
    expect(session.connections.get("guest-1")).toBe(newer);
    // A live current connection remains, so no disconnect cleanup runs.
    expect(session.handlePeerDisconnected).not.toHaveBeenCalled();
  });

  it("starts disconnect grace for the seat when the refused connection was current", () => {
    vi.useFakeTimers();
    try {
      const session = createHostSession(["host", "guest-1"]);
      session.deviceIds.set("guest-1", "device-1");
      session.rejoinTokens.set("guest-1", "token-1");
      session.removeMember = vi.fn();
      session.handlePeerDisconnected = (peerId) => handlePeerDisconnected(session, peerId);
      const connection = createConnection("guest-1");
      session.connections.set("guest-1", connection);

      handleGuestJoin(session, connection, {
        type: "join",
        deviceId: "device-1",
        rejoinToken: "forged-token",
        cameraEnabled: false,
      });

      expect(session.disconnectedPeers.has("guest-1")).toBe(true);
      vi.advanceTimersByTime(3000);
      expect(session.removeMember).toHaveBeenCalledWith("guest-1");
    } finally {
      vi.useRealTimers();
    }
  });

  it("throttles repeat same-peer re-joins inside one second", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(1_000_000);
      const session = createHostSession(["host", "guest-1"]);
      session.deviceIds.set("guest-1", "device-1");
      session.rejoinTokens.set("guest-1", "token-1");
      session.cameraStates.set("guest-1", true);
      const connection = createConnection("guest-1");

      expect(
        handleGuestJoin(session, connection, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: false,
        }),
      ).toBe(true);
      expect(session.cameraStates.get("guest-1")).toBe(false);

      vi.advanceTimersByTime(500);
      expect(
        handleGuestJoin(session, connection, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: true,
        }),
      ).toBe(false);
      expect(session.cameraStates.get("guest-1")).toBe(false);

      vi.advanceTimersByTime(600);
      expect(
        handleGuestJoin(session, connection, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: true,
        }),
      ).toBe(true);
      expect(session.cameraStates.get("guest-1")).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("refreshes without rotating the token on a same-peer re-join with the correct token", () => {
    const session = createHostSession(["host", "guest-1"]);
    session.deviceIds.set("guest-1", "device-1");
    session.rejoinTokens.set("guest-1", "token-1");
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      rejoinToken: "token-1",
      cameraEnabled: false,
    });

    expect(admitted).toBe(true);
    expect(session.members).toEqual(["host", "guest-1"]);
    expect(session.markPeerConnected).toHaveBeenCalledWith("guest-1");
    expect(session.cameraStates.get("guest-1")).toBe(false);
    expect(session.deviceIds.get("guest-1")).toBe("device-1");
    // The binding is unchanged, so the current token stays valid: rotating
    // here would invalidate the guest's copy if the new token's delivery
    // were interrupted, with no reissue path left.
    expect(session.rejoinTokens.get("guest-1")).toBe("token-1");
    expect(connection.send).not.toHaveBeenCalled();
  });

  it("does not bind another seat's device id on a same-peer re-join", () => {
    const session = createHostSession(["host", "guest-1", "guest-2"]);
    session.deviceIds.set("guest-1", "device-1");
    session.rejoinTokens.set("guest-1", "token-1");
    session.deviceIds.set("guest-2", "device-2");
    session.rejoinTokens.set("guest-2", "token-2");
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-2",
      rejoinToken: "token-1",
      cameraEnabled: false,
    });

    // Its own token verifies the refresh, but the other seat's device id is
    // never bound (and therefore never rotated) under this peer.
    expect(admitted).toBe(true);
    expect(session.cameraStates.get("guest-1")).toBe(false);
    expect(session.deviceIds.get("guest-1")).toBe("device-1");
    expect(session.deviceIds.get("guest-2")).toBe("device-2");
    expect(session.rejoinTokens.get("guest-1")).toBe("token-1");
    expect(session.rejoinTokens.get("guest-2")).toBe("token-2");
    expect(connection.send).not.toHaveBeenCalled();
  });

  it("bootstraps a first binding for a seated peer with no stored token", () => {
    const session = createHostSession(["host", "guest-1"]);
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      cameraEnabled: false,
    });

    expect(admitted).toBe(true);
    expect(session.cameraStates.get("guest-1")).toBe(false);
    expect(session.deviceIds.get("guest-1")).toBe("device-1");
    expect(session.rejoinTokens.get("guest-1")).toEqual(expect.any(String));
    expect(connection.send).toHaveBeenCalledWith({
      type: "rejoin-token",
      rejoinToken: session.rejoinTokens.get("guest-1"),
    });
  });

  it("does not bind another seat's device id while bootstrapping", () => {
    const session = createHostSession(["host", "guest-1", "guest-2"]);
    session.deviceIds.set("guest-2", "device-2");
    session.rejoinTokens.set("guest-2", "token-2");
    session.cameraStates.set("guest-1", true);
    const connection = createConnection("guest-1");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-2",
      cameraEnabled: false,
    });

    expect(admitted).toBe(true);
    expect(session.cameraStates.get("guest-1")).toBe(false);
    expect(session.deviceIds.has("guest-1")).toBe(false);
    expect(session.deviceIds.get("guest-2")).toBe("device-2");
    expect(session.rejoinTokens.has("guest-1")).toBe(false);
    expect(connection.send).not.toHaveBeenCalled();
  });
});
