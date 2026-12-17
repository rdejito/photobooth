import { act, render, screen } from "@testing-library/react";
const { getVideoElementsMock, renderPhotoMock, broadcastCountdownMock } = vi.hoisted(() => ({
  getVideoElementsMock: vi.fn(),
  renderPhotoMock: vi.fn(),
  broadcastCountdownMock: vi.fn(),
}));
vi.mock("../../rendering/PhotoRenderer.js", () => ({
  renderPhoto: renderPhotoMock,
}));
import { usePhotoCapture } from "../usePhotoCapture.js";

const fakeCanvas = { getContext: () => ({}) };
const canvasRef = { current: fakeCanvas };

function CaptureHarness() {
  const capture = usePhotoCapture({
    getVideoElements: getVideoElementsMock,
    canvasRef,
    addPhoto: () => ({ id: "saved" }),
    setCallStatus: () => {},
    canCapture: true,
    expectedParticipantCount: 2,
    broadcastPhoto: () => {},
    broadcastCountdown: broadcastCountdownMock,
  });

  return (
    <>
      <button type="button" onClick={capture.takePhoto}>take-photo</button>
      <button type="button" onClick={capture.cancelCountdown}>cancel-countdown</button>
      <button type="button" onClick={capture.hidePreview}>hide-preview</button>
      <button
        type="button"
        onClick={() =>
          capture.receivePhoto({
            id: "cap-0",
            captureId: "cap",
            revision: 0,
            preview: true,
            dataUrl: "data:image/png;base64,host-preview",
            frame: "pop",
            layout: "grid-2x2",
          })
        }
      >
        receive-pop-preview
      </button>
      <span data-testid="pending">{String(capture.photoPending)}</span>
      <span data-testid="shot">{capture.shotNumber}</span>
    </>
  );
}

describe("usePhotoCapture cancelCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    canvasRef.current = fakeCanvas;
    broadcastCountdownMock.mockClear();
    getVideoElementsMock.mockReturnValue([
      { video: { videoWidth: 320, videoHeight: 240, readyState: 4 }, label: "A" },
      { video: { videoWidth: 320, videoHeight: 240, readyState: 4 }, label: "B" },
    ]);
    renderPhotoMock.mockImplementation(() => "data:image/png;base64,composite");
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => ({
      clearRect: () => {},
      fillRect: () => {},
      drawImage: () => {},
      fillText: () => {},
      beginPath: () => {},
      moveTo: () => {},
      arcTo: () => {},
      arc: () => {},
      closePath: () => {},
      clip: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      scale: () => {},
      fill: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillStyle: "",
      font: "",
      textAlign: "",
      setTransform: () => {},
      canvas: { width: 0, height: 0 },
    }));
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(() => {
      return "data:image/png;base64,burst-shot";
    });
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
    delete document.fonts;
  });

  it("clears the pending flag when the countdown is cancelled", async () => {
    render(<CaptureHarness />);

    await act(async () => {
      screen.getByRole("button", { name: "take-photo" }).click();
    });
    expect(screen.getByTestId("pending")).toHaveTextContent("true");

    await act(async () => {
      screen.getByRole("button", { name: "cancel-countdown" }).click();
    });
    expect(screen.getByTestId("pending")).toHaveTextContent("false");
    expect(screen.getByTestId("shot")).toHaveTextContent("0");

    // A fresh burst can start afterwards instead of being blocked forever.
    await act(async () => {
      screen.getByRole("button", { name: "take-photo" }).click();
    });
    expect(screen.getByTestId("pending")).toHaveTextContent("true");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });
    expect(renderPhotoMock).toHaveBeenCalledOnce();
  });

  it("cancels the burst on unmount so nothing composes afterwards", async () => {
    const { unmount } = render(<CaptureHarness />);

    await act(async () => {
      screen.getByRole("button", { name: "take-photo" }).click();
      await vi.advanceTimersByTimeAsync(1000);
    });
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });
    expect(renderPhotoMock).not.toHaveBeenCalled();
  });

  it("starts a new burst after hidePreview while the dismissed compose is still pending", async () => {
    let fontsResolve;
    const fontsGate = new Promise((next) => {
      fontsResolve = next;
    });
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: vi.fn(() => fontsGate) },
    });
    render(<CaptureHarness />);

    // "pop" fonts gate the compose, so burst A stays in flight after its
    // timers finish. Dismissing it must free takePhoto for burst B, and
    // A's late settle must not reset B's pending/in-progress state.
    await act(async () => {
      screen.getByRole("button", { name: "receive-pop-preview" }).click();
    });
    await act(async () => {
      screen.getByRole("button", { name: "take-photo" }).click();
      await vi.advanceTimersByTimeAsync(30000);
    });
    await act(async () => {
      screen.getByRole("button", { name: "hide-preview" }).click();
      screen.getByRole("button", { name: "take-photo" }).click();
    });
    expect(screen.getByTestId("pending")).toHaveTextContent("true");

    await act(async () => {
      fontsResolve([]);
    });
    expect(screen.getByTestId("pending")).toHaveTextContent("true");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30000);
    });
    expect(renderPhotoMock).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("pending")).toHaveTextContent("false");
  });
});
