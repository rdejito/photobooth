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

describe("usePeerRoom late-callback guards", () => {
  it("ignores a room-closed from a session that was replaced", async () => {
    render(<Harness />);
    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });
    const staleOptions = sessionRef.current.options;

    await act(async () => {
      fireEvent.click(screen.getByText("leave-room"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });
    destroyMock.mockClear();

    await act(() => {
      staleOptions.onRoomClosed();
    });

    expect(destroyMock).not.toHaveBeenCalled();
    expect(readRejoinSession()).not.toBeNull();
    expect(screen.getByTestId("room-code").textContent).toBe("WXYZ");
  });

  it("ignores a rotated rejoin token from a destroyed session", async () => {
    render(<Harness />);
    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });
    const staleOptions = sessionRef.current.options;

    await act(async () => {
      fireEvent.click(screen.getByText("leave-room"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });

    await act(() => {
      staleOptions.onRejoinToken("stale-token");
    });

    expect(readRejoinSession().rejoinToken).toBe(null);
  });

  it("stops only the superseded attempt's tracks when it resolves late", async () => {
    const gateA = deferred();
    const trackA = { stop: vi.fn() };
    const trackB = { stop: vi.fn() };
    let gumCalls = 0;
    const getUserMedia = vi.fn(() => {
      gumCalls += 1;
      return gumCalls === 1
        ? gateA.promise
        : Promise.resolve({ getTracks: () => [trackB] });
    });
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });
    await act(async () => {
      fireEvent.click(screen.getByText("leave-room"));
      fireEvent.click(screen.getByText("join-room"));
    });
    const sessionB = sessionRef.current;
    expect(sessionB).not.toBeNull();

    await act(async () => {
      gateA.resolve({ getTracks: () => [trackA] });
    });

    expect(trackA.stop).toHaveBeenCalledOnce();
    expect(trackB.stop).not.toHaveBeenCalled();
    expect(sessionRef.current).toBe(sessionB);
    expect(destroyMock).not.toHaveBeenCalled();
  });

  it("does not save a rejoin entry when camera access fails", async () => {
    Object.defineProperty(window.navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(new Error("blocked")) },
    });
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("join-room"));
    });

    expect(readRejoinSession()).toBeNull();
    expect(sessionRef.current).toBeNull();
  });
});
