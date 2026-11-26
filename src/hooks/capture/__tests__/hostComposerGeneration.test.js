const { composePhotoMock } = vi.hoisted(() => ({ composePhotoMock: vi.fn() }));
vi.mock("../photoComposer.js", () => ({ composePhoto: composePhotoMock }));

import { completeCapture } from "../hostComposer.js";

function deferred() {
  let resolve;
  const promise = new Promise((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

function makeSession() {
  return {
    sequence: { clearTimers: vi.fn(), inProgress: true },
    canvasRef: { current: {} },
    broadcastPhoto: vi.fn(),
    frame: "pop",
    layout: "single-horizontal",
    eventNameRef: { current: "" },
    setCallStatus: vi.fn(),
    setCountdown: vi.fn(),
    setShotNumber: vi.fn(),
    broadcastCountdown: vi.fn(),
    abortCapture: vi.fn(),
    setPhotoPending: vi.fn(),
    setPhotoDataUrl: vi.fn(),
    setCanCustomizePreview: vi.fn(),
    setShowPreview: vi.fn(),
    sourceParticipantsRef: { current: [] },
    sourceBurstParticipantsRef: { current: [] },
    captureIdRef: { current: null },
    photoRevisionRef: { current: 0 },
    photoSavedRef: { current: false },
    captureGenerationRef: { current: 0 },
  };
}

describe("completeCapture cancellation", () => {
  it("drops an in-flight compose after leave/cancel and releases its canvases", async () => {
    const pending = deferred();
    composePhotoMock.mockReturnValue(pending.promise);
    const session = makeSession();
    const canvas = { width: 320, height: 240 };
    const shots = [[{ video: canvas, label: "A" }]];

    const composing = completeCapture(session, shots);
    session.captureGenerationRef.current += 1;
    pending.resolve({ dataUrl: "data:image/jpeg;base64,late" });
    await composing;

    expect(session.setShowPreview).not.toHaveBeenCalled();
    expect(session.setCanCustomizePreview).not.toHaveBeenCalled();
    expect(session.broadcastPhoto).not.toHaveBeenCalled();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
  });
});
