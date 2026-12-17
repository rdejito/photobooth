import { PeerRoomSession } from "../PeerRoomSession.js";
import { createLocalStream } from "./sessionTestHelpers.js";

/**
 * Startup wiring with a fake Peer (no broker): peer `open` ordering, the
 * 15s guest join timeout, connection/call/error listener registration, and
 * the member-call initiation rule. The session fields under test are set by
 * the real startHost/startGuest paths, not by test helpers.
 */
vi.mock("../peerFactory.js", () => {
  function fakeConnection(peer) {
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
  function fakeCall(peer) {
    const handlers = {};
    return {
      peer,
      handlers,
      answer: vi.fn(),
      close: vi.fn(),
      on: (event, handler) => {
        handlers[event] = handler;
      },
    };
  }
  class FakePeer {
    constructor(id) {
      this.id = id;
      this.handlers = {};
      this.destroyed = false;
      this.callsMade = [];
      this.connectionsMade = [];
    }

    on(event, handler) {
      this.handlers[event] = handler;
    }

    connect(id) {
      const connection = fakeConnection(id);
      this.connectionsMade.push(connection);
      return connection;
    }

    call(id, stream) {
      const call = fakeCall(id);
      this.callsMade.push({ id, stream, call });
      return call;
    }

    destroy() {
      this.destroyed = true;
    }
  }
  return { createPeer: (id) => new FakePeer(id) };
});

function makeSession() {
  const { stream } = createLocalStream();
  const participants = [];
  const callbacks = {
    onParticipants: (next) => participants.push(next),
    onStatus: vi.fn(),
    onPhoto: vi.fn(),
    onCountdown: vi.fn(),
    onRoomFull: vi.fn(),
    onRoomClosed: vi.fn(),
    onConnectionFailed: vi.fn(),
  };
  const session = new PeerRoomSession({ stream, ...callbacks });
  return { session, stream, participants, callbacks };
}

function incomingConnection(peer) {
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

describe("PeerRoomSession startup", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("hosts under the deterministic room peer id and wires listeners on open", () => {
    const { session, participants } = makeSession();

    session.startHost("ABCD");

    expect(session.peer.id).toBe("photobooth-abcd");
    expect(session.isHost).toBe(true);
    for (const event of ["open", "connection", "call", "error"]) {
      expect(typeof session.peer.handlers[event]).toBe("function");
    }

    session.peer.handlers.open("photobooth-abcd");

    expect(session.peerId).toBe("photobooth-abcd");
    expect(session.roomHostId).toBe("photobooth-abcd");
    expect(session.members).toEqual(["photobooth-abcd"]);
    expect(participants.at(-1)).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "photobooth-abcd", local: true })]),
    );
  });

  it("guests connect to the room host and announce themselves on connection open", () => {
    const { session } = makeSession();
    session.deviceId = "device-1";

    session.join("WXYZ");
    expect(session.roomHostId).toBe("photobooth-wxyz");
    expect(session.peer.id).toBeUndefined();

    session.peer.handlers.open("guest-peer");
    expect(session.peerId).toBe("guest-peer");
    expect(session.members).toEqual(["guest-peer"]);
    const connection = session.peer.connectionsMade[0];
    expect(connection.peer).toBe("photobooth-wxyz");

    connection.handlers.open();
    expect(connection.send).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "join",
        deviceId: "device-1",
        cameraEnabled: true,
      }),
    );
  });

  it("fails a guest join once when the 15s timeout fires", () => {
    vi.useFakeTimers();
    const { session, callbacks } = makeSession();

    session.join("WXYZ");
    vi.advanceTimersByTime(15_000);
    vi.advanceTimersByTime(15_000);

    expect(callbacks.onConnectionFailed).toHaveBeenCalledTimes(1);
    expect(callbacks.onConnectionFailed.mock.calls[0][0]).toContain("Couldn't reach that room");
    expect(session.joinFailed).toBe(true);
  });

  it("does not fail the join after a valid roster marked it joined", () => {
    vi.useFakeTimers();
    const { session, callbacks } = makeSession();

    session.join("WXYZ");
    session.peer.handlers.open("guest-peer");
    session.receiveRoster(["guest-peer", "photobooth-wxyz"]);
    expect(session.joined).toBe(true);

    vi.advanceTimersByTime(20_000);
    expect(callbacks.onConnectionFailed).not.toHaveBeenCalled();
  });

  it("initiates media calls only toward lexicographically later members", () => {
    const { session, stream } = makeSession();
    session.startHost("ABCD");
    session.peer.handlers.open("m-host");
    session.members = ["m-host", "a-guest", "z-guest"];

    session.connectMembers();
    expect(session.peer.callsMade.map(({ id }) => id)).toEqual(["z-guest"]);
    expect(session.peer.callsMade[0].stream).toBe(stream);

    session.connectMembers();
    expect(session.peer.callsMade).toHaveLength(1);
  });

  it("broadcasts the host's own camera toggle to seated members", () => {
    const { session } = makeSession();
    session.startHost("ABCD");
    session.peer.handlers.open("m-host");
    const guestConnection = incomingConnection("guest-1");
    session.members = ["m-host", "guest-1"];
    session.connections.set("guest-1", guestConnection);

    session.setCameraEnabled(false);

    expect(session.cameraStates.get("m-host")).toBe(false);
    expect(guestConnection.send).toHaveBeenCalledWith({
      type: "camera-state",
      peerId: "m-host",
      enabled: false,
    });
  });

  it("sends a guest's camera toggle to the host connection", () => {
    const { session } = makeSession();
    session.join("WXYZ");
    session.peer.handlers.open("guest-peer");
    const hostConnection = session.peer.connectionsMade[0];

    session.setCameraEnabled(false);

    expect(session.cameraStates.get("guest-peer")).toBe(false);
    expect(hostConnection.send).toHaveBeenCalledWith({
      type: "camera-state",
      enabled: false,
    });
  });
});
