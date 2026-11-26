import { act, fireEvent, render, screen } from "@testing-library/react";
import { readRejoinSession } from "../../lib/rejoin.js";

const { destroyMock, streamMock, sessionRef } = vi.hoisted(() => ({
  destroyMock: vi.fn(),
  streamMock: { getTracks: () => [] },
  sessionRef: { current: null },
}));

vi.mock("../../services/PeerRoomSession.js", () => ({
  PeerRoomSession: class {
    constructor(options) {
      this.options = options;
      this.isHost = false;
      this.startHost = vi.fn();
      this.join = vi.fn();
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
      <button type="button" onClick={() => room.leaveRoom()}>
        leave-room
      </button>
      <span data-testid="room-code">{room.roomCode}</span>
    </>
  );
}

beforeEach(() => {
  localStorage.clear();
  destroyMock.mockClear();
  sessionRef.current = null;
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
