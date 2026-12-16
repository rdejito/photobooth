import { describe, expect, it } from "vitest";
import { createCall, createLocalStream, createSession } from "./sessionTestHelpers.js";

describe("PeerRoomSession call lifecycle", () => {
  it("ignores a late close from a call that has been replaced", () => {
    const { stream } = createLocalStream();
    const { session } = createSession({ localStream: stream, isHost: true });
    session.members = ["host", "guest-1"];
    const replacedCall = createCall("guest-1");
    session.attachCall(replacedCall);
    const liveCall = createCall("guest-1");
    session.attachCall(liveCall);

    replacedCall.handlers.close();

    expect(session.calls.get("guest-1")).toBe(liveCall);
    expect(session.members).toContain("guest-1");
    expect(session.disconnectedPeers.has("guest-1")).toBe(false);
  });

  it("ignores a stream from a call that has been replaced", () => {
    const { stream } = createLocalStream();
    const { session } = createSession({ localStream: stream, isHost: true });
    session.members = ["host", "guest-1"];
    const staleCall = createCall("guest-1");
    session.attachCall(staleCall);
    const liveCall = createCall("guest-1");
    session.attachCall(liveCall);
    const liveStream = { id: "live" };

    staleCall.handlers.stream({ id: "stale" });
    liveCall.handlers.stream(liveStream);

    expect(session.remoteStreams.get("guest-1")).toBe(liveStream);
  });

  it("removes a replacement call that closes during disconnect grace", () => {
    vi.useFakeTimers();
    try {
      const { stream } = createLocalStream();
      const { session } = createSession({ localStream: stream, isHost: true });
      session.members = ["host", "guest-1"];
      const firstCall = createCall("guest-1");
      session.attachCall(firstCall);

      session.handlePeerDisconnected("guest-1");
      expect(session.disconnectedPeers.has("guest-1")).toBe(true);

      const replacement = createCall("guest-1");
      session.attachCall(replacement);
      replacement.handlers.close();

      expect(session.calls.has("guest-1")).toBe(false);
      expect(session.disconnectedPeers.has("guest-1")).toBe(true);
      expect(session.members).toContain("guest-1");
    } finally {
      vi.useRealTimers();
    }
  });

  it("replaces an existing call with a duplicate incoming call", () => {
    const { stream } = createLocalStream();
    const { session } = createSession({ localStream: stream, isHost: true });
    session.members = ["host", "guest-1"];
    const existingCall = createCall("guest-1");
    session.attachCall(existingCall);
    const incomingCall = createCall("guest-1");

    session.attachIncomingCall(incomingCall);

    expect(session.calls.get("guest-1")).toBe(incomingCall);
    expect(incomingCall.answer).toHaveBeenCalledWith(stream);
    expect(existingCall.close).toHaveBeenCalledOnce();
  });
});
