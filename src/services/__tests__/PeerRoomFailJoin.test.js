import { failJoin } from "../PeerRoomLifecycle.js";

/**
 * Direct `failJoin` guards: terminal and idempotent across destroyed,
 * already-joined, and already-failed sessions.
 */
function makeSession(overrides = {}) {
  return {
    destroyed: false,
    joined: false,
    joinFailed: false,
    joinTimeout: setTimeout(() => {}, 60_000),
    onConnectionFailed: vi.fn(),
    ...overrides,
  };
}

describe("failJoin", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fires once, clears the timeout, and ignores repeats", () => {
    const session = makeSession();

    failJoin(session, "timed out");
    failJoin(session, "ice gave up", "ice-failed");

    expect(session.onConnectionFailed).toHaveBeenCalledTimes(1);
    expect(session.onConnectionFailed).toHaveBeenCalledWith("timed out", "timeout");
    expect(session.joinFailed).toBe(true);
    expect(session.joinTimeout).toBeNull();
  });

  it("names the ICE failure layer in the log while reporting its reason", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const session = makeSession();

    failJoin(session, "direct failed", "ice-failed");

    expect(info).toHaveBeenCalledWith(expect.stringContaining("Configure TURN"));
    expect(session.onConnectionFailed).toHaveBeenCalledWith("direct failed", "ice-failed");
  });

  it.each([
    ["destroyed", { destroyed: true }],
    ["already joined", { joined: true }],
  ])("is a no-op for a %s session", (_label, overrides) => {
    const session = makeSession(overrides);

    failJoin(session, "timed out");

    expect(session.onConnectionFailed).not.toHaveBeenCalled();
    expect(session.joinFailed).toBe(false);
  });
});
