import { describe, expect, it } from "vitest";
import { handleGuestJoin } from "../PeerRoomLifecycle.js";
import { createConnection, createHostSession } from "./lifecycleTestHelpers.js";

describe("handleGuestJoin rejoin tokens", () => {
  it("issues a fresh rejoin token to a newly admitted guest", () => {
    const session = createHostSession();
    const connection = createConnection("guest-1");

    handleGuestJoin(session, connection, { type: "join", deviceId: "device-1" });

    expect(connection.send).toHaveBeenCalledWith({
      type: "rejoin-token",
      rejoinToken: expect.any(String),
    });
    const [{ rejoinToken }] = connection.send.mock.calls.find(
      ([message]) => message.type === "rejoin-token",
    );
    expect(rejoinToken).toBeTruthy();
    expect(session.rejoinTokens.get("guest-1")).toBe(rejoinToken);
  });

  it("rotates the token when a returning guest reclaims its seat", () => {
    const session = createHostSession(["host", "old-guest"]);
    session.deviceIds.set("old-guest", "device-1");
    session.rejoinTokens.set("old-guest", "token-1");
    const connection = createConnection("new-guest");

    handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      rejoinToken: "token-1",
    });

    expect(session.rejoinTokens.has("old-guest")).toBe(false);
    expect(session.rejoinTokens.get("new-guest")).toEqual(expect.any(String));
    expect(session.rejoinTokens.get("new-guest")).not.toBe("token-1");
  });

  it.each([
    ["missing", undefined],
    ["wrong", "forged-token"],
  ])("does not reclaim or evict when the rejoin token is %s", (_label, rejoinToken) => {
    const session = createHostSession(["host", "a", "b", "old-guest"]);
    session.deviceIds.set("old-guest", "device-1");
    session.rejoinTokens.set("old-guest", "token-1");
    const oldConnection = createConnection("old-guest");
    session.connections.set("old-guest", oldConnection);
    const connection = createConnection("attacker");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      rejoinToken,
    });

    expect(admitted).toBe(false);
    expect(connection.send).toHaveBeenCalledWith({ type: "room-full" });
    expect(session.members).toEqual(["host", "a", "b", "old-guest"]);
    expect(session.deviceIds.get("old-guest")).toBe("device-1");
    expect(session.rejoinTokens.get("old-guest")).toBe("token-1");
    expect(oldConnection.close).not.toHaveBeenCalled();
  });

  it("admits an unverified rejoin as a new guest instead of taking the seat", () => {
    const session = createHostSession(["host", "old-guest"]);
    session.deviceIds.set("old-guest", "device-1");
    session.rejoinTokens.set("old-guest", "token-1");
    const oldConnection = createConnection("old-guest");
    session.connections.set("old-guest", oldConnection);
    const connection = createConnection("attacker");

    const admitted = handleGuestJoin(session, connection, {
      type: "join",
      deviceId: "device-1",
      rejoinToken: "forged-token",
    });

    expect(admitted).toBe(true);
    expect(session.members).toEqual(["host", "old-guest", "attacker"]);
    expect(session.deviceIds.get("old-guest")).toBe("device-1");
    // The duplicate id is not bound to the unverified peer, so it cannot
    // inherit the seat on a later reconnect.
    expect(session.deviceIds.has("attacker")).toBe(false);
    expect(session.rejoinTokens.get("old-guest")).toBe("token-1");
    expect(oldConnection.close).not.toHaveBeenCalled();
  });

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
  });

  it("refreshes and rotates the token on a same-peer re-join with the correct token", () => {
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
    expect(session.rejoinTokens.get("guest-1")).toEqual(expect.any(String));
    expect(session.rejoinTokens.get("guest-1")).not.toBe("token-1");
    expect(connection.send).toHaveBeenCalledWith({
      type: "rejoin-token",
      rejoinToken: session.rejoinTokens.get("guest-1"),
    });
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
