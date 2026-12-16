import { act, fireEvent, render, screen } from "@testing-library/react";
import BoothPage from "../../pages/BoothPage.jsx";

const defaultProps = {
  participants: [],
  participantVideosRef: { current: new Map() },
  canvasRef: { current: null },
  roomCode: "ABCD",
  connected: true,
  isHost: true,
  cameraEnabled: true,
  toggleCamera: () => {},
  canCapture: true,
  callStatus: "ready",
  frame: "classic",
  setFrame: () => {},
  layout: "single-horizontal",
  setLayout: () => {},
  countdown: null,
  showPreview: false,
  canCustomizePreview: true,
  photoPending: false,
  photoDataUrl: "",
  takePhoto: () => {},
  savePhoto: () => {},
  leaveRoom: () => {},
  hidePreview: () => {},
  galleryStatus: "",
  gallery: [],
  showGallery: false,
  setShowGallery: () => {},
  deletePhoto: () => {},
};

function renderBooth(overrides = {}) {
  return render(<BoothPage {...defaultProps} {...overrides} />);
}

function deferredClipboard() {
  let settle;
  const promise = new Promise((resolve, reject) => {
    settle = { resolve, reject };
  });
  Object.assign(navigator, { clipboard: { writeText: vi.fn(() => promise) } });
  return settle;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("room code copy status", () => {
  it("resets the copy status when the room code changes", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    const view = renderBooth();

    const copyButton = screen.getByRole("button", { name: /copy code/i });
    expect(copyButton).toHaveAttribute("type", "button");
    fireEvent.click(copyButton);
    expect(await screen.findByRole("button", { name: /copied/i })).toBeInTheDocument();
    // The result is also announced via a live region, not just button text.
    const liveRegions = await screen.findAllByRole("status");
    expect(liveRegions.some((el) => el.textContent === "Copied")).toBe(true);

    view.rerender(<BoothPage {...defaultProps} roomCode="WXYZ" />);

    expect(screen.getByRole("button", { name: /copy code/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^copied$/i })).not.toBeInTheDocument();
  });

  it("re-announces a repeated successful copy result", async () => {
    let settleSecond;
    let writeCalls = 0;
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(() => {
          writeCalls += 1;
          if (writeCalls === 1) return Promise.resolve();
          return new Promise((resolve) => {
            settleSecond = resolve;
          });
        }),
      },
    });
    renderBooth();
    fireEvent.click(screen.getByRole("button", { name: /copy code/i }));
    await screen.findByRole("button", { name: /copied/i });
    const region = screen
      .getAllByRole("status")
      .find((el) => el.textContent === "Copied");
    expect(region).toBeTruthy();

    const texts = [];
    const observer = new MutationObserver(() => texts.push(region.textContent));
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    fireEvent.click(screen.getByRole("button", { name: /copied/i }));
    await act(async () => settleSecond());
    // The button label flipping back off "Copied" proves the rAF re-set ran.
    expect(
      await screen.findByRole("button", { name: /copied/i }),
    ).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(texts).toEqual(["", "Copied"]);
    });
    observer.disconnect();
  });

  it("ignores a pending copy that resolves after the room changed", async () => {
    const settle = deferredClipboard();
    const view = renderBooth();
    fireEvent.click(screen.getByRole("button", { name: /copy code/i }));

    view.rerender(<BoothPage {...defaultProps} roomCode="WXYZ" />);
    await act(async () => settle.resolve());

    expect(screen.getByRole("button", { name: /copy code/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^copied$/i })).not.toBeInTheDocument();
  });

  it("ignores a pending copy that rejects after the room changed", async () => {
    const settle = deferredClipboard();
    const view = renderBooth();
    fireEvent.click(screen.getByRole("button", { name: /copy code/i }));

    view.rerender(<BoothPage {...defaultProps} roomCode="WXYZ" />);
    await act(async () => settle.reject(new Error("denied")));

    expect(screen.getByRole("button", { name: /copy code/i })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /copy failed/i }),
    ).not.toBeInTheDocument();
  });
});
