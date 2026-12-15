import { act, fireEvent, render, screen } from "@testing-library/react";
import { readRejoinSession, saveRejoinSession } from "../../lib/rejoin.js";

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

import {
  PeerRoomTestHarness as Harness,
  deferred,
  resetPeerRoomMocks,
  setGetUserMedia,
} from "./peerRoomFixture.jsx";

beforeEach(() => {
  resetPeerRoomMocks({ destroyMock, sessionRef, sessionBehavior, streamMock });
});

describe("usePeerRoom create gate", () => {
  it("retires the saved guest record when a create supersedes an auto-rejoin", async () => {
    saveRejoinSession("OTHER1", "device-7", "token-7");
    const guestGate = deferred();
    const hostGate = deferred();
    let gumCalls = 0;
    const getUserMedia = vi.fn(() => {
      gumCalls += 1;
      return gumCalls === 1 ? guestGate.promise : hostGate.promise;
    });
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    // The mount auto-rejoin is pending; creating a booth supersedes it.
    await act(async () => {
      fireEvent.click(screen.getByText("create-room"));
    });
    await act(async () => {
      hostGate.resolve(streamMock);
    });

    expect(sessionRef.current.startHost).toHaveBeenCalled();
    expect(readRejoinSession()).toBeNull();

    await act(async () => {
      guestGate.resolve(streamMock);
    });
    expect(readRejoinSession()).toBeNull();
  });

  it("retires the guest record even when the superseding create fails on camera", async () => {
    saveRejoinSession("OTHER1", "device-7", "token-7");
    const guestGate = deferred();
    const blocked = Object.assign(new Error("blocked"), { name: "NotAllowedError" });
    let gumCalls = 0;
    const getUserMedia = vi.fn(() => {
      gumCalls += 1;
      return gumCalls === 1 ? guestGate.promise : Promise.reject(blocked);
    });
    setGetUserMedia(getUserMedia);
    render(<Harness />);

    await act(async () => {
      fireEvent.click(screen.getByText("create-room"));
    });

    expect(readRejoinSession()).toBeNull();

    await act(async () => {
      guestGate.resolve(streamMock);
    });
    expect(readRejoinSession()).toBeNull();
  });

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
