import { describe, expect, it, vi } from "vitest";
import { broadcastPhoto, broadcastRoster } from "../PeerRoomBroadcast.js";

function createConnection(peer, { open = true } = {}) {
  return { peer, open, send: vi.fn(), close: vi.fn() };
}

describe("broadcastRoster", () => {
  it("sends the roster only to seated members, never to pending connections", () => {
    const member = createConnection("guest-1");
    const stranger = createConnection("stranger-1");
    const session = {
      members: ["host", "guest-1"],
      connections: new Map([
        ["guest-1", member],
        ["stranger-1", stranger],
      ]),
    };

    broadcastRoster(session);

    expect(member.send).toHaveBeenCalledWith({
      type: "roster",
      peerIds: ["host", "guest-1"],
    });
    expect(stranger.send).not.toHaveBeenCalled();
  });

  it("does not send a guest's photo anywhere (host-only sharing)", () => {
    const hostConnection = createConnection("host");
    const session = {
      isHost: false,
      roomHostId: "host",
      members: ["host", "guest-1"],
      connections: new Map([["host", hostConnection]]),
      photoTransfer: { send: vi.fn() },
      onStatus: vi.fn(),
    };

    broadcastPhoto(session, { id: "photo-1", dataUrl: "data:image/png;base64,QUJD" });

    expect(hostConnection.send).not.toHaveBeenCalled();
    expect(session.photoTransfer.send).not.toHaveBeenCalled();
  });

  it("skips members whose connection is not open", () => {
    const closed = createConnection("guest-1", { open: false });
    const session = {
      members: ["host", "guest-1"],
      connections: new Map([["guest-1", closed]]),
    };

    broadcastRoster(session);

    expect(closed.send).not.toHaveBeenCalled();
  });
});
