import { describe, expect, it, vi } from "vitest";
import { handleGuestJoin, handlePeerDisconnected } from "../PeerRoomLifecycle.js";
import { createConnection, createHostSession } from "./lifecycleTestHelpers.js";

describe("handleGuestJoin same-peer re-join throttle", () => {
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

  it("still drops a wrong-token re-join inside the throttle window", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(1_000_000);
      const session = createHostSession(["host", "guest-1"]);
      session.deviceIds.set("guest-1", "device-1");
      session.rejoinTokens.set("guest-1", "token-1");
      session.cameraStates.set("guest-1", true);
      const first = createConnection("guest-1");
      session.connections.set("guest-1", first);

      expect(
        handleGuestJoin(session, first, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: true,
        }),
      ).toBe(true);

      vi.advanceTimersByTime(500);
      const impostor = createConnection("guest-1");
      session.connections.set("guest-1", impostor);
      expect(
        handleGuestJoin(session, impostor, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "forged-token",
          cameraEnabled: true,
        }),
      ).toBe(false);
      expect(impostor.close).toHaveBeenCalledOnce();
      expect(session.connections.has("guest-1")).toBe(false);
      expect(session.members).toEqual(["host", "guest-1"]);
      expect(session.rejoinTokens.get("guest-1")).toBe("token-1");
    } finally {
      vi.useRealTimers();
    }
  });

  it("lets a verified re-join recover a seat that is in disconnect grace", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(1_000_000);
      const session = createHostSession(["host", "guest-1"]);
      session.deviceIds.set("guest-1", "device-1");
      session.rejoinTokens.set("guest-1", "token-1");
      session.cameraStates.set("guest-1", true);
      const first = createConnection("guest-1");
      session.connections.set("guest-1", first);

      expect(
        handleGuestJoin(session, first, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: true,
        }),
      ).toBe(true);

      handlePeerDisconnected(session, "guest-1");
      expect(session.disconnectedPeers.has("guest-1")).toBe(true);

      vi.advanceTimersByTime(500);
      const replacement = createConnection("guest-1");
      session.connections.set("guest-1", replacement);
      expect(
        handleGuestJoin(session, replacement, {
          type: "join",
          deviceId: "device-1",
          rejoinToken: "token-1",
          cameraEnabled: true,
        }),
      ).toBe(true);
      expect(session.markPeerConnected).toHaveBeenCalledWith("guest-1");
    } finally {
      vi.useRealTimers();
    }
  });

});
