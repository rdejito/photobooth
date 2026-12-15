import { afterEach, describe, expect, it, vi } from "vitest";
import { createLocalStream, createSession } from "./sessionTestHelpers.js";
import { attachRoomConnection } from "../PeerRoomMessaging.js";

/**
 * Join-failure terminal state: failure fires once, a late roster cannot
 * resurrect a failed join, and the room-full path is likewise terminal
 * (timeout cleared, later rosters ignored).
 */
describe("join failure lifecycle", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function guestSession() {
    const { stream } = createLocalStream();
    const { session, participants } = createSession({ localStream: stream });
    session.onConnectionFailed = vi.fn();
    session.onRoomFull = vi.fn();
    return { session, participants };
  }

  it("reports a failed join only once across repeated failure signals", () => {
    const { session } = guestSession();

    session.failJoin("ice gave up", "ice-failed");
    session.failJoin("peer unavailable", "peer-unavailable");
    session.failJoin("timed out", "timeout");

    expect(session.onConnectionFailed).toHaveBeenCalledTimes(1);
    expect(session.onConnectionFailed).toHaveBeenCalledWith("ice gave up", "ice-failed");
  });

  it("clears the join timeout when the join fails", () => {
    vi.useFakeTimers();
    const { session } = guestSession();
    session.joinTimeout = setTimeout(() => {}, 15000);

    session.failJoin("timed out", "timeout");

    expect(session.joinTimeout).toBeNull();
  });

  it("does not resurrect a failed join when a late roster arrives", () => {
    const { session, participants } = guestSession();
    session.failJoin("ice gave up", "ice-failed");

    session.receiveRoster(["self", "host"]);

    expect(session.joined).toBe(false);
    expect(participants).toEqual([]);
  });

  it("treats room-full as terminal: timeout cleared and later rosters ignored", () => {
    vi.useFakeTimers();
    const { session, participants } = guestSession();
    session.joinTimeout = setTimeout(() => {}, 15000);

    session.receiveRoster(["host", "someone-else"]);

    expect(session.onRoomFull).toHaveBeenCalledTimes(1);
    expect(session.joinTimeout).toBeNull();

    session.receiveRoster(["self", "host"]);

    expect(session.joined).toBe(false);
    expect(participants).toEqual([]);
    expect(session.onRoomFull).toHaveBeenCalledTimes(1);
  });

  it("treats an explicit room-full message as terminal too", () => {
    vi.useFakeTimers();
    const { session } = guestSession();
    session.joinTimeout = setTimeout(() => {}, 15000);
    const handlers = {};
    const hostConnection = {
      peer: "host",
      open: true,
      send: vi.fn(),
      close: vi.fn(),
      on: (event, handler) => {
        handlers[event] = handler;
      },
    };
    attachRoomConnection(session, hostConnection);

    handlers.data({ type: "room-full" });

    expect(session.onRoomFull).toHaveBeenCalledTimes(1);
    expect(session.joinTimeout).toBeNull();

    handlers.data({ type: "room-full" });
    session.receiveRoster(["self", "host"]);

    expect(session.onRoomFull).toHaveBeenCalledTimes(1);
    expect(session.joined).toBe(false);
  });

  it.each([
    ["an overlong peer id", ["self", "p".repeat(129)]],
    ["an empty peer id", ["self", ""]],
  ])("rejects a roster carrying %s", (_label, roster) => {
    const { session, participants } = guestSession();

    session.receiveRoster(roster);

    expect(session.joined).toBe(false);
    expect(session.onRoomFull).not.toHaveBeenCalled();
    expect(participants).toEqual([]);
  });

  it("still joins normally when a valid roster arrives first", () => {
    const { session, participants } = guestSession();

    session.receiveRoster(["self", "host"]);

    expect(session.joined).toBe(true);
    expect(participants).toHaveLength(1);
  });
});
