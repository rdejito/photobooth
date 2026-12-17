import { vi } from "vitest";
import { usePeerRoom } from "../usePeerRoom.js";

/**
 * Shared harness and helpers for the `usePeerRoom` guard suites. The
 * `PeerRoomSession` mock registration itself stays local to each test file
 * (vi.mock hoisting), parameterized by that file's hoisted mocks.
 */
export function PeerRoomTestHarness() {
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
      <button type="button" onClick={() => room.toggleCamera()}>
        toggle-camera
      </button>
      <span data-testid="camera-on">{String(room.cameraEnabled)}</span>
      <span data-testid="room-code">{room.roomCode}</span>
      <span data-testid="join-status">{room.joinStatus}</span>
      <span data-testid="stage">{room.stage}</span>
    </>
  );
}

export function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}

export function setGetUserMedia(getUserMedia) {
  Object.defineProperty(window.navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
}

export function resetPeerRoomMocks({ destroyMock, sessionRef, sessionBehavior, streamMock }) {
  localStorage.clear();
  destroyMock.mockClear();
  sessionRef.current = null;
  if (sessionBehavior) {
    sessionBehavior.throwOnConstruct = false;
    sessionBehavior.throwOnJoin = false;
  }
  setGetUserMedia(vi.fn().mockResolvedValue(streamMock));
}
