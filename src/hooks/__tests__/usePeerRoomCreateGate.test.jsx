import { act, fireEvent, render, screen } from "@testing-library/react";
import { readRejoinSession } from "../../lib/rejoin.js";

const { destroyMock, streamMock, sessionRef, sessionBehavior } = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  streamMock: { getTracks: () => [] },
  sessionRef: { current: null },
  sessionBehavior: { throwOnConstruct: false, throwOnJoin: false },
}));

vi.mock("../../services/PeerRoomSession.js", () => ({
  PeerRoomSession: class {
    constructor(options) {
      if (sessionBehavior.throwOnConstruct) throw new Error("session construction failed");
      this.options = options;
      this.isHost = false;
      this.startHost = vi.fn();
      this.join = vi.fn(() => {
        if (sessionBehavior.throwOnJoin) throw new Error("join failed");
      });
      this.destroy = destroyMock;
      sessionRef.current = this;
    }
  },
}));

import { usePeerRoom } from "../usePeerRoom.js";

function Harness() {
  const room = usePeerRoom({ onPhoto: () => {}, onCountdown: () => {} });
  return (
    <>
      <button type="button" onClick={() => room.joinRoom("WXYZ")}>
        join-room
      </button>
      <button type="button" onClick={() => room.createRoom("", () => {})}>
        create-room
      </button>
      <button type="button" onClick={() => room.createRoom("AAAA11", () => {})}>
        create-aaaa
      </button>
      <button type="button" onClick={() => room.createRoom("BBBB22", () => {})}>
        create-bbbb
      </button>
      <button type="button" onClick={() => room.leaveRoom()}>
        leave-room
      </button>
      <span data-testid="room-code">{room.roomCode}</span>
      <span data-testid="join-status">{room.joinStatus}</span>
      <span data-testid="stage">{room.stage}</span>
    </>
  );
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function setGetUserMedia(getUserMedia) {
  Object.defineProperty(window.navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
}

beforeEach(() => {
  localStorage.clear();
  destroyMock.mockClear();
  sessionRef.current = null;
  sessionBehavior.throwOnConstruct = false;
  sessionBehavior.throwOnJoin = false;
  Object.defineProperty(window.navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue(streamMock) },
  });
});

describe("usePeerRoom create gate", () => {
  it("ignores a second create while the first is still waiting on the camera", async () => {
    const gate = deferred();
    const getUserMedia = vi.fn(() => gate.promise);
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("create-room"));
    });
    const firstCode = screen.getByTestId("room-code").textContent;
    await act(async () => {
      fireEvent.click(screen.getByText("create-room"));
    });

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("room-code").textContent).toBe(firstCode);

    await act(async () => {
      gate.resolve(streamMock);
    });
  });

  it("lets a create with a different typed code supersede a pending create", async () => {
    const gateA = deferred();
    const gateB = deferred();
    let gumCalls = 0;
    const getUserMedia = vi.fn(() => {
      gumCalls += 1;
      return gumCalls === 1 ? gateA.promise : gateB.promise;
    });
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("create-aaaa"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("create-bbbb"));
    });
    expect(gumCalls).toBe(2);

    await act(async () => {
      gateA.resolve(streamMock);
    });
    expect(sessionRef.current).toBeNull();

    await act(async () => {
      gateB.resolve(streamMock);
    });
    expect(sessionRef.current.startHost).toHaveBeenCalledWith("BBBB22");
  });

  it("lets a cleared-field create supersede a pending typed create", async () => {
    const gateA = deferred();
    const gateB = deferred();
    let gumCalls = 0;
    const getUserMedia = vi.fn(() => {
      gumCalls += 1;
      return gumCalls === 1 ? gateA.promise : gateB.promise;
    });
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("create-aaaa"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("create-room"));
    });
    expect(gumCalls).toBe(2);

    await act(async () => {
      gateA.resolve(streamMock);
    });
    expect(sessionRef.current).toBeNull();

    await act(async () => {
      gateB.resolve(streamMock);
    });
    expect(sessionRef.current.startHost).toHaveBeenCalledWith(
      expect.not.stringContaining("AAAA"),
    );
  });
});
