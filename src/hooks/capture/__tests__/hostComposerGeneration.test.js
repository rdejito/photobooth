const { composePhotoMock } = vi.hoisted(() => ({ composePhotoMock: vi.fn() }));
vi.mock("../photoComposer.js", () => ({ composePhoto: composePhotoMock }));

import { completeCapture, recomposePhoto, saveCapturedPhoto } from "../hostComposer.js";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function makeSession(overrides = {}) {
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
    setSelectedFrame: vi.fn(),
    setSelectedLayout: vi.fn(),
    addPhoto: vi.fn(() => ({ id: "photo-1" })),
    canCustomizePreview: true,
    photoDataUrl: "data:image/png;base64,composed",
    sourceParticipantsRef: { current: [] },
    sourceBurstParticipantsRef: { current: [] },
    captureIdRef: { current: null },
    photoRevisionRef: { current: 0 },
    recomposeRequestRef: { current: 0 },
    photoSavedRef: { current: false },
    captureGenerationRef: { current: 0 },
    ...overrides,
  };
}

describe("completeCapture cancellation", () => {
  it("drops an in-flight compose after leave/cancel and releases its canvases", async () => {
    const pending = deferred();
    composePhotoMock.mockReturnValue(pending.promise);
    const session = makeSession();
    const canvas = { width: 320, height: 240 };
    const shots = [[{ video: canvas, label: "A" }]];

    session.sequence.shots = shots;
    const composing = completeCapture(session, shots);
    session.captureGenerationRef.current += 1;
    pending.resolve({ dataUrl: "data:image/jpeg;base64,late" });
    await composing;

    expect(session.setShowPreview).not.toHaveBeenCalled();
    expect(session.setCanCustomizePreview).not.toHaveBeenCalled();
    expect(session.broadcastPhoto).not.toHaveBeenCalled();
    expect([canvas.width, canvas.height]).toEqual([0, 0]);
    // The dropped compose still unwinds pending/in-progress so the next
    // burst is not blocked forever.
    expect(session.setPhotoPending).toHaveBeenCalledWith(false);
    expect(session.sequence.inProgress).toBe(false);
  });

  it("resets pending/in-progress when a cancelled compose rejects", async () => {
    const pending = deferred();
    composePhotoMock.mockReturnValue(pending.promise);
    const session = makeSession();
    const shots = [[{ video: { width: 320, height: 240 }, label: "A" }]];

    session.sequence.shots = shots;
    const composing = completeCapture(session, shots);
    session.captureGenerationRef.current += 1;
    pending.reject(new Error("compose failed late"));
    await composing;

    expect(session.setPhotoPending).toHaveBeenCalledWith(false);
    expect(session.sequence.inProgress).toBe(false);
    expect(session.setCallStatus).not.toHaveBeenCalled();
    expect(session.broadcastPhoto).not.toHaveBeenCalled();
  });

  it.each([
    ["succeeds", (pending) => pending.resolve({ dataUrl: "data:image/jpeg;base64,late" })],
    ["rejects", (pending) => pending.reject(new Error("compose failed late"))],
  ])("does not reset a newer capture when a stale compose %s", async (_label, settle) => {
    composePhotoMock.mockReset();
    const pending = deferred();
    composePhotoMock.mockReturnValue(pending.promise);
    const session = makeSession();
    const canvas = { width: 320, height: 240 };
    const shots = [[{ video: canvas, label: "A" }]];
    session.sequence.shots = shots;

    const composing = completeCapture(session, shots);
    // Cancel A, then B starts (new shots array owns the sequence) before A settles.
    session.captureGenerationRef.current += 1;
    session.sequence.shots = [[{ video: { width: 1, height: 1 }, label: "B" }]];
    session.sequence.inProgress = true;
    settle(pending);
    await composing;

    expect([canvas.width, canvas.height]).toEqual([0, 0]);
    expect(session.setPhotoPending).not.toHaveBeenCalledWith(false);
    expect(session.sequence.inProgress).toBe(true);
    expect(session.broadcastPhoto).not.toHaveBeenCalled();
  });

  it("drops an in-flight recomposition once the photo is saved", async () => {
    composePhotoMock.mockReset();
    const pending = deferred();
    composePhotoMock.mockReturnValue(pending.promise);
    const session = makeSession({
      sourceParticipantsRef: { current: [{ video: {}, label: "A" }] },
      captureIdRef: { current: "cap" },
      photoRevisionRef: { current: 0 },
    });

    const recomposing = recomposePhoto(session, {
      nextFrame: "polaroid",
      logLabel: "x",
      failStatus: "y",
    });
    saveCapturedPhoto(session);
    pending.resolve({ dataUrl: "data:image/png;base64,late" });
    await recomposing;

    // Only the save broadcasts (final revision); the late recompose must not
    // overwrite the host preview or publish a preview after the save.
    expect(session.broadcastPhoto).toHaveBeenCalledOnce();
    expect(session.broadcastPhoto.mock.calls[0][0]).toMatchObject({
      revision: 1,
      preview: false,
    });
    expect(session.setPhotoDataUrl).not.toHaveBeenCalled();
    expect(session.setSelectedFrame).not.toHaveBeenCalled();
  });
});
