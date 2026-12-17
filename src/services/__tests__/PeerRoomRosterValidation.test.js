import { createLocalStream, createSession } from "./sessionTestHelpers.js";

/**
 * Inbound roster validation on a guest: malformed lists are rejected with a
 * status line (join may still complete via a later valid roster), a list
 * missing the guest is room-full terminal (covered in join-failure tests),
 * and departed members are cleaned up.
 */
describe("receiveRoster validation", () => {
  function guestSession() {
    const { stream } = createLocalStream();
    const { session, participants, statuses } = createSession({ localStream: stream });
    session.onRoomFull = vi.fn();
    return { session, participants, statuses };
  }

  it.each([
    ["a non-array", "host"],
    ["more than four entries", ["self", "host", "a", "b", "c"]],
    ["a non-string entry", ["self", "host", 42]],
    ["a duplicate entry", ["self", "host", "host"]],
    ["a list without the host", ["self", "guest-1"]],
  ])("rejects a roster carrying %s", (_label, roster) => {
    const { session, participants, statuses } = guestSession();

    session.receiveRoster(roster);

    expect(session.joined).toBe(false);
    expect(session.onRoomFull).not.toHaveBeenCalled();
    expect(participants).toEqual([]);
    expect(statuses).toContain("Couldn't read the photobooth's participant list.");
    expect(session.members).toEqual(["self", "host"]);
  });

  it("cleans up departed members when a later roster drops them", () => {
    const { session } = guestSession();
    session.members = ["self", "host", "guest-1"];
    const call = { close: vi.fn() };
    session.calls.set("guest-1", call);
    session.cameraStates.set("guest-1", false);

    session.receiveRoster(["self", "host"]);

    expect(session.joined).toBe(true);
    expect(session.members).toEqual(["self", "host"]);
    expect(call.close).toHaveBeenCalledOnce();
    expect(session.calls.has("guest-1")).toBe(false);
    expect(session.cameraStates.has("guest-1")).toBe(false);
  });
});
